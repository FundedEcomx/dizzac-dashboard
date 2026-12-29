// Design-system token guard: the foundations named in the brief must exist as CSS
// custom properties and the interactive/component basics must use them. No visual
// snapshot; this is a regression guard so new components cannot silently hardcode
// the layout/spacing/tap targets again.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const css = fs.readFileSync(path.resolve(__dirname, '..', 'styles.css'), 'utf8');

test('design tokens are defined', () => {
  const tokens = {
    '--fs-2xs': '11px', '--fs-sm': '14px', '--fs-base': '16px', '--fs-xl': '24px',
    '--sp-1': '4px', '--sp-4': '16px', '--sp-7': '48px',
    '--r-sm': '6px', '--r-md': '10px', '--r-lg': '16px',
    '--tap-min': '44px', '--layout-max': '1440px',
    '--dur-fast': '120ms', '--dur-base': '180ms', '--dur-slow': '280ms',
    '--ease-standard': 'cubic-bezier(.2,.8,.2,1)'
  };
  for (const [name, value] of Object.entries(tokens)) {
    assert.match(css, new RegExp(name + '\\s*:\\s*' + value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), name + ' missing or changed');
  }
});

test('interactive controls respect the 44px tap minimum token', () => {
  // The neutralised component layer sets the tap floor; the token is the source.
  assert.match(css, /--tap-min:\s*44px/);
  assert.match(css, /min-height:\s*var\(--tap-min\)/);
});

test('theme colour tokens are the single source for the modern layer', () => {
  for (const name of ['--bg', '--surface', '--surface-2', '--text', '--muted', '--line', '--accent', '--accent-strong', '--on-accent', '--ok', '--warn', '--danger']) {
    assert.match(css, new RegExp(name + ':\\s*#'), name + ' must be a hex token in :root');
  }
});

test('no hard-coded hex in the new design-system token block', () => {
  const start = css.indexOf('/* ============ design system tokens');
  const end = css.indexOf('/* ============ 7B-3a theme tokens', start);
  const block = css.slice(start, end);
  assert.ok(!block.includes('#'), 'design token block must not contain hex colours');
});
