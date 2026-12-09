import { describe, expect, it } from 'vitest';
import { firstName, MEMORY_PROMPT_COUNT, promptKey, promptsHidden } from './memoryPrompts';
import en from '@/locales/en/common.json';

describe('memory prompts', () => {
  it('cycles through every prompt and wraps around', () => {
    expect(promptKey(0)).toBe('p01');
    expect(promptKey(MEMORY_PROMPT_COUNT - 1)).toBe('p30');
    expect(promptKey(MEMORY_PROMPT_COUNT)).toBe('p01');
    expect(promptKey(-1)).toBe('p30');
  });

  it('has a question and an opening line for every prompt', () => {
    const prompts = en.memorial.notes.prompts.items as Record<
      string,
      { question: string; opener: string }
    >;
    for (let index = 0; index < MEMORY_PROMPT_COUNT; index += 1) {
      const prompt = prompts[promptKey(index)];
      expect(prompt?.question.length).toBeGreaterThan(5);
      expect(prompt?.opener.length).toBeGreaterThan(2);
    }
    expect(Object.keys(prompts)).toHaveLength(MEMORY_PROMPT_COUNT);
  });

  it('uses the first name and remembers when hidden', () => {
    expect(firstName('  Rosa María Martínez ')).toBe('Rosa');
    expect(promptsHidden('off')).toBe(true);
    expect(promptsHidden(null)).toBe(false);
  });
});
