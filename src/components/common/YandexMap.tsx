'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type Coordinates = [longitude: number, latitude: number];
type MapInstance = {
	readonly zoom: number;
	addChild(child: object): void;
	setLocation(location: { zoom: number }): void;
	destroy(): void;
};

const schemeStyles = [
	{ tags: { all: ['land'] }, elements: 'geometry.fill', stylers: [{ color: '#f7f1e9' }] },
	{ tags: { all: ['building'] }, elements: 'geometry.fill', stylers: [{ color: '#dfc6ad' }] },
	{ tags: { all: ['road'] }, elements: 'geometry.fill', stylers: [{ color: '#fffaf3' }] },
	{ tags: { any: ['road_1', 'road_2'] }, elements: 'geometry.fill', stylers: [{ color: '#e1b286' }] },
	{ tags: { all: ['park'] }, elements: 'geometry.fill', stylers: [{ color: '#dce1cb' }] },
	{ tags: { all: ['water'] }, elements: 'geometry.fill', stylers: [{ color: '#c4dbe2' }] },
	{ tags: { all: ['locality'] }, elements: 'label.text.fill', stylers: [{ color: '#614137' }] },
	{ tags: { all: ['poi'] }, elements: 'label.text', stylers: [{ opacity: 0 }] }
];

type MapsApi = {
	ready: Promise<void>;
	YMap: new (container: HTMLElement, props: {
		location: { center: Coordinates; zoom: number };
		mode: 'vector';
		behaviors: ('drag' | 'pinchZoom' | 'dblClick')[];
	}) => MapInstance;
	YMapDefaultSchemeLayer: new (props: { customization: typeof schemeStyles }) => object;
	YMapDefaultFeaturesLayer: new (props: { zIndex: number }) => object;
	YMapMarker: new (props: { coordinates: Coordinates; blockEvents: boolean }, element: HTMLElement) => object;
};

let apiRequest: Promise<MapsApi> | undefined;

function loadMaps(key: string) {
	apiRequest ??= new Promise<MapsApi>((resolve, reject) => {
		const script = document.createElement('script');
		script.src = `https://api-maps.yandex.ru/v3/?apikey=${encodeURIComponent(key)}&lang=ru_RU`;
		const fail = () => {
			window.clearTimeout(timeout);
			script.remove();
			reject(new Error('Yandex Maps API unavailable'));
		};
		const timeout = window.setTimeout(fail, 15000);
		script.onerror = fail;
		script.onload = () => {
			const api = (window as Window & { ymaps3?: MapsApi }).ymaps3;
			if (!api) {
				fail();
				return;
			}
			api.ready.then(() => {
				window.clearTimeout(timeout);
				resolve(api);
			}, fail);
		};
		document.head.append(script);
	}).catch((error: unknown) => {
		apiRequest = undefined;
		throw error;
	});
	return apiRequest;
}

interface Point {
	lat: number;
	lng: number;
	title: string;
	description?: string;
}

interface Props {
	center: { lat: number; lng: number };
	zoom: number;
	mobileZoom?: number;
	points: readonly Point[];
	className: string;
	label: string;
	fallback: ReactNode;
}

export function YandexMap({ center, zoom, mobileZoom = zoom, points, className, label, fallback }: Props) {
	const container = useRef<HTMLDivElement>(null);
	const mapRef = useRef<MapInstance | undefined>(undefined);
	const key = process.env.NEXT_PUBLIC_YANDEX_MAPS_API_KEY?.trim();
	const [failed, setFailed] = useState(false);
	const [ready, setReady] = useState(false);
	const [showHint, setShowHint] = useState(false);

	useEffect(() => {
		const element = container.current;
		if (!key || !element) return;

		let cancelled = false;
		let map: MapInstance | undefined;
		let hintTimeout: number | undefined;
		const onWheel = (event: WheelEvent) => {
			if (!map || !event.deltaY) return;
			window.clearTimeout(hintTimeout);
			if (event.ctrlKey || event.metaKey) {
				if (!event.cancelable) return;
				event.preventDefault();
				setShowHint(false);
				const unit = [1, 16, 120][event.deltaMode] ?? 1;
				const delta = Math.min(1, Math.abs(event.deltaY) * unit / 120);
				map.setLocation({ zoom: map.zoom - Math.sign(event.deltaY) * delta });
				return;
			}
			setShowHint(true);
			hintTimeout = window.setTimeout(() => setShowHint(false), 1200);
		};
		loadMaps(key).then(api => {
			if (cancelled) return;

			map = new api.YMap(element, {
				mode: 'vector',
				behaviors: ['drag', 'pinchZoom', 'dblClick'],
				location: {
					center: [center.lng, center.lat],
					zoom: window.matchMedia('(max-width: 767px)').matches ? mobileZoom : zoom
				}
			});
			map.addChild(new api.YMapDefaultSchemeLayer({ customization: schemeStyles }));
			map.addChild(new api.YMapDefaultFeaturesLayer({ zIndex: 1800 }));

			let openButton: HTMLButtonElement | undefined;
			for (const point of points) {
				const marker = document.createElement('button');
				marker.type = 'button';
				marker.className = 'relative block h-[45px] w-[37px] -translate-x-1/2 -translate-y-full cursor-pointer overflow-visible focus-visible:outline-2 focus-visible:outline-brown';
				marker.setAttribute('aria-label', point.title);
				marker.setAttribute('aria-expanded', 'false');

				const icon = document.createElement('img');
				icon.alt = '';
				icon.width = 37;
				icon.height = 45;
				icon.className = 'absolute inset-0 h-full w-full';
				icon.draggable = false;

				const fallbackIcon = document.createElement('span');
				fallbackIcon.className = 'absolute inset-x-1 bottom-1 top-2 rotate-45 rounded-tl-full rounded-tr-full rounded-bl-full border-2 border-white bg-brown shadow';
				fallbackIcon.setAttribute('aria-hidden', 'true');
				icon.onerror = () => icon.remove();
				icon.onload = () => fallbackIcon.remove();
				icon.src = '/images/marker.svg';

				const popup = document.createElement('span');
				popup.className = 'absolute bottom-full left-1/2 mb-2 w-max max-w-56 -translate-x-1/2 rounded-lg bg-white p-3 text-left text-black shadow-lg';
				popup.hidden = true;
				const title = document.createElement('strong');
				title.className = 'block';
				title.textContent = point.title;
				popup.append(title);
				if (point.description) {
					const description = document.createElement('span');
					description.textContent = point.description;
					popup.append(description);
				}

				const close = () => {
					popup.hidden = true;
					marker.setAttribute('aria-expanded', 'false');
					openButton = undefined;
				};
				marker.onclick = () => {
					if (openButton === marker) {
						close();
						return;
					}
					openButton?.click();
					popup.hidden = false;
					marker.setAttribute('aria-expanded', 'true');
					openButton = marker;
				};
				marker.onkeydown = event => {
					if (event.key === 'Escape' && openButton === marker) close();
				};
				marker.append(fallbackIcon, icon, popup);
				const markerContent = document.createElement('div');
				markerContent.append(marker);
				map.addChild(new api.YMapMarker({
					coordinates: [point.lng, point.lat],
					blockEvents: true
				}, markerContent));
			}
			mapRef.current = map;
			element.addEventListener('wheel', onWheel, { passive: false, capture: true });
			setReady(true);
		}).catch(() => {
			if (cancelled) return;
			map?.destroy();
			map = undefined;
			setFailed(true);
		});

		return () => {
			cancelled = true;
			window.clearTimeout(hintTimeout);
			element.removeEventListener('wheel', onWheel, true);
			mapRef.current = undefined;
			map?.destroy();
		};
	}, [center, key, mobileZoom, points, zoom]);

	return (
		<div className={className}>
			{!key || failed ? (
				<div className='flex h-full items-center justify-center overflow-auto p-4'>{fallback}</div>
			) : (
				<div className='relative isolate size-full'>
					<div ref={container} role='region' aria-label={label} className='size-full' />
					{ready && (
						<div className='absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col overflow-hidden rounded-lg bg-white text-brown shadow'>
							{([1, -1] as const).map(delta => (
								<button
									key={delta}
									type='button'
									className='size-10 cursor-pointer text-xl hover:bg-beige/30'
									aria-label={delta > 0 ? 'Увеличить масштаб карты' : 'Уменьшить масштаб карты'}
									onClick={() => {
										const map = mapRef.current;
										if (map) map.setLocation({ zoom: map.zoom + delta });
									}}
								>
									{delta > 0 ? '+' : '−'}
								</button>
							))}
						</div>
					)}
					{showHint && (
						<p className='pointer-events-none absolute inset-x-2 top-3 z-10 mx-auto w-fit rounded-lg bg-brown px-3 py-2 text-center text-sm text-white'>
							Для масштаба карты прокручивайте с Ctrl или ⌘
						</p>
					)}
				</div>
			)}
		</div>
	);
}
