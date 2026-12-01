import { GetProjectsQueryVariables } from '@/graphql/generated';
import { ProjectFiltersData, ProjectSort } from '@/types/filters.types';

export function buildProjectsVariables(
	limit: number,
	filters?: ProjectFiltersData,
	sort?: ProjectSort,
	categoryName = 'project'
): GetProjectsQueryVariables {
	const selectedFloors = filters?.floor && filters.floor.length ? filters.floor : null;
	const selectedStatuses = filters?.status && filters.status.length ? filters.status : null;

	const floorForQuery =
		selectedFloors && selectedFloors.length === 1 ? selectedFloors[0] : undefined;
	const statusForQuery =
		selectedStatuses && selectedStatuses.length === 1 ? selectedStatuses[0] : undefined;

	return {
		first: limit,
		categoryName,
		tag: filters?.tag || undefined,
		minArea: filters?.area?.min,
		maxArea: filters?.area?.max,
		floor: floorForQuery,
		floors: selectedFloors || undefined,
		minBedrooms: filters?.bedrooms?.min,
		maxBedrooms: filters?.bedrooms?.max,
		projectStatus: statusForQuery,
		projectStatuses: selectedStatuses || undefined,
		sort: sort && sort !== 'default' ? sort : undefined
	};
}

// A full-range filter must also include houses with missing ACF values.
export function catalogFilters(
	filters: ProjectFiltersData,
	bounds: {
		minArea: number;
		maxArea: number;
		minBedrooms: number;
		maxBedrooms: number;
	}
): ProjectFiltersData {
	return {
		...filters,
		tag: null,
		status: null,
		area:
			filters.area?.min === bounds.minArea && filters.area.max === bounds.maxArea
				? null
				: filters.area,
		bedrooms:
			filters.bedrooms?.min === bounds.minBedrooms && filters.bedrooms.max === bounds.maxBedrooms
				? null
				: filters.bedrooms
	};
}
