import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../globals.css";
import SiteShell from "@/components/SiteShell";
import { rootMetadata, rootViewport } from "@/lib/metadata";
import { fontClassName } from "@/lib/fonts";

export const metadata: Metadata = rootMetadata("zh");

export const viewport: Viewport = rootViewport;

export default function ZhLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning className={fontClassName}>
      <head>
        <meta charSet="utf-8" />
      </head>
      <body>
        <SiteShell locale="zh" skipLabel="跳到主要内容">
          {children}
        </SiteShell>
      </body>
    </html>
  );
}
