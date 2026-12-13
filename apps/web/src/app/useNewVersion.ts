import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { isNewerBuild, safeToReload } from '@/core/appVersion';

function busy() {
  if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return true;
  const active = document.activeElement;
  return active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement;
}

export function useNewVersion() {
  const location = useLocation();
  const stale = useRef(false);
  const first = useRef(true);

  useEffect(() => {
    if (import.meta.env.DEV) return undefined;
    const check = async () => {
      if (document.visibilityState !== 'visible' || stale.current) return;
      try {
        const response = await fetch('/version.json', { cache: 'no-store' });
        if (!response.ok) return;
        if (!isNewerBuild(__BUILD_ID__, await response.json())) return;
      } catch {
        return;
      }
      stale.current = true;
      if (safeToReload(window.location.pathname, busy())) window.location.reload();
    };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (stale.current) window.location.reload();
  }, [location.pathname]);
}
