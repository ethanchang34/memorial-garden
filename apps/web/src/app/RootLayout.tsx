import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet } from 'react-router';
import { AccountMenu } from '@/features/auth/AccountMenu';
import { usePendingSignOut } from '@/features/auth/usePendingSignOut';

export function RootLayout() {
  const { t } = useTranslation();
  usePendingSignOut();
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = header.current;
    if (!node) return undefined;
    let watched: Element | null = null;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) node.dataset['overGarden'] = '';
        else delete node.dataset['overGarden'];
      },
      { rootMargin: '-64px 0px 0px 0px' },
    );
    const watch = () => {
      const garden = document.querySelector('[data-garden]');
      if (garden === watched) return;
      if (watched) seen.unobserve(watched);
      watched = garden;
      if (garden) seen.observe(garden);
      else delete node.dataset['overGarden'];
    };
    const changes = new MutationObserver(watch);
    changes.observe(document.body, { childList: true, subtree: true });
    watch();
    return () => {
      changes.disconnect();
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    document.title = t('brand.name');
  }, [t]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        {t('accessibility.skipToContent')}
      </a>
      <header ref={header} className="site-header">
        <Link className="brand" to="/" aria-label={t('brand.name')}>
          <span className="brand-mark" aria-hidden="true">
            ✿
          </span>
          <span className="max-[359px]:sr-only">{t('brand.name')}</span>
        </Link>
        <AccountMenu />
      </header>
      <main id="main-content">
        <Outlet />
      </main>
      <footer className="site-footer">{t('home.comingSoon')}</footer>
    </>
  );
}
