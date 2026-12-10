export const staticPages = new Set([
	'/',
	'/about',
	'/services',
	'/services/design',
	'/services/altay',
	'/contacts',
	'/faq',
	'/karta-sajta',
	'/projects',
	'/house-projects',
	'/articles',
	'/privacy-policy',
	'/cookies-policy',
	'/user-agreement'
]);
const detailPage = /^\/(?:articles|project)\/[^/]+$/;

export function markdownPath(path: string) {
	return path === '/' ? '/index.md' : path + '.md';
}

export function hasMarkdown(path: string) {
	return staticPages.has(path) || detailPage.test(path);
}
