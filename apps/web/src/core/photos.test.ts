import { describe, expect, it } from 'vitest';
import { fitWithin, photoCaption, photoErrorCode } from './photos';

describe('photos', () => {
  it('shrinks large photos to fit 2048 px and leaves small ones alone', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(3024, 4032)).toEqual({ width: 1536, height: 2048 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it('tidies captions', () => {
    expect(photoCaption('  Summer   at the lake ')).toBe('Summer at the lake');
    expect(photoCaption('   ')).toBeNull();
    expect(photoCaption('x'.repeat(250))).toHaveLength(200);
  });

  it('maps server hints to error codes', () => {
    expect(photoErrorCode('storage_full')).toBe('storage_full');
    expect(photoErrorCode('anything else')).toBe('unknown');
    expect(photoErrorCode(undefined)).toBe('unknown');
  });
});
