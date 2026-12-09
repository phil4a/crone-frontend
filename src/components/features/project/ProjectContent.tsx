import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { FeedbackForm } from '@/components/common/FeedbackForm';
import { ViewportLazy } from '@/components/layout/ViewportLazy';

import { PAGE } from '@/config/pages.config';

import { LazyProjectGallery } from './LazyProjectGallery';
import { LazyProjectRelated } from './LazyProjectRelated';
import { ProjectBackButton } from './ProjectBackButton';
import { ProjectHero } from './ProjectHero';
import { ProjectMainImage } from './ProjectMainImage';
import { ProjectParams } from './ProjectParams';
import { VideoGallery } from './VideoGallery';
import type { Project } from '@/types/project.types';

interface ProjectContentProps {
	project: Project;
	relatedProjects?: Project[];
}

export function ProjectContent({ project, relatedProjects = [] }: ProjectContentProps) {
	return (
		<main className=''>
			<ProjectHero {...project} />
			<ProjectMainImage {...project} />
			<ProjectParams {...project} />
			<ViewportLazy rootMargin='500px'>
				<LazyProjectGallery
					title='Планировка'
					projectAlt={project.title}
					items={project.galleries.plans}
				/>
			</ViewportLazy>
			<ViewportLazy rootMargin='500px'>
				<LazyProjectGallery
					title='Результат'
					projectAlt={project.title}
					items={project.galleries.result}
				/>
			</ViewportLazy>
			<ViewportLazy rootMargin='500px'>
				<LazyProjectGallery
					title='Процесс'
					projectAlt={project.title}
					items={project.galleries.process}
				/>
			</ViewportLazy>
			<ViewportLazy rootMargin='500px'>
				<VideoGallery
					title='Видео'
					projectAlt={project.title}
					items={project.videos.gallery}
				/>
			</ViewportLazy>
			<FeedbackForm
				title='Понравился этот проект? Сделаем под вас!'
				text='Возьмём этот объект за основу и адаптируем под ваш участок, планировку и бюджет — получите индивидуальный проект под ключ. Консультация бесплатна.'
				formId={225}
			/>
			<section className='container mt-12 md:mt-16'>
				<Link
					href='/articles/uhod-za-domom-iz-kleenogo-brusa'
					aria-labelledby='house-care-title'
					className='group grid grid-cols-[5.5rem_1fr] items-center gap-x-4 gap-y-3 rounded-2xl bg-light-beige p-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brown md:grid-cols-[14rem_1fr] md:gap-x-8 md:p-8'
				>
					<Image
						src='/images/projects/uhod-za-domom.jpg'
						width={1084}
						height={813}
						sizes='(min-width: 768px) 224px, 88px'
						alt=''
						className='aspect-4/3 w-full rounded-lg object-cover md:row-span-3'
					/>
					<h2 id='house-care-title' className='text-xl leading-tight md:self-end md:text-3xl'>
						Как ухаживать за домом из клееного бруса
					</h2>
					<p className='col-span-2 max-w-prose md:col-span-1'>
						Что проверить после первой зимы, когда осматривать фасад и водостоки и как следить
						за влажностью в доме. Внутри — чек-лист и календарь работ на четыре сезона.
					</p>
					<span className='col-span-2 inline-flex items-center gap-2 font-medium text-brown group-hover:underline md:col-span-1 md:self-start'>
						Читать руководство <ArrowRight size={18} aria-hidden='true' />
					</span>
				</Link>
			</section>
			{relatedProjects.length > 0 && (
				<ViewportLazy rootMargin='300px'>
					<LazyProjectRelated relatedProjects={relatedProjects} />
				</ViewportLazy>
			)}
			<ProjectBackButton href={project.isCatalogProject ? PAGE.CATALOG : PAGE.OBJECTS} />
		</main>
	);
}
