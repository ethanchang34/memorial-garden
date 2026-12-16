import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useMatch } from 'react-router';
import { AccountMenu } from '@/features/auth/AccountMenu';
import { usePendingSignOut } from '@/features/auth/usePendingSignOut';
import { SoundToggle } from '@/features/sound/SoundToggle';
import { LookSwitcher } from './LookSwitcher';
import { useInvalidNudge } from './useInvalidNudge';
import { useNewVersion } from './useNewVersion';

export function RootLayout() {
  const { t } = useTranslation();
  usePendingSignOut();
  useNewVersion();
  useInvalidNudge();
  const onGarden = useMatch('/m/:slug') !== null;
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = header.current;
    if (!node || !onGarden) return undefined;
    const update = () => {
      const garden = document.querySelector('[data-garden]')?.getBoundingClientRect();
      if (garden && garden.top <= 0 && garden.top > -node.offsetHeight)
        node.dataset['overGarden'] = '';
      else delete node.dataset['overGarden'];
    };
    const changes = new MutationObserver(update);
    changes.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      changes.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      delete node.dataset['overGarden'];
    };
  }, [onGarden]);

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
        <div className="flex min-w-0 items-center gap-1">
          {onGarden ? <SoundToggle /> : null}
          <AccountMenu />
        </div>
      </header>
      <main id="main-content">
        <Outlet />
        <LookSwitcher />
      </main>
      <footer className="site-footer flex flex-wrap items-center justify-end gap-x-6 gap-y-2">
        <nav aria-label={t('footer.label')} className="flex gap-2">
          <Link
            className="min-h-touch can-hover:hover:underline inline-flex items-center px-2 underline-offset-4"
            to="/help"
          >
            {t('footer.help')}
          </Link>
          <Link
            className="min-h-touch can-hover:hover:underline inline-flex items-center px-2 underline-offset-4"
            to="/guides"
          >
            {t('footer.guides')}
          </Link>
          <Link
            className="min-h-touch can-hover:hover:underline inline-flex items-center px-2 underline-offset-4"
            to="/contact"
          >
            {t('footer.contact')}
          </Link>
        </nav>
      </footer>
    </>
  );
}
