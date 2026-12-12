import { createHash } from 'node:crypto';

import { loadDocument } from '@/lib/content-loaders';

async function loadVersion(uri: string): Promise<string> {
	const { page } = await loadDocument(uri);
	if (!page?.content?.trim()) {
		throw new Error(`Required feedback document is unavailable: ${uri}`);
	}

	return createHash('sha256')
		.update(JSON.stringify([page.title, page.content]))
		.digest('hex');
}

export async function loadFeedbackDocumentVersions() {
	const [personalDataConsent, userAgreement] = await Promise.all([
		loadVersion('/personal-data-consent/'),
		loadVersion('/user-agreement/')
	]);

	return { personalDataConsent, userAgreement };
}
