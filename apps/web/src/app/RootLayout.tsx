import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useMatch } from 'react-router';
import { AccountMenu } from '@/features/auth/AccountMenu';
import { usePendingSignOut } from '@/features/auth/usePendingSignOut';
import { SoundToggle } from '@/features/sound/SoundToggle';

export function RootLayout() {
  const { t } = useTranslation();
  usePendingSignOut();
  const onGarden = useMatch('/m/:slug') !== null;

  useEffect(() => {
    document.title = t('brand.name');
  }, [t]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        {t('accessibility.skipToContent')}
      </a>
      <header className="site-header">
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
      </main>
      <footer className="site-footer">{t('home.comingSoon')}</footer>
    </>
  );
}
