import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../../globals.css";
import ThemeScript from "@/components/ThemeScript";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { DICT, SITE } from "@/content/site";
import { metadataBase } from "@/lib/metadata";
import { withBasePath } from "@/lib/paths";
import { fontDisplay, fontMono } from "@/lib/fonts";

export const metadata: Metadata = {
  metadataBase,
  title: SITE.name,
  description: DICT.en.meta.home.description,
  icons: { icon: withBasePath("/favicon.svg") },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#06080d" },
    { media: "(prefers-color-scheme: light)", color: "#f4f7fb" },
  ],
  colorScheme: "dark light",
  viewportFit: "cover",
};

export default function EnLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontDisplay.variable} ${fontMono.variable}`}
    >
      <head>
        <meta charSet="utf-8" />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <ThemeScript />
        <SiteHeader locale="en" />
        <main id="main">{children}</main>
        <SiteFooter locale="en" />
      </body>
    </html>
  );
}
