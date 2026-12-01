class Page {
	HOME = '/';
	SERVICES = '/services';
	SERVICES_DESIGN = '/services/design';
	SERVICES_ALTAY = '/services/altay';
	ABOUT = '/about';

	OBJECTS = '/projects';
	CATALOG = '/house-projects';
	OBJECT(path: string) {
		return `${this.OBJECTS}/${path}`;
	}
	ARTICLES = '/articles';
	ARTICLE(path: string) {
		return `${this.ARTICLES}/${path}`;
	}
	CONTACTS = '/contacts';
	FAQ = '/faq';
	SITE_MAP = '/karta-sajta';
}
export const PAGE = new Page();

export interface PageInfo {
	href: string;
	title: string;
}

export const PAGE_INFO = {
	HOME: { href: PAGE.HOME, title: 'Главная' },
	ABOUT: { href: PAGE.ABOUT, title: 'О компании' },
	SERVICES: { href: PAGE.SERVICES, title: 'Услуги' },
	OBJECTS: { href: PAGE.OBJECTS, title: 'Объекты' },
	CATALOG: { href: PAGE.CATALOG, title: 'Проекты и цены' },
	ARTICLES: { href: PAGE.ARTICLES, title: 'Полезное' },
	CONTACTS: { href: PAGE.CONTACTS, title: 'Контакты' }
} as const;
