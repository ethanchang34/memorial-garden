import { describe, expect, it } from 'vitest';
import { layoutStoneName, type MeasureText } from './stoneName';

const measure: MeasureText = (text, size) => Array.from(text).length * 0.6 * size;
const options = { maxWidth: 96, maxSize: 17, minSize: 10, comfortableSize: 14, maxLines: 3 };

describe('layoutStoneName', () => {
  it('keeps a short name on one line at full size', () => {
    expect(layoutStoneName('Ana Ruiz', measure, options)).toEqual({
      lines: ['Ana Ruiz'],
      size: 17,
      abbreviated: false,
      truncated: false,
    });
  });

  it('wraps onto balanced lines before shrinking below a comfortable size', () => {
    const layout = layoutStoneName('Margaret Elizabeth Thompson', measure, options);
    expect(layout.lines).toEqual(['Margaret', 'Elizabeth', 'Thompson']);
    expect(layout.size).toBeGreaterThanOrEqual(14);
  });

  it('never uses more than three lines', () => {
    const layout = layoutStoneName('Maria Guadalupe Fernández de la Cruz', measure, options);
    expect(layout.lines.length).toBeLessThanOrEqual(3);
    expect(layout.truncated).toBe(false);
  });

  it('breaks after a hyphen without adding a space', () => {
    const layout = layoutStoneName('Thompson-Whitakerson', measure, {
      ...options,
      maxSize: 30,
      comfortableSize: 30,
    });
    expect(layout.lines).toEqual(['Thompson-', 'Whitakerson']);
  });

  it('shortens middle names to initials when the full name would be too small', () => {
    const layout = layoutStoneName(
      'Alexandrina Wilhelmina Bartholomew Montgomery-Fitzgerald Underwood',
      measure,
      options,
    );
    expect(layout.abbreviated).toBe(true);
    expect(layout.lines.join(' ')).toContain('W.');
    expect(layout.lines[0]).toMatch(/^Alexandrina/);
    expect(layout.size).toBeGreaterThanOrEqual(10);
  });

  it('shortens one middle name at a time and never a hyphenated surname', () => {
    const layout = layoutStoneName('Margaret Elizabeth Thompson-Whitakerfield', measure, {
      ...options,
      minSize: 12,
    });
    expect(layout.lines.join(' ')).toContain('Thompson-');
    expect(layout.lines.join(' ')).not.toContain('T.');
  });

  it('shortens a hyphenated middle surname only after the plain middle names', () => {
    const layout = layoutStoneName(
      'Bartholomew Alexander Wolfgang Montgomery-Fitzgerald Underwood',
      measure,
      { ...options, maxWidth: 80 },
    );
    expect(layout.truncated).toBe(false);
    expect(layout.lines.join(' ')).toContain('A. W. M.-F.');
    expect(layout.lines.at(-1)).toContain('Underwood');
  });

  it('keeps particles such as "de la" whole when abbreviating', () => {
    const layout = layoutStoneName(
      'Wilhelmina Bartholomewina de la Montgomeryshire Fitzgeraldington',
      measure,
      options,
    );
    expect(layout.lines.join(' ')).toContain('de la');
  });

  it('trims an unbreakable name with an ellipsis as a last resort', () => {
    const layout = layoutStoneName('Supercalifragilisticexpialidocious', measure, options);
    expect(layout.truncated).toBe(true);
    expect(layout.lines).toHaveLength(1);
    expect(layout.lines[0]!.endsWith('…')).toBe(true);
    expect(measure(layout.lines[0]!, layout.size)).toBeLessThanOrEqual(96);
  });
});
