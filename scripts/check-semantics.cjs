const fs = require('node:fs');
const { inspect } = require('./lib/semantic-html.cjs');
const base = process.argv[2] || 'http://localhost:3000';
async function get(path) {
	const r = await fetch(new URL(path, base), { signal: AbortSignal.timeout(60000) });
	return { status: r.status, html: await r.text() };
}
(async () => {
	const sitemap = await get('/sitemap.xml');
	if (sitemap.status !== 200 || !sitemap.html.includes('<loc>'))
		throw new Error('Sitemap unavailable or empty');
	const paths = [...sitemap.html.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => {
		const u = new URL(m[1].replace(/&amp;/g, '&'));
		return u.pathname + u.search;
	});
	paths.push(
		'/karta-sajta',
		'/cookies-policy',
		'/projects?tag=spa',
		'/projects?tag=chastnye-doma',
		'/projects?tag=kommercheskaya-nedvizhimost',
		'/projects?tag=unknown',
		'/projects?page=2',
		'/house-projects?page=2',
		'/articles?category=building',
		'/articles?category=unknown',
		'/articles?page=2',
		'/semantic-check-not-found',
		'/articles/no-such-article',
		'/project/no-such-project'
	);
	const unique = [...new Set(paths)];
	let i = 0,
		failed = 0;
	const report = [];
	async function worker() {
		while (i < unique.length) {
			const path = unique[i++];
			try {
				const { html, status } = await get(path);
				const { errors, headings } = inspect(html);
				if (
					status !==
					(path === '/semantic-check-not-found' ||
					path.endsWith('/no-such-article') ||
					path.endsWith('/no-such-project')
						? 404
						: 200)
				)
					errors.push('HTTP ' + status);
				report.push({ path, status, errors, headings });
				if (errors.length) {
					failed++;
					console.log(path, errors.join('; '));
				}
			} catch (e) {
				failed++;
				report.push({ path, errors: [e.message] });
				console.log(path, e.message);
			}
		}
	}
	await Promise.all(Array.from({ length: 4 }, worker));
	fs.mkdirSync('.next/semantic-check', { recursive: true });
	fs.writeFileSync('.next/semantic-check/report.json', JSON.stringify(report, null, 2));
	console.log('Checked ' + unique.length + ' URLs; failures: ' + failed);
	process.exitCode = failed ? 1 : 0;
})().catch(e => {
	console.error(e.message);
	process.exitCode = 1;
});
