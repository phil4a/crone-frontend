import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ArticleDetail } from '@/components/features/articles/ArticleDetail';

import { client } from '@/api/graphql';

import {
	GetAllArticleSlugsDocument,
	GetAllArticleSlugsQuery,
	GetArticleBySlugDocument,
	GetArticleBySlugQuery,
	GetArticleBySlugQueryVariables
} from '@/graphql/generated';
import { transformGraphQLArticle } from '@/lib/transformers';
import { TPageSlugProp } from '@/types/page.types';

function decodeArticleSlug(slug: string): string {
	try {
		return decodeURIComponent(slug);
	} catch {
		return slug;
	}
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
	const { post } = await client.request<GetArticleBySlugQuery, GetArticleBySlugQueryVariables>(
		GetArticleBySlugDocument,
		{ slug }
	);

	if (!post) {
		return {
			title: 'Статья не найдена'
		};
	}

	return {
		title: post.seo?.title || post.title,
		description: post.seo?.metaDesc || ''
	};
}

export default async function ArticlePage({ params }: TPageSlugProp) {
	const { slug: routeSlug } = await params;
	const slug = decodeArticleSlug(routeSlug);
	const { post } = await client.request<GetArticleBySlugQuery, GetArticleBySlugQueryVariables>(
		GetArticleBySlugDocument,
		{ slug }
	);

	if (!post) {
		notFound();
	}

	const article = transformGraphQLArticle(post);

	return <ArticleDetail article={article} />;
}
