import { type NextRequest, NextResponse } from 'next/server';

import { resolveWordpressGraphqlEndpoint } from './api/wordpress-endpoint';
import { createContentExistenceCheck } from './lib/content-existence';
import { negotiateAccept } from './lib/markdown/accept';
import { hasMarkdown, markdownPath } from './lib/markdown/paths';
import { markdownSourceToken } from './lib/markdown/source-token';
import { markdownUrl } from './lib/markdown/urls';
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

const varyAccept = { Vary: 'Accept' };

const htmlSourceHeader = 'x-markdown-source';

async function serveHtml(req: NextRequest, page: string) {
	// Next.js replaces Vary while rendering an App Router page. Add Accept
	// after rendering, keeping the response body streamed.
	const url = new URL(`http://127.0.0.1:${Number(process.env.PORT || 3000)}`);
	url.pathname = req.nextUrl.pathname;
	url.search = req.nextUrl.search;

	const headers = new Headers(req.headers);
	headers.set(htmlSourceHeader, markdownSourceToken);
	headers.set('accept-encoding', 'identity');
	if (!headers.get('user-agent')) headers.set('user-agent', 'Crone HTML renderer');
	try {
		const upstream = await fetch(url, {
			method: req.method,
			headers,
			redirect: 'manual',
			cache: 'no-store',
			signal: req.signal
		});
		const responseHeaders = new Headers(upstream.headers);
		responseHeaders.delete('connection');
		responseHeaders.delete('keep-alive');
		responseHeaders.delete('transfer-encoding');
		for (const name of responseHeaders.keys()) {
			if (name.startsWith('x-middleware-')) responseHeaders.delete(name);
		}
		responseHeaders.append('Vary', 'Accept');
		if (upstream.ok && responseHeaders.get('Content-Type')?.startsWith('text/html')) {
			responseHeaders.append(
				'Link',
				`<${markdownUrl(page)}>; rel="alternate"; type="text/markdown"`
			);
		}
		return new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
	} catch (error) {
		console.error('[content negotiation] HTML source unavailable', error);
		return new NextResponse(null, { status: 502, headers: varyAccept });
	}
}

export async function proxy(req: NextRequest) {
	const { pathname } = req.nextUrl;
	if (/\.(?:md|txt)$/i.test(pathname)) return NextResponse.next();

	const match = /^\/(articles|project)\/([^/]+)\/?$/.exec(pathname);
	let slug: string | undefined;
	if (match) {
		try {
			slug = decodeURIComponent(match[2]);
		} catch {
			return NextResponse.next();
		}
		const target = match[1] === 'articles' ? redirects[slug.toLowerCase()] : undefined;
		if (target || (match[1] === 'articles' && ['GET', 'HEAD'].includes(req.method) && req.nextUrl.searchParams.has('category'))) {
			const url = req.nextUrl.clone();
			if (target) url.pathname = PREFIX + target;
			url.searchParams.delete('category');
			return NextResponse.redirect(url, 301);
		}
	}

	if (req.method !== 'GET' && req.method !== 'HEAD') return NextResponse.next();
	const page = pathname.replace(/\/$/, '') || '/';
	if (!hasMarkdown(page)) return NextResponse.next();

	if (req.headers.get(htmlSourceHeader) !== markdownSourceToken) {
		const format = negotiateAccept(req.headers.get('accept'));
		if (format === 'html') return serveHtml(req, page);

		if (format === 'unacceptable') {
			return new NextResponse(null, { status: 406, headers: varyAccept });
		}
		if (format === 'markdown') {
			const url = req.nextUrl.clone();
			url.pathname = markdownPath(page);
			return NextResponse.rewrite(url, { headers: varyAccept });
		}
	}
	if (slug === undefined || (await contentExists(slug)) !== false) {
		return NextResponse.next();
	}

	// An unmatched route renders the normal 404 HTML; page-level notFound() in
	// this Next.js version can emit only an empty error shell and Flight data.
	const url = req.nextUrl.clone();
	url.pathname = '/_not-found';
	url.search = '';
	return NextResponse.rewrite(url, { status: 404, headers: varyAccept });
}

export const config = {
	matcher: [
		{
			source: '/((?!api/|_next/).*)',
			missing: [
				{ type: 'header', key: 'rsc' },
				{ type: 'header', key: 'next-router-prefetch' },
				{ type: 'header', key: 'next-router-segment-prefetch' }
			]
		}
	]
};
