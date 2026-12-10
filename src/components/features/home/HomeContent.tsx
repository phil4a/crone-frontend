import { FeedbackForm } from '@/components/common/FeedbackForm';
import { Advantages } from '@/components/features/home/Advantages';
import { Hero } from '@/components/features/home/Hero';
import { Projects } from '@/components/features/home/Projects';
import { AClassSection } from '@/components/features/home/a-class-houses/AClassSection';
import { LazyCreating } from '@/components/features/home/creating/LazyCreating';
import { LazyFeatures } from '@/components/features/home/features/LazyFeatures';
import { LazyGeography } from '@/components/features/home/geography/LazyGeography';
import { LazySteps } from '@/components/features/home/steps/LazySteps';
import { ViewportLazy } from '@/components/layout/ViewportLazy';

export function HomeContent({ full = false }: { full?: boolean }) {
	return (
		<main className='flex min-h-screen flex-col'>
			<Hero />
			<Advantages />
			{full ? (
				<AClassSection />
			) : (
				<ViewportLazy rootMargin='400px'>
					<AClassSection />
				</ViewportLazy>
			)}
			<LazyFeatures />
			{full ? (
				<LazyCreating />
			) : (
				<ViewportLazy rootMargin='700px'>
					<LazyCreating />
				</ViewportLazy>
			)}

			<Projects />
			{full ? (
				<LazyGeography />
			) : (
				<ViewportLazy rootMargin='800px'>
					<LazyGeography />
				</ViewportLazy>
			)}
			{full ? (
				<LazySteps />
			) : (
				<ViewportLazy rootMargin='500px'>
					<LazySteps />
				</ViewportLazy>
			)}
			<FeedbackForm formId={225} />
		</main>
	);
}
