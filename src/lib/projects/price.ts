export const CATALOG_CATEGORY = 'house-projects';
export const PRICE_RULE = { threshold: 200, large: 125_000, small: 145_000 } as const;
export const PRICE_NOTE =
	'Цена указана за тепловой контур и не является публичной офертой. Точная стоимость рассчитывается индивидуально.';
const rubles = new Intl.NumberFormat('ru-RU');
export const formatRubles = (value: number) => `${rubles.format(value)} ₽`;

export function getProjectPrice(area: number) {
	if (!Number.isFinite(area) || area <= 0) return null;
	const perSqm = area >= PRICE_RULE.threshold ? PRICE_RULE.large : PRICE_RULE.small;
	return { perSqm, total: Math.round(area * perSqm) };
}
