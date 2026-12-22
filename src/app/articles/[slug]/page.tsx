import { htmlToDOM, type Element } from 'html-react-parser';
import { ArticlesLayout } from '@/components/features/articles/ArticlesLayout';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { markdownAlternates } from '@/lib/markdown/metadata';
import { ArticleDetail } from '@/components/features/articles/ArticleDetail';

import { client } from '@/api/graphql';

import { GetAllArticleSlugsDocument, GetAllArticleSlugsQuery } from '@/graphql/generated';
import { loadArticle } from '@/lib/content-loaders';
import { transformGraphQLArticle } from '@/lib/transformers';
import { TPageSlugProp } from '@/types/page.types';

function decodeArticleSlug(slug: string): string {
	try {
		return decodeURIComponent(slug);
	} catch {
		return slug;
	}
}

type HtmlChild = Element['children'][number];

function plainText(nodes: readonly HtmlChild[]): string {
	return nodes.map(node => {
		if (node.type === 'text') return node.data;
		if (node.type === 'tag') return plainText(node.children) + (node.name === 'br' ? ' ' : '');
		return '';
	}).join('');
}

function fallbackDescription(shortDescription?: string | null, content?: string | null) {
	const normalize = (html: string) => plainText(htmlToDOM(html)).replace(/\s+/g, ' ').trim();
	const shortText = normalize(shortDescription ?? '');
	const paragraph = shortText || Array.from((content ?? '').matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi))
		.map(match => normalize(match[1]))
		.find(Boolean);
	const text = paragraph || normalize(content ?? '');
	if (text.length <= 160) return text || undefined;
	const prefix = text.slice(0, 159);
	const wordBoundary = prefix.lastIndexOf(' ');
	return (wordBoundary > 0 ? prefix.slice(0, wordBoundary) : prefix) + '?';
}

export const revalidate = 86400;
export const dynamic = 'force-static';

export async function generateStaticParams() {
	const { posts } = await client.request<GetAllArticleSlugsQuery>(GetAllArticleSlugsDocument);

	if (!posts?.nodes) return [];

	return posts.nodes
		.filter((node): node is { slug: string } => !!node?.slug)
		.map(node => ({
			slug: node.slug
		}));
}

export async function generateMetadata({ params }: TPageSlugProp): Promise<Metadata> {
	const { slug: routeSlug } = await params;
	const slug = decodeArticleSlug(routeSlug);
	const { post } = await loadArticle(slug);

	if (!post) {
		return {
			title: 'Статья не найдена'
		};
	}

	const path = `/articles/${encodeURIComponent(slug)}`;
	return {
		alternates: markdownAlternates(path, { canonical: path }),
		title: post.seo?.title || post.title,
		description: post.seo?.metaDesc?.trim() || fallbackDescription(post.articlesField?.shortDescription, post.content)
	};
}

export default async function ArticlePage({ params }: TPageSlugProp) {
	const { slug: routeSlug } = await params;
	const slug = decodeArticleSlug(routeSlug);
	const { post } = await loadArticle(slug);

	if (!post) {
		notFound();
	}

	const article = transformGraphQLArticle(post);

	return (
		<ArticlesLayout category={article.category?.slug ?? null}>
			<ArticleDetail article={article} />
		</ArticlesLayout>
	);
}
