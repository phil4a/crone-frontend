import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { DocumentText } from '@/components/layout/DocumentText';
import { loadDocument } from '@/lib/content-loaders';

const PAGE_URI = '/personal-data-consent/';

export const metadata: Metadata = {
	title: 'Согласие на обработку персональных данных | Крона Групп'
};

export const revalidate = 86400;
export const dynamic = 'force-static';

export default async function PersonalDataConsentPage() {
	const { page } = await loadDocument(PAGE_URI);

	if (!page) {
		notFound();
	}

	return <DocumentText page={page} />;
}
