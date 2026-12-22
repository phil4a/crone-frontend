import { VERSION, consentMode, notices } from '@/lib/cookies/consent';

export async function POST(request: Request) {
	if (request.headers.get('sec-fetch-site') !== 'same-origin')
		return new Response(null, { status: 403 });
	const mode = consentMode();
	if (request.headers.get('x-consent-mode') !== mode) return new Response(null, { status: 409 });
	const choice = request.headers.get('x-analytics-choice');
	if (request.headers.get('x-notice-version') !== VERSION || (choice !== 'yes' && choice !== 'no'))
		return new Response(null, { status: 400 });
	const timestamp = Date.now();
	console.info(
		'cookie-consent',
		JSON.stringify({ timestamp, choice, version: VERSION, mode, notice: notices[mode] })
	);
	return Response.json({ timestamp });
}
