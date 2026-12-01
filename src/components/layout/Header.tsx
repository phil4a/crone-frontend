'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmailIcon, MaxIcon, PhoneIcon, TelegramIcon, WhatsappIcon } from '@/components/ui/Icons';
import { Logo } from '@/components/ui/Logo';

import { MAIN_MENU } from '@/config/navigation.config';
import { SITE_CONFIG } from '@/config/site.config';

import { useFeedbackModalStore } from '@/store/feedbackModal';
import { useHeaderStore } from '@/store/header';

import { useActivePath } from '@/hooks/useActivePath';

import { cn } from '@/lib/utils';

export function Header() {
	const [isScrolled, setIsScrolled] = useState(false);
	const [menuPath, setMenuPath] = useState<string | null>(null);
	const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
	const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);
	const { pathname, isActivePath } = useActivePath();
	const { theme } = useHeaderStore();
	const openFeedbackModal = useFeedbackModalStore(state => state.open);

	const closeMenu = () => {
		setMenuPath(null);
		setOpenSubmenu(null);
		setHoveredMenu(null);
	};

	useEffect(() => {
		const handleScroll = () => {
			setIsScrolled(window.scrollY > 50);
		};

		// Check initial scroll
		handleScroll();

		window.addEventListener('scroll', handleScroll);
		return () => window.removeEventListener('scroll', handleScroll);
	}, []);

	useEffect(() => {
		if (typeof document === 'undefined') return;

		const originalOverflow = document.body.style.overflow;

		if (menuPath === pathname) {
			document.body.style.overflow = 'hidden';
		} else {
			document.body.style.overflow = originalOverflow;
		}

		return () => {
			document.body.style.overflow = originalOverflow;
		};
	}, [menuPath, pathname]);

	// Determine styles based on theme and state
	const isLightTheme = theme === 'light';

	// Background logic
	// 1. Menu Open -> White
	// 2. Light Theme (White Section) -> White
	// 3. Dark/Transparent Theme:
	//    - Scrolled -> Blurred Dark
	//    - Top -> Transparent
	const isMenuOpen = menuPath === pathname;
	const bgClass = (() => {
		if (isMenuOpen) return 'bg-white';
		if (isLightTheme)
			return 'bg-white/80 backdrop-blur-sm shadow-[0px_5px_16px_0px_rgba(241,236,231,0.4)]';
		if (isScrolled) return 'bg-black/15 backdrop-blur-sm';
		return 'bg-transparent';
	})();

	// Text Color Logic
	// Light Theme or Menu Open -> Main (Dark) Color
	// Dark/Transparent Theme -> White Color
	const isDarkText = isMenuOpen || isLightTheme;
	const textColorClass = isDarkText ? 'text-brown' : 'text-white';
	const linkColorClass = isDarkText ? 'text-main' : 'text-white';
	const hoverColorClass = isDarkText ? 'hover:text-beige' : 'hover:text-beige';

	// Logo Color
	const logoColorClass = isDarkText ? 'text-brown' : 'text-white';

	return (
		<header
			className={cn(
				'fixed left-0 top-0 z-2 w-full transition-all duration-500',
				bgClass,
				isScrolled ? 'py-2' : 'py-5 md:py-5'
				// Override padding if menu is open to match design if needed,
				// but usually menu open keeps current padding or fixed.
				// Let's keep scroll logic for padding.
			)}
		>
			<div
				className={cn(
					'container flex items-center justify-between gap-7.5 transition-[padding] duration-300'
				)}
			>
				<Link
					href='/'
					className='group relative z-3 shrink-0'
					aria-label='На главную'
				>
					<span className='sr-only'>На главную</span>
					<Logo className={cn('w-40.5 transition-colors duration-300 xl:w-62.5', logoColorClass)} />
				</Link>

				<div className='hidden md:flex flex-1 xl:hidden gap-8 justify-end'>
					<Link
						href={SITE_CONFIG.contacts.email.href}
						aria-label={`Написать на ${SITE_CONFIG.contacts.email.label}`}
						className={cn(
							'group flex items-center gap-2.5 transition-colors text-sm font-bold',
							textColorClass,
							hoverColorClass
						)}
					>
						<EmailIcon className='transition-colors group-hover:text-beige' />
						<span className='hidden 2xl:inline text-nowrap'>
							{SITE_CONFIG.contacts.email.label}
						</span>
					</Link>

					<Link
						href={SITE_CONFIG.contacts.phone.href}
						aria-label={`Позвонить по номеру ${SITE_CONFIG.contacts.phone.label}`}
						className={cn(
							'group flex items-center gap-2.5 transition-colors text-sm font-bold',
							textColorClass,
							hoverColorClass
						)}
					>
						<PhoneIcon className='transition-colors group-hover:text-beige' />
						<span className='hidden 2xl:inline text-nowrap'>
							{SITE_CONFIG.contacts.phone.label}
						</span>
					</Link>

					<Link
						href={SITE_CONFIG.contacts.socials.telegram}
						aria-label='Открыть Telegram'
						className={cn('transition-colors', textColorClass, hoverColorClass)}
						target='_blank'
						rel='noopener noreferrer'
					>
						<TelegramIcon />
					</Link>

					<Link
						href={SITE_CONFIG.contacts.socials.whatsapp}
						aria-label='Открыть WhatsApp'
						className={cn('transition-colors', textColorClass, hoverColorClass)}
						target='_blank'
						rel='noopener noreferrer'
					>
						<WhatsappIcon />
					</Link>
					<Link
						href={SITE_CONFIG.contacts.socials.max}
						aria-label='Открыть Max'
						className={cn('transition-colors', textColorClass, hoverColorClass)}
						target='_blank'
						rel='noopener noreferrer'
					>
						<MaxIcon />
					</Link>
				</div>
				<button
					type='button'
					className='xl:hidden z-5 bg-beige h-11 w-11 flex items-center justify-center rounded-lg'
					aria-label={isMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
					aria-expanded={isMenuOpen}
					aria-controls='site-menu'
					onClick={() => setMenuPath(prev => (prev === pathname ? null : pathname))}
				>
					<div className={cn('relative h-4.5 w-6 cursor-pointer', isMenuOpen && 'menu-open')}>
						<span
							className={cn(
								'absolute left-0 top-[calc(50%-1px)] h-0.5 w-full bg-white transition-all duration-300',
								isMenuOpen && 'scale-0'
							)}
						/>
						<span
							className={cn(
								'absolute left-0 top-0 h-0.5 w-full bg-white transition-all duration-300',
								isMenuOpen && 'top-[calc(50%-1px)] rotate-45'
							)}
						/>
						<span
							className={cn(
								'absolute bottom-0 left-0 h-0.5 w-full bg-white transition-all duration-300',
								isMenuOpen && 'bottom-[calc(50%-1px)] -rotate-45'
							)}
						/>
					</div>
				</button>

				<div
					id='site-menu'
					className={cn(
						'fixed inset-0 z-2 flex flex-col bg-white px-5 md:px-10 pt-25 pb-5 transition-all duration-300 xl:static xl:flex xl:flex-1 h-dvh xl:h-auto xl:w-auto xl:translate-x-0 xl:flex-row xl:items-center xl:justify-between xl:gap-7.5 xl:bg-transparent xl:p-0',
						!isMenuOpen && 'translate-x-full'
					)}
				>
					<nav className='mb-10 xl:mb-0 xl:grow'>
						<ul className='flex flex-col gap-6 xl:flex-row xl:gap-8 justify-center'>
							{MAIN_MENU.map(item => {
								const isActive =
									isActivePath(item.href) || item.submenu?.some(child => isActivePath(child.href));
								const hasSubmenu = Boolean(item.submenu?.length);
								const linkClassName = cn(
									'relative text-lg font-medium uppercase transition-colors after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-beige after:transition-[width] hover:after:w-full xl:text-base text-nowrap',
									linkColorClass,
									hoverColorClass,
									isActive && 'after:w-full'
								);

								if (!hasSubmenu) {
									return (
										<li key={item.href}>
											<Link
												href={item.href}
												onClick={closeMenu}
												className={linkClassName}
												aria-current={isActive ? 'page' : undefined}
											>
												{item.label}
											</Link>
										</li>
									);
								}

								const isSubOpen = openSubmenu === item.href;
								const isDesktopOpen = hoveredMenu === item.href;

								return (
									<li
										key={item.href}
										className='xl:relative'
										onMouseEnter={() => setHoveredMenu(item.href)}
										onMouseLeave={() => setHoveredMenu(null)}
										onFocus={() => setHoveredMenu(item.href)}
										onBlur={e => {
											if (!e.currentTarget.contains(e.relatedTarget as Node)) {
												setHoveredMenu(null);
											}
										}}
									>
										<div className='flex items-center justify-between gap-3 xl:justify-start'>
											<Link
												href={item.href}
												onClick={closeMenu}
												className={linkClassName}
												aria-current={isActive ? 'page' : undefined}
											>
												{item.label}
											</Link>
											<button
												type='button'
												onClick={() =>
													setOpenSubmenu(prev => (prev === item.href ? null : item.href))
												}
												className={cn(
													'xl:hidden flex h-8 w-8 items-center justify-center transition-colors',
													linkColorClass,
													hoverColorClass
												)}
												aria-label={isSubOpen ? 'Свернуть подменю' : 'Развернуть подменю'}
												aria-expanded={isSubOpen}
											>
												<svg
													width='16'
													height='16'
													viewBox='0 0 16 16'
													fill='none'
													className={cn(
														'transition-transform duration-300',
														isSubOpen && 'rotate-180'
													)}
													aria-hidden='true'
												>
													<path
														d='M4 6l4 4 4-4'
														stroke='currentColor'
														strokeWidth='1.6'
														strokeLinecap='round'
														strokeLinejoin='round'
													/>
												</svg>
											</button>
										</div>

										{/* Mobile accordion */}
										<ul
											className={cn(
												'xl:hidden flex-col gap-4 pl-4 pt-4 border-l border-light-beige mt-2',
												isSubOpen ? 'flex' : 'hidden'
											)}
										>
											{item.submenu?.map(sub => {
												const isSubActive = pathname === sub.href;
												return (
													<li key={sub.href}>
														<Link
															href={sub.href}
															onClick={closeMenu}
															className={cn(
																'text-base font-medium transition-colors',
																linkColorClass,
																hoverColorClass,
																isSubActive && 'text-beige'
															)}
															aria-current={isSubActive ? 'page' : undefined}
														>
															{sub.label}
														</Link>
													</li>
												);
											})}
										</ul>

										{/* Desktop dropdown */}
										<div
											className={cn(
												'hidden xl:block xl:absolute xl:left-0 xl:top-full xl:pt-4 xl:transition-all xl:duration-300',
												isDesktopOpen
													? 'xl:visible xl:translate-y-0 xl:opacity-100'
													: 'xl:invisible xl:translate-y-1 xl:opacity-0'
											)}
										>
											<ul className='flex min-w-70 flex-col gap-1 rounded-lg bg-white p-2 shadow-[0px_12px_32px_0px_rgba(97,65,55,0.16)]'>
												{item.submenu?.map(sub => {
													const isSubActive = pathname === sub.href;
													return (
														<li key={sub.href}>
															<Link
																href={sub.href}
																onClick={closeMenu}
																className={cn(
																	'block rounded-md px-4 py-2.5 text-base font-medium text-main transition-colors hover:bg-light-beige hover:text-brown',
																	isSubActive && 'bg-light-beige text-brown'
																)}
																aria-current={isSubActive ? 'page' : undefined}
															>
																{sub.label}
															</Link>
														</li>
													);
												})}
											</ul>
										</div>
									</li>
								);
							})}
						</ul>
					</nav>

					<div className='flex flex-1 flex-col gap-7.5 xl:flex-row xl:items-center 2xl:gap-8 justify-end xl:grow-0'>
						<Link
							href={SITE_CONFIG.contacts.email.href}
							onClick={closeMenu}
							aria-label={`Написать на ${SITE_CONFIG.contacts.email.label}`}
							className={cn(
								'group flex items-center gap-2.5 transition-colors text-sm font-bold',
								textColorClass,
								hoverColorClass
							)}
						>
							<EmailIcon className='transition-colors group-hover:text-beige' />
							<span className='inline xl:hidden 2xl:inline text-nowrap'>
								{SITE_CONFIG.contacts.email.label}
							</span>
						</Link>

						<Link
							href={SITE_CONFIG.contacts.phone.href}
							onClick={closeMenu}
							aria-label={`Позвонить по номеру ${SITE_CONFIG.contacts.phone.label}`}
							className={cn(
								'group flex items-center gap-2.5 transition-colors text-sm font-bold',
								textColorClass,
								hoverColorClass
							)}
						>
							<PhoneIcon className='transition-colors group-hover:text-beige' />
							<span className='inline xl:hidden 2xl:inline text-nowrap'>
								{SITE_CONFIG.contacts.phone.label}
							</span>
						</Link>

						<div className='flex items-center gap-6 xl:gap-4'>
							<Link
								href={SITE_CONFIG.contacts.socials.telegram}
								onClick={closeMenu}
								aria-label='Написать в Telegram'
								className={cn('transition-colors', textColorClass, hoverColorClass)}
								target='_blank'
								rel='noopener noreferrer'
							>
								<TelegramIcon />
							</Link>
							<Link
								href={SITE_CONFIG.contacts.socials.whatsapp}
								onClick={closeMenu}
								aria-label='Написать в WhatsApp'
								className={cn('transition-colors', textColorClass, hoverColorClass)}
								target='_blank'
								rel='noopener noreferrer'
							>
								<WhatsappIcon />
							</Link>
							<Link
								href={SITE_CONFIG.contacts.socials.max}
								onClick={closeMenu}
								aria-label='Написать в Max'
								className={cn('transition-colors', textColorClass, hoverColorClass)}
								target='_blank'
								rel='noopener noreferrer'
							>
								<MaxIcon />
							</Link>
						</div>

						<Button
							type='button'
							onClick={openFeedbackModal}
							className={cn('mt-0 xl:w-auto')}
						>
							Оставить заявку
						</Button>
					</div>
				</div>
			</div>
		</header>
	);
}
