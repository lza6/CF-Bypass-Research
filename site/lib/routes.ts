import { PAGES, type Locale, type PageKey } from '@/content/site';

export type Route = { locale: Locale; key: PageKey; path: string };

export function allRoutes(): Route[] {
  return (['zh', 'en'] as Locale[]).flatMap((locale) =>
    (Object.keys(PAGES) as PageKey[]).map((key) => ({ locale, key, path: PAGES[key][locale] }))
  );
}
