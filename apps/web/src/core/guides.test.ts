import { describe, expect, it } from 'vitest';
import en from '@/locales/en/common.json';
import { GUIDES, guideBySlug } from './guides';

type Sections = Record<string, Record<string, string>>;
const items = en.guides.items as Record<
  string,
  { title: string; summary: string; sections: Sections }
>;

describe('guides', () => {
  it('every guide has its title, summary and every paragraph written', () => {
    expect(GUIDES).toHaveLength(6);
    for (const guide of GUIDES) {
      const text = items[guide.key]!;
      expect(text.title.length).toBeGreaterThan(5);
      expect(text.summary.length).toBeGreaterThan(20);
      expect(Object.keys(text.sections)).toHaveLength(guide.sections.length);
      guide.sections.forEach((count, index) => {
        const section = text.sections[`s${index + 1}`]!;
        expect(section['heading']).toBeTruthy();
        expect(Object.keys(section)).toHaveLength(count + 1);
      });
    }
  });

  it('finds guides by address and has unique addresses', () => {
    expect(guideBySlug('how-to-write-an-epitaph')?.key).toBe('epitaph');
    expect(guideBySlug('nope')).toBeNull();
    expect(new Set(GUIDES.map((guide) => guide.slug)).size).toBe(GUIDES.length);
  });
});
