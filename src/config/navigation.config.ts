import { PAGE } from './pages.config';

export interface IMenuItem {
	label: string;
	href: string;
	// icon?: React.ComponentType;
	submenu?: IMenuItem[];
}

export const MAIN_MENU: IMenuItem[] = [
	{
		label: 'Услуги',
		href: PAGE.SERVICES,
		submenu: [
			{ label: 'Строительство под ключ', href: PAGE.SERVICES },
			{ label: 'Проектирование', href: PAGE.SERVICES_DESIGN },
			{ label: 'Строительство на Алтае', href: PAGE.SERVICES_ALTAY }
		]
	},
	{
		label: 'Объекты',
		href: PAGE.OBJECTS,
		submenu: [
			{ label: 'Реализованные объекты', href: PAGE.OBJECTS },
			{ label: 'Проекты и цены', href: PAGE.CATALOG }
		]
	},
	{
		label: 'О компании',
		href: PAGE.ABOUT
	},
	{
		label: 'Контакты',
		href: PAGE.CONTACTS
	},
	{
		label: 'Статьи',
		href: PAGE.ARTICLES
	},
	{
		label: 'Помощь',
		href: PAGE.FAQ
	}
];

export const FOOTER_MENU: IMenuItem[] = [
	{ label: 'Проекты и цены', href: PAGE.CATALOG },
	{ label: 'О компании', href: PAGE.ABOUT },
	{ label: 'Контакты', href: PAGE.CONTACTS },
	{ label: 'Услуги', href: PAGE.SERVICES },
	{ label: 'Статьи', href: PAGE.ARTICLES },
	{ label: 'Помощь', href: PAGE.FAQ },
	{ label: 'Карта сайта', href: PAGE.SITE_MAP }
];
