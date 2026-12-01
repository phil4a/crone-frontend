import { PRICE_NOTE, formatRubles } from '@/lib/projects/price';
import type { Project } from '@/types/project.types';

export function ProjectPrice({
	price,
	variant = 'card'
}: {
	price: Project['price'];
	variant?: 'card' | 'detail';
}) {
	if (!price) return null;

	return (
		<div className='text-brown'>
			{variant === 'detail' ? (
				<>
					<p className='text-3xl font-semibold tabular-nums'>от {formatRubles(price.total)}</p>
					<p className='mt-1 text-xs text-dark-gray'>{PRICE_NOTE}</p>
				</>
			) : (
				<p className='text-2xl font-semibold tabular-nums'>
					от {formatRubles(price.total)}
					<span
						aria-hidden='true'
						className='align-super text-base'
					>
						*
					</span>
				</p>
			)}
		</div>
	);
}
