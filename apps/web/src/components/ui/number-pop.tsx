import { Children, useState, type ReactNode } from 'react';

export function NumberPop({ children }: { children?: ReactNode }) {
  const value = Children.toArray(children).join('');
  const [seen, setSeen] = useState({ value, direction: '' });
  if (seen.value !== value)
    setSeen({ value, direction: Number(value) < Number(seen.value) ? 'down' : 'up' });
  return (
    <span className="tabular-nums">
      <span key={value} data-pop={seen.direction || undefined}>
        {value}
      </span>
    </span>
  );
}
