import { type NextRequest, NextResponse } from 'next/server';

import { resolveWordpressGraphqlEndpoint } from './api/wordpress-endpoint';
import { createContentExistenceCheck } from './lib/content-existence';
import vkRedirects from './redirects/vk-articles.json';

// Карта «старый slug → новый slug» из админки плагина VK Auto Publisher
const redirects = vkRedirects as Record<string, string>;

const PREFIX = '/articles/';

const contentExists = createContentExistenceCheck(async slug => {
	const { endpoint } = resolveWordpressGraphqlEndpoint();
	const response = await fetch(endpoint, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			query: 'query ContentExists($slug: ID!) { post(id: $slug, idType: SLUG) { id } }',
			variables: { slug }
		}),
		signal: AbortSignal.timeout(4_000),
		cache: 'no-store'
	});
	if (!response.ok) return null;
	const result = await response.json();
	if (result.errors?.length || !result.data || !('post' in result.data)) return null;
	if (result.data.post === null) return false;
	return typeof result.data.post?.id === 'string' ? true : null;
});

export async function proxy(req: NextRequest) {
	const { pathname } = req.nextUrl;
	if (pathname.endsWith('.md')) return NextResponse.next();
	const match = /^\/(articles|project)\/([^/]+)\/?$/.exec(pathname);
	if (!match) return NextResponse.next();

	let slug: string;
	try {
		slug = decodeURIComponent(match[2]);
	} catch {
		return NextResponse.next();
	}

	const target = match[1] === 'articles' ? redirects[slug.toLowerCase()] : undefined;
	if (target) {
		const url = req.nextUrl.clone();
		url.pathname = PREFIX + target;
		return NextResponse.redirect(url, 301);
	}
	if (req.method !== 'GET' && req.method !== 'HEAD') return NextResponse.next();
	if ((await contentExists(slug)) !== false) return NextResponse.next();

	// An unmatched route renders the normal 404 HTML; page-level notFound() in
	// this Next.js version can emit only an empty error shell and Flight data.
	const url = req.nextUrl.clone();
	url.pathname = '/_not-found';
	url.search = '';
	return NextResponse.rewrite(url, { status: 404 });
}

export const config = {
	matcher: ['/articles/:slug*', '/project/:slug*']
};
