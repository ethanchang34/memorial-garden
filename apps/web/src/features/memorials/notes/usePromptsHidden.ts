import { useState } from 'react';
import { MEMORY_PROMPTS_KEY, promptsHidden } from '@/core/memoryPrompts';

function readHidden(): boolean {
  try {
    return promptsHidden(window.localStorage.getItem(MEMORY_PROMPTS_KEY));
  } catch {
    return false;
  }
}

function writeHidden(hidden: boolean) {
  try {
    if (hidden) window.localStorage.setItem(MEMORY_PROMPTS_KEY, 'off');
    else window.localStorage.removeItem(MEMORY_PROMPTS_KEY);
  } catch {
    return;
  }
}

export function usePromptsHidden() {
  const [hidden, setHidden] = useState(readHidden);
  return [
    hidden,
    (next: boolean) => {
      writeHidden(next);
      setHidden(next);
    },
  ] as const;
}
