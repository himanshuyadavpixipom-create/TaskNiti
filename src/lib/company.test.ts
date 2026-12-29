import { describe, expect, it } from 'vitest';
import { companySlug } from './company';

describe('companySlug', () => {
  it('ignores case, spaces and punctuation', () => {
    expect(companySlug('Demo Studio')).toBe('demostudio');
    expect(companySlug('  demo-studio. ')).toBe('demostudio');
  });

  it('keeps Hindi names', () => {
    expect(companySlug('टास्क नीति')).toBe('टास्कनीति');
  });

  it('returns empty for a name with no letters', () => {
    expect(companySlug('--- !')).toBe('');
  });
});
