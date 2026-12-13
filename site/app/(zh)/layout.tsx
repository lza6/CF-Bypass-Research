import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../globals.css";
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
  description: DICT.zh.meta.home.description,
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

export default function ZhLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${fontDisplay.variable} ${fontMono.variable}`}
    >
      <head>
        <meta charSet="utf-8" />
      </head>
      <body>
        <a className="skip-link" href="#main">
          跳到主要内容
        </a>
        <ThemeScript />
        <SiteHeader locale="zh" />
        <main id="main">{children}</main>
        <SiteFooter locale="zh" />
      </body>
    </html>
  );
}
