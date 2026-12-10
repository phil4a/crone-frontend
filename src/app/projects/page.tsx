import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { markdownAlternates } from '@/lib/markdown/metadata';
import { ProjectsContent } from '@/components/features/projects/ProjectsContent';
import { ProjectsPageFrame } from '@/components/features/projects/ProjectsPageFrame';
import { ProjectsSkeleton } from '@/components/features/projects/ProjectsSkeleton';

import { PAGE } from '@/config/pages.config';
import { PAGES_SEO } from '@/config/seo.config';
import { SITE_URL } from '@/config/site.config';

import { client } from '@/api/graphql';

import {
	type GetProjectStatsQuery,
	GetTagsDocument,
	type GetTagsQuery,
	useGetProjectStatsQuery,
	useGetTagsQuery,
	useInfiniteGetProjectsQuery
} from '@/graphql/generated';
import { initialProjectVariables, loadProjectStats, loadProjects } from '@/lib/content-loaders';

export const revalidate = 100;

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
	spa: {
		title: 'Бани из клееного бруса под ключ в Новосибирске',
		description:
			'Бани из клееного бруса под ключ от Крона Групп в Новосибирске и по всей России. Индивидуальные проекты, комфортный микроклимат, долговечные и эстетичные банные комплексы.'
	},
	'kommercheskaya-nedvizhimost': {
		title: 'Коммерческие объекты из клееного бруса для бизнеса',
		description:
			'Коммерческие объекты из клееного бруса: гостиницы, рестораны, офисы и SPA-комплексы. Проектирование и строительство под ключ от Крона Групп в Новосибирске и регионах России.'
	}
};

export async function generateMetadata(props: PageProps): Promise<Metadata> {
	const searchParams = await props.searchParams;
	const tag = typeof searchParams.tag === 'string' ? searchParams.tag : undefined;

	const baseTitle = PAGES_SEO.projects.title;
	const baseDescription = PAGES_SEO.projects.metaDesc;

	const tagMeta = tag ? TAG_META[tag] : undefined;

	const title = tagMeta ? tagMeta.title : baseTitle;
	const description = tagMeta ? tagMeta.description : baseDescription;

	const basePath = `${SITE_URL}${PAGE.OBJECTS}`;
	const canonicalPath = tag ? `${basePath}?tag=${encodeURIComponent(tag)}` : basePath;

	return {
		title,
		description,
		alternates: markdownAlternates('/projects', { canonical: canonicalPath })
	};
}

export default async function ProjectsPage(props: PageProps) {
	await props.searchParams;

	const queryClient = new QueryClient();

	const statsData = await loadProjectStats();
	queryClient.setQueryData(useGetProjectStatsQuery.getKey(), statsData);

	await queryClient.prefetchQuery({
		queryKey: useGetTagsQuery.getKey(),
		queryFn: () => client.request<GetTagsQuery>(GetTagsDocument)
	});
	const variables = initialProjectVariables(statsData.projectStats);

	await queryClient.prefetchInfiniteQuery({
		queryKey: useInfiniteGetProjectsQuery.getKey(variables),
		queryFn: ({ pageParam }) => loadProjects({ ...variables, ...((pageParam as object) ?? {}) }),
		initialPageParam: { offset: 0 }
	});

	return (
		<HydrationBoundary state={dehydrate(queryClient)}>
			<ProjectsPageFrame>
				<Suspense fallback={<ProjectsSkeleton />}>
					<ProjectsContent />
				</Suspense>
			</ProjectsPageFrame>
		</HydrationBoundary>
	);
}
