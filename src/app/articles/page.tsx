import { ArticlesLayout } from '@/components/features/articles/ArticlesLayout';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { markdownAlternates } from '@/lib/markdown/metadata';
import { ArticlesContent } from '@/components/features/articles/ArticlesContent';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Title } from '@/components/ui/Title';

import { PAGE } from '@/config/pages.config';
import { PAGES_SEO } from '@/config/seo.config';
import { SITE_URL } from '@/config/site.config';

import { client } from '@/api/graphql';

import { GetChildCategoriesDocument, type GetChildCategoriesQuery } from '@/graphql/generated';

export { ArticlesContent } from '@/components/features/articles/ArticlesContent';

interface PageProps {
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const TAG_META: Record<
	string,
	{
		title: string;
		description: string;
	}
> = {
	blog: {
		title: 'Блог компании Крона Групп',
		description:
			'Блог компании Крона Групп с новостями, статьями и советами по строительству и управлению коммерческими объектами из клееного бруса.'
	},
	'articles-materials': {
		title: 'Статьи о материалах строительства из клееного бруса',
		description:
			'Статьи о материалах строительства из клееного бруса с советами по выбору материалов, их обработке и применению в строительстве коммерческих и жилых объектов.'
	},
	building: {
		title: 'Статьи о строительстве из клееного бруса',
		description: 'Статьи о строительстве из клееного бруса'
	}
};

export async function generateMetadata(props: PageProps): Promise<Metadata> {
	const searchParams = await props.searchParams;
	const tag = typeof searchParams.category === 'string' ? searchParams.category : undefined;

	const baseTitle = PAGES_SEO.articles.title;
	const baseDescription = PAGES_SEO.articles.metaDesc;

	const tagMeta = tag ? TAG_META[tag] : undefined;

	const title = tagMeta ? tagMeta.title : baseTitle;
	const description = tagMeta ? tagMeta.description : baseDescription;

	const basePath = `${SITE_URL}${PAGE.ARTICLES}`;
	const canonicalPath = tag ? `${basePath}?category=${encodeURIComponent(tag)}` : basePath;

	return {
		title,
		description,
		alternates: markdownAlternates('/articles', { canonical: canonicalPath })
	};
}

export default async function ArticlesPage({ searchParams }: PageProps) {
	const params = await searchParams;
	const category = typeof params.category === 'string' ? params.category : 'articles';
	const data =
		category !== 'articles'
			? await client
					.request<GetChildCategoriesQuery>(GetChildCategoriesDocument, {
						slug: 'articles'
					})
					.catch(() => null)
			: null;
	const title =
		data?.category?.children?.nodes?.find(node => node?.slug === category)?.name || 'Все статьи';
	return (
		<ArticlesLayout>
			<Breadcrumbs
				items={[
					{ label: 'Статьи', href: '/articles' },
					...(category !== 'articles'
						? [{ label: title, href: '/articles?category=' + encodeURIComponent(category) }]
						: [])
				]}
			/>
			<Title
				as='h1'
				className='mb-8'
			>
				{title}
			</Title>
			<Suspense fallback={<div className='h-screen' />}>
				<ArticlesContent />
			</Suspense>
		</ArticlesLayout>
	);
}
