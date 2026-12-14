import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../../globals.css";
import SiteShell from "@/components/SiteShell";
import { rootMetadata, rootViewport } from "@/lib/metadata";
import { fontClassName } from "@/lib/fonts";

export const metadata: Metadata = rootMetadata("en");

export const viewport: Viewport = rootViewport;

export default function EnLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={fontClassName}>
      <head>
        <meta charSet="utf-8" />
      </head>
      <body>
        <SiteShell locale="en" skipLabel="Skip to main content">
          {children}
        </SiteShell>
      </body>
    </html>
  );
}
