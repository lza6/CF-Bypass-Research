import { readFileSync } from 'node:fs';

const css = readFileSync('app/globals.css', 'utf8');
const darkBlock = css.match(/:root\s*\{([\s\S]*?)\}/)[1];
const lightBlock = css.match(/html\[data-theme="light"\]\s*\{([\s\S]*?)\}/)[1];

const srgbToLinear = (c) =>
  c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;

const fromHex = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => srgbToLinear(parseInt(h.slice(i, i + 2), 16) / 255));
};

const fromOklch = (L, C, H) => {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, v)));
};

const parseColor = (raw) => {
  if (raw.startsWith('#')) return fromHex(raw);
  const m = raw.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
  return m ? fromOklch(Number(m[1]), Number(m[2]), Number(m[3])) : null;
};

const parse = (block) =>
  Object.fromEntries(
    [
      ...block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6}|oklch\([^)]*\))/g),
    ].map((m) => [m[1], parseColor(m[2])])
  );

const lum = (rgb) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
const ratio = (a, b) => {
  if (!a || !b) return NaN;
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

const failures = [];
for (const [name, tokens] of [
  ['dark', parse(darkBlock)],
  ['light', parse(lightBlock)],
]) {
  for (const key of ['ink', 'muted', 'primary', 'secondary', 'success', 'warning', 'danger', 'info']) {
    for (const bg of ['bg', 'surface']) {
      const value = ratio(tokens[key], tokens[bg]);
      if (!(value >= 4.5)) failures.push(`${name}: ${key} on ${bg} = ${Number.isNaN(value) ? 'unparseable' : value.toFixed(2)} < 4.5`);
    }
  }
  const button = ratio(tokens['on-primary'], tokens.primary);
  if (!(button >= 4.5)) failures.push(`${name}: on-primary on primary = ${Number.isNaN(button) ? 'unparseable' : button.toFixed(2)} < 4.5`);
  const focus = ratio(tokens.primary, tokens.bg);
  if (!(focus >= 3)) failures.push(`${name}: focus primary on bg = ${Number.isNaN(focus) ? 'unparseable' : focus.toFixed(2)} < 3`);
}

if (failures.length) {
  console.error('contrast failures:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('contrast OK: dark/light text tokens >= 4.5, focus ring >= 3');
