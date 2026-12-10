import type { Metadata } from 'next';

import { markdownUrl } from './urls';

export function markdownAlternates(
	path: string,
	alternates: Metadata['alternates'] = {}
): Metadata['alternates'] {
	return {
		...alternates,
		types: {
			...alternates?.types,
			'text/markdown': markdownUrl(path)
		}
	};
}
