import { loadMarkdown } from '@/lib/markdown/content';
import { markdownPath, siteOrigin, staticPages } from '@/lib/markdown/format';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

function response(body: string, status: number, head: boolean) {
	return new Response(head ? null : body.trim() + '\n', {
		status,
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});
}

async function serve(context: Context, head: boolean) {
	const { path: segments } = await context.params;
	const missing = () =>
		response(`# Страница не найдена\n\n[Указатель сайта](${siteOrigin}/llms.txt)`, 404, head);
	const filename = segments.at(-1);
	if (!filename?.endsWith('.md') || segments.some(segment => /[\\/]/.test(segment))) {
		return missing();
	}
	const index = filename === 'index.md';
	const parts = index ? segments.slice(0, -1) : [...segments.slice(0, -1), filename.slice(0, -3)];
	if (parts.some(part => !part || part === '.' || part === '..')) return missing();
	const path = '/' + parts.map(encodeURIComponent).join('/');
	if (!staticPages.has(path) && !/^\/(articles|project)\/[^/]+$/.test(path)) return missing();
	if (index && parts.length) {
		return new Response(null, { status: 308, headers: { Location: markdownPath(path) } });
	}
	try {
		const body = await loadMarkdown(path);
		return body?.trim() ? response(body, 200, head) : missing();
	} catch (error) {
		console.error('[markdown] failed to load', path, error);
		return response('# Контент временно недоступен', 502, head);
	}
}

export function GET(_request: Request, context: Context) {
	return serve(context, false);
}

export function HEAD(_request: Request, context: Context) {
	return serve(context, true);
}
