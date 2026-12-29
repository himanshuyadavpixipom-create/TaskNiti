import { expect, it } from 'vitest';
import { escapeHtml } from './mail';

it('escapes user text', () => {
  expect(escapeHtml(`<b onclick="x">'&`)).toBe('&lt;b onclick=&quot;x&quot;&gt;&#39;&amp;');
});
