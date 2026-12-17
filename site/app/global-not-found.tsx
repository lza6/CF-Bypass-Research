import type { Viewport } from "next";
import "./globals.css";
import { rootViewport } from "@/lib/metadata";
import { withBasePath } from "@/lib/paths";
import SiteShell from "@/components/SiteShell";
import { fontClassName } from "@/lib/fonts";

export const viewport: Viewport = rootViewport;

export default function GlobalNotFound() {
  return (
    <html lang="zh-CN" suppressHydrationWarning className={fontClassName}>
      <head>
        <meta charSet="utf-8" />
        <title>404 — CF Solver</title>
        <meta name="robots" content="noindex" />
      </head>
      <body>
        <SiteShell locale="zh" skipLabel="跳到主要内容">
          <div className="container section">
            <p className="hero__eyebrow">404</p>
            <h1 style={{ margin: 0, fontSize: 40, letterSpacing: "-0.02em" }}>
              页面不存在
            </h1>
            <p style={{ color: "var(--muted)", marginTop: 12 }}>
              This page does not exist.
            </p>
            <div className="hero__actions">
              <a className="btn btn--primary" href={withBasePath("/")}>
                回首页 / Home
              </a>
              <a className="btn" href={withBasePath("/en/")}>
                English
              </a>
            </div>
          </div>
        </SiteShell>
      </body>
    </html>
  );
}
