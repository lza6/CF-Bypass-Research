import { DICT, PAGES, type Locale, type NavKey, type PageKey } from "@/content/site";
import { withBasePath } from "@/lib/paths";
import { Section } from "@/components/ui";

const RELATED: Partial<Record<PageKey, NavKey[]>> = {
  how: ["benchmarks", "docs", "security"],
  benchmarks: ["how", "docs", "changelog"],
  docs: ["how", "benchmarks", "security"],
  security: ["docs", "how", "changelog"],
  changelog: ["benchmarks", "docs", "home"],
};

export default function Related({
  locale,
  page,
}: {
  locale: Locale;
  page: PageKey;
}) {
  const keys = RELATED[page];
  if (!keys) return null;
  const d = DICT[locale];
  return (
    <Section tight>
      <h2 className="related__title">
        {locale === "zh" ? "相关页面" : "Related pages"}
      </h2>
      <ul className="related__list">
        {keys.map((key) => (
          <li key={key}>
            <a href={withBasePath(PAGES[key][locale])}>{d.nav[key]}</a>
          </li>
        ))}
      </ul>
    </Section>
  );
}
