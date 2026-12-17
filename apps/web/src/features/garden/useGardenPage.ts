import { useLayoutEffect } from 'react';

let pages = 0;

export function useGardenPage() {
  useLayoutEffect(() => {
    pages += 1;
    document.documentElement.dataset['gardenPage'] = '';
    return () => {
      pages -= 1;
      if (pages === 0) delete document.documentElement.dataset['gardenPage'];
    };
  }, []);
}
