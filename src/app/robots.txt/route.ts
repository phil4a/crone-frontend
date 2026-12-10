import { SITE_URL } from '@/config/site.config';

export const dynamic = 'force-static';

function getBaseUrl(): string | null {
	try {
		return new URL(SITE_URL.trim()).origin;
	} catch {
		return null;
	}
}

export function GET() {
	const lines = ['User-agent: *'];

	if (process.env.NODE_ENV === 'production') {
		lines.push(
			'Allow: /',
			'Content-Signal: search=yes, ai-input=yes, ai-train=yes',
			'Disallow: /api/',
			'Disallow: /_next/'
		);

		const baseUrl = getBaseUrl();
		if (baseUrl) lines.push('', `Sitemap: ${baseUrl}/sitemap.xml`, `Host: ${baseUrl}`);
	} else {
		lines.push('Disallow: /');
	}

	return new Response(lines.join('\n') + '\n', {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' }
	});
}
