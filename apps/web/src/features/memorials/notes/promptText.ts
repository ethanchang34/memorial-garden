import type { TFunction } from 'i18next';
import { firstName, promptKey } from '@/core/memoryPrompts';

export function promptText(t: TFunction, index: number, name: string) {
  const values = { name: firstName(name), interpolation: { escapeValue: false } };
  const key = promptKey(index);
  return {
    key,
    question: t(`memorial.notes.prompts.items.${key}.question`, values),
    opener: t(`memorial.notes.prompts.items.${key}.opener`, values),
  };
}
