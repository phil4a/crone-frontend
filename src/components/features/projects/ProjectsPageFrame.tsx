'use client';

import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';

import { HeaderThemeObserver } from '@/components/layout/HeaderThemeObserver';
import { Title } from '@/components/ui/Title';

import { useProjectTags } from '@/hooks/projects/useProjectTags';

/** Keep the page landmark and heading mounted while results load. */
export function ProjectsPageFrame({
	catalog = false,
	children
}: {
	catalog?: boolean;
	children: ReactNode;
}) {
	const params = useSearchParams();
	const { getPageTitle } = useProjectTags(!catalog);
	return (
		<main className='pt-38 pb-27 container min-h-screen'>
			<HeaderThemeObserver theme='light' />
			<Title as='h1'>
				{catalog ? 'Проекты домов из клееного бруса' : getPageTitle(params.get('tag'))}
			</Title>
			{children}
		</main>
	);
}
