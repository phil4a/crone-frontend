import type { Metadata } from 'next';

import { siteOrigin } from './format';
import { markdownPath } from './paths';

export function markdownAlternates(
	path: string,
	alternates: Metadata['alternates'] = {}
): Metadata['alternates'] {
	return {
		...alternates,
		types: {
			...alternates?.types,
			'text/markdown': new URL(markdownPath(path), siteOrigin).href
		}
	};
}
