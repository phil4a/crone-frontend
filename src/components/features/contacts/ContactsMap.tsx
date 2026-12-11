import { YandexMap } from '@/components/common/YandexMap';
import { HeaderThemeObserver } from '@/components/layout/HeaderThemeObserver';
import { SITE_CONFIG } from '@/config/site.config';

const { address, coordinates } = SITE_CONFIG.contacts;
const points = [{ ...coordinates, title: 'Крона Групп', description: address }];
const officeUrl = `https://yandex.ru/maps/?rtext=~${coordinates.lat},${coordinates.lng}&rtt=auto`;

export function ContactsMap() {
	return (
		<div className='h-87.5 w-full md:h-125 lg:h-187.5'>
			<HeaderThemeObserver theme='transparent' />
			<YandexMap
				center={coordinates}
				zoom={16}
				mobileZoom={15}
				points={points}
				label='Карта проезда к офису'
				className='size-full bg-gray-100'
				fallback={<a className='underline' href={officeUrl}>Открыть адрес в Яндекс Картах</a>}
			/>
		</div>
	);
}
