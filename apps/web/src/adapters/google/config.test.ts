import { describe, expect, it } from 'vitest';
import { googleClientId } from './config';

describe('googleClientId', () => {
  it('turns Google’s button on only where Google allows the origin', () => {
    expect(googleClientId('https://emberlygrove.com', '')).toMatch(
      /\.apps\.googleusercontent\.com$/,
    );
    expect(googleClientId('https://www.emberlygrove.com', '')).not.toBeNull();
    expect(googleClientId('https://memorial-garden-2ub.pages.dev', '')).not.toBeNull();
    expect(googleClientId('https://fix-thing.memorial-garden-2ub.pages.dev', '')).toBeNull();
    expect(googleClientId('http://localhost:4173', '')).toBeNull();
    expect(googleClientId('https://evil.example', '')).toBeNull();
  });

  it('accepts extra origins for tests', () => {
    expect(googleClientId('http://localhost:4180', 'http://localhost:4180')).not.toBeNull();
  });
});
