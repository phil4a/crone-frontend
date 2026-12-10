import { SITE_URL } from '@/config/site.config';

import { markdownPath } from './paths';

export const siteOrigin = new URL(SITE_URL || 'https://crone-group.ru').origin;

export function markdownUrl(path: string) {
	return new URL(markdownPath(path), siteOrigin).href;
}
