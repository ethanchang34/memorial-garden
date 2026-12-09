export const MEMORY_PROMPT_COUNT = 30;
export const MEMORY_PROMPTS_KEY = 'memorial-garden:memory-prompts';

export function promptKey(index: number): string {
  return `p${String((((index % MEMORY_PROMPT_COUNT) + MEMORY_PROMPT_COUNT) % MEMORY_PROMPT_COUNT) + 1).padStart(2, '0')}`;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

export function promptsHidden(stored: string | null): boolean {
  return stored === 'off';
}
