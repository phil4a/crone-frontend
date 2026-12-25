import { htmlToDOM, type Element } from 'html-react-parser';
import { ArticlesLayout } from '@/components/features/articles/ArticlesLayout';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { markdownAlternates } from '@/lib/markdown/metadata';
import { siteOrigin } from '@/lib/markdown/urls';
import { ArticleDetail } from '@/components/features/articles/ArticleDetail';
import { SITE_CONFIG } from '@/config/site.config';

import { client } from '@/api/graphql';

import { GetAllArticleSlugsDocument, GetAllArticleSlugsQuery } from '@/graphql/generated';
import { loadArticle } from '@/lib/content-loaders';
import { transformGraphQLArticle } from '@/lib/transformers';
import { getProxiedUrl } from '@/lib/utils';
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

function articleImageUrl(source?: string | null): string {
	const fallback = new URL('/images/home/fs-pc.jpg', siteOrigin).href;
	if (!source?.trim()) return fallback;

	try {
		const url = new URL(getProxiedUrl(source), siteOrigin);
		return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : fallback;
	} catch {
		return fallback;
	}
}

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
	const title = post.seo?.title?.trim() || post.title || 'Статья';
	const description = post.seo?.metaDesc?.trim() || fallbackDescription(post.articlesField?.shortDescription, post.content);
	const images = [articleImageUrl(post.featuredImage?.node?.sourceUrl)];

	return {
		alternates: markdownAlternates(path, { canonical: path }),
		title,
		description,
		openGraph: {
			type: 'article',
			url: new URL(path, siteOrigin),
			siteName: SITE_CONFIG.name,
			locale: 'ru_RU',
			title,
			description,
			images
		},
		twitter: {
			card: 'summary_large_image',
			title,
			description,
			images
		}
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
