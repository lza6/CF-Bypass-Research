import type { ReactNode } from "react";
import ThemeScript from "@/components/ThemeScript";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { DICT, type Locale } from "@/content/site";

// Shared chrome for the two root layouts. Each locale keeps its own root layout
// (required for static-exported / and /en), but skip link, theme bootstrap,
// header, main landmark and footer live here so a chrome change lands once.
export default function SiteShell({
  locale,
  skipLabel,
  children,
}: {
  locale: Locale;
  skipLabel: string;
  children: ReactNode;
}) {
  return (
    <>
      <a className="skip-link" href="#main">
        {skipLabel}
      </a>
      <ThemeScript />
      <SiteHeader locale={locale} nav={DICT[locale].nav} />
      <main id="main">{children}</main>
      <SiteFooter locale={locale} />
    </>
  );
}
