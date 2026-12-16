import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const LOOKS = ['current', 'stone', 'paper', 'paperstone', 'marker'] as const;
type Look = (typeof LOOKS)[number];
const KEY = 'memorial-garden:look';

function initialLook(): Look | null {
  const asked = new URLSearchParams(window.location.search).get('look');
  if (asked && (LOOKS as readonly string[]).includes(asked)) {
    window.sessionStorage.setItem(KEY, asked);
    return asked as Look;
  }
  const kept = window.sessionStorage.getItem(KEY);
  return kept && (LOOKS as readonly string[]).includes(kept) ? (kept as Look) : null;
}

export function LookSwitcher() {
  const { t } = useTranslation();
  const [look, setLook] = useState<Look | null>(initialLook);

  useEffect(() => {
    const root = document.documentElement;
    if (look && look !== 'current') root.dataset['look'] = look;
    else delete root.dataset['look'];
    if (look) window.sessionStorage.setItem(KEY, look);
  }, [look]);

  if (look === null) return null;
  return (
    <div
      role="group"
      aria-label={t('dev.look.label')}
      className="fixed bottom-3 left-1/2 z-[90] flex -translate-x-1/2 gap-1 rounded-lg bg-black/75 p-1 text-sm text-white shadow-lg"
      data-look-switcher=""
    >
      {LOOKS.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={look === option}
          onClick={() => setLook(option)}
          className="min-h-touch rounded-md px-3 aria-pressed:bg-white aria-pressed:text-black"
        >
          {t(`dev.look.${option}`)}
        </button>
      ))}
    </div>
  );
}
