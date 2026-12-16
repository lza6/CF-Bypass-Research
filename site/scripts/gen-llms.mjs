import { writeFileSync } from 'node:fs';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

const pages = [
  ['首页', '/'],
  ['原理', '/how-it-works/'],
  ['实测', '/benchmarks/'],
  ['文档', '/docs/'],
  ['安全', '/security/'],
  ['版本记录', '/changelog/'],
  ['Home', '/en/'],
  ['How it works', '/en/how-it-works/'],
  ['Benchmarks', '/en/benchmarks/'],
  ['Docs', '/en/docs/'],
  ['Security', '/en/security/'],
  ['Changelog', '/en/changelog/'],
];

const lines = [
  '# CF Solver',
  '',
  '> CF Solver is a self-hosted Cloudflare clearance and Turnstile token service.',
  '> It uses protocol and browser backends, returns tokens or clearance cookies through a local HTTP API,',
  '> and publishes benchmark limits, security boundaries and known limitations alongside the documentation.',
  '',
  '## Pages',
  '',
  ...pages.map(([title, route]) => `- [${title}](${SITE_URL}${route})`),
  '',
  '## Machine-readable',
  '',
  `- [Sitemap](${SITE_URL}/sitemap.xml)`,
  `- [Robots policy](${SITE_URL}/robots.txt)`,
  '',
  'English and Chinese pages describe the same product. Benchmarks are dated measurements, not guarantees.',
  '',
];

writeFileSync('out/llms.txt', lines.join('\n'));
console.log(`llms.txt written: ${pages.length} pages`);
