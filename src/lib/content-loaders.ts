import { ITEMS_PER_PAGE } from '@/config/site.config';

import { client } from '@/api/graphql';

import {
	GetArticleBySlugDocument,
	GetPageByUriDocument,
	GetProjectBySlugDocument,
	GetProjectStatsDocument,
	type GetProjectStatsQuery,
	GetProjectsDocument,
	type GetProjectsQuery,
	type GetProjectsQueryVariables
} from '@/graphql/generated';
import { buildProjectsVariables } from '@/lib/projects/buildProjectsVariables';
import { CATALOG_CATEGORY } from '@/lib/projects/price';

export const loadArticle = (slug: string) => client.request(GetArticleBySlugDocument, { slug });
export const loadProject = (slug: string) => client.request(GetProjectBySlugDocument, { slug });
export const loadDocument = (uri: string) => client.request(GetPageByUriDocument, { uri });
export const loadProjects = (variables: GetProjectsQueryVariables) =>
	client.request<GetProjectsQuery, GetProjectsQueryVariables>(GetProjectsDocument, variables);
export const loadProjectStats = () => client.request(GetProjectStatsDocument);

export function initialProjectVariables(
	stats?: GetProjectStatsQuery['projectStats'],
	catalog = false
) {
	return catalog
		? buildProjectsVariables(ITEMS_PER_PAGE, undefined, 'default', CATALOG_CATEGORY)
		: buildProjectsVariables(
				ITEMS_PER_PAGE,
				{
					tag: null,
					area: { min: stats?.minArea ?? 0, max: stats?.maxArea ?? 1000 },
					floor: null,
					bedrooms: { min: stats?.minBedrooms ?? 0, max: stats?.maxBedrooms ?? 10 },
					status: null
				},
				'default'
			);
}
