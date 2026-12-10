import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { ProjectsContent } from '@/components/features/projects/ProjectsContent';
import { ProjectsPageFrame } from '@/components/features/projects/ProjectsPageFrame';
import { ProjectsSkeleton } from '@/components/features/projects/ProjectsSkeleton';

import { PAGE } from '@/config/pages.config';
import { ITEMS_PER_PAGE, SITE_URL } from '@/config/site.config';

import { client } from '@/api/graphql';

import {
	GetCatalogDimensionsDocument,
	type GetCatalogDimensionsQuery,
	GetProjectsDocument,
	type GetProjectsQuery,
	useInfiniteGetProjectsQuery
} from '@/graphql/generated';
import { buildProjectsVariables } from '@/lib/projects/buildProjectsVariables';
import { CATALOG_CATEGORY } from '@/lib/projects/price';

export const revalidate = 100;
const title = 'Проекты домов из клееного бруса';
export const metadata: Metadata = {
	title: `${title}: цены и планировки`,
	description:
		'Сравните проекты домов по площади, планировке и стоимости теплового контура. Начальные цены и расчёт сметы в Крона Групп.',
	alternates: { canonical: `${SITE_URL}${PAGE.CATALOG}` }
};

type Dimensions = NonNullable<GetCatalogDimensionsQuery['posts']>['nodes'];
async function getDimensions() {
	const nodes: Dimensions = [];
	let after: string | undefined;
	do {
		const { posts }: GetCatalogDimensionsQuery = await client.request(
			GetCatalogDimensionsDocument,
			{ after }
		);
		nodes.push(...(posts?.nodes ?? []));
		after = posts?.pageInfo.hasNextPage ? (posts.pageInfo.endCursor ?? undefined) : undefined;
	} while (after);
	return nodes;
}

export default async function HouseProjectsPage() {
	await connection();
	const nodes = await getDimensions();
	const bounds = (field: 'area' | 'floor' | 'bedrooms') => {
		const values = nodes.flatMap(node => {
			const raw = node.projectFields?.[field];
			const n = Number(String(raw).replace(',', '.'));
			return raw != null && Number.isFinite(n) && n >= 0 ? [n] : [];
		});
		return values.length
			? [Math.floor(Math.min(...values)), Math.ceil(Math.max(...values))]
			: [0, 0];
	};
	const [minArea, maxArea] = bounds('area');
	const [minFloor, maxFloor] = bounds('floor');
	const [minBedrooms, maxBedrooms] = bounds('bedrooms');
	const stats = { minArea, maxArea, minFloor, maxFloor, minBedrooms, maxBedrooms };
	const variables = buildProjectsVariables(ITEMS_PER_PAGE, undefined, 'default', CATALOG_CATEGORY);
	const queryClient = new QueryClient();
	await queryClient.fetchInfiniteQuery({
		queryKey: useInfiniteGetProjectsQuery.getKey(variables),
		queryFn: ({ pageParam }) =>
			client.request<GetProjectsQuery>(GetProjectsDocument, { ...variables, ...pageParam }),
		initialPageParam: { offset: 0 }
	});
	const list = {
		'@context': 'https://schema.org',
		'@type': 'ItemList',
		itemListElement: nodes
			.filter(node => node.slug)
			.map((node, i) => ({
				'@type': 'ListItem',
				position: i + 1,
				name: node.title,
				url: `${SITE_URL}/project/${node.slug}`
			}))
	};
	return (
		<HydrationBoundary state={dehydrate(queryClient)}>
			<script
				type='application/ld+json'
				dangerouslySetInnerHTML={{ __html: JSON.stringify(list).replace(/</g, '\\u003c') }}
			/>
			<ProjectsPageFrame catalog>
				<Suspense fallback={<ProjectsSkeleton />}>
					<ProjectsContent catalogStats={stats} />
				</Suspense>
			</ProjectsPageFrame>
		</HydrationBoundary>
	);
}
