import { YandexMap } from '@/components/common/YandexMap';
import { GEOGRAPHY_MARKERS } from '@/config/geography.data';

const center = { lat: 51.707835, lng: 81.504703 };

export function GeographyMap() {
	return (
		<YandexMap
			center={center}
			zoom={4}
			points={GEOGRAPHY_MARKERS}
			label='География проектов'
			className='h-87.5 w-full overflow-hidden rounded-[20px] bg-gray-100 md:h-125'
			fallback={
				<ul className='flex flex-wrap justify-center gap-x-4 gap-y-2'>
					{GEOGRAPHY_MARKERS.map(point => <li key={point.title}>{point.title}</li>)}
				</ul>
			}
		/>
	);
}
