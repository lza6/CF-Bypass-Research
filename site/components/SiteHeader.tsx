"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_KEYS, PAGES, SITE, type Dict, type Locale } from "@/content/site";
import { stripBasePath, withBasePath } from "@/lib/paths";
import ThemeToggle from "@/components/ThemeToggle";

const norm = (p: string) => p.replace(/\/+$/, "") || "/";

function languageTarget(locale: Locale, pathname: string): string {
  // Unknown routes (404/_not-found) have no counterpart page; fall back to the
  // other locale's home instead of minting /en/_not-found/.
  const clean = norm(pathname);
  const pages = Object.values(PAGES);
  if (locale === "zh") {
    const match = pages.find((page) => norm(page.zh) === clean);
    return match ? match.en : "/en/";
  }
  const match = pages.find((page) => norm(page.en) === clean);
  return match ? match.zh : "/";
}

export default function SiteHeader({
  locale,
  nav,
}: {
  locale: Locale;
  nav: Dict["nav"];
}) {
  const pathname = stripBasePath(usePathname() ?? "/");
  const current = norm(pathname);
  const other: Locale = locale === "zh" ? "en" : "zh";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`site-header${scrolled ? " site-header--scrolled" : ""}`}
    >
      <div className="container site-header__inner">
        <a
          className="brand"
          href={withBasePath(PAGES.home[locale])}
          aria-label={SITE.name}
        >
          <svg
            className="brand__mark"
            viewBox="0 0 26 26"
            aria-hidden="true"
            focusable="false"
          >
            <circle
              cx="13"
              cy="13"
              r="10"
              fill="none"
              stroke="var(--line)"
              strokeWidth="1.5"
            />
            <path
              d="M13 3a10 10 0 0 1 10 10"
              fill="none"
              stroke="var(--secondary)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="13" cy="13" r="3.5" fill="var(--primary)" />
          </svg>
          <span className="brand__text">{SITE.name}</span>
        </a>

        <nav
          className="site-nav"
          aria-label={locale === "zh" ? "主导航" : "Main navigation"}
        >
          {NAV_KEYS.map((key) => {
            const path = PAGES[key][locale];
            const active = norm(path) === current;
            return (
              <a
                key={key}
                href={withBasePath(path)}
                aria-current={active ? "page" : undefined}
              >
                {nav[key]}
              </a>
            );
          })}
        </nav>

        <div className="header-actions">
          <a
            className="icon-button"
            href={withBasePath(languageTarget(locale, pathname))}
            hrefLang={other === "zh" ? "zh-CN" : "en"}
            lang={other === "zh" ? "zh-CN" : "en"}
            aria-label={`${other === "zh" ? "中" : "EN"} — ${nav.language}`}
            title={nav.language}
          >
            {other === "zh" ? "中" : "EN"}
          </a>
          <ThemeToggle label={nav.theme} />
          <a
            className="icon-button"
            href={SITE.repo}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`GH — ${nav.github}`}
            title={nav.github}
          >
            GH
          </a>
          <details className="mobile-menu">
            <summary aria-label={nav.menu}>
              <span aria-hidden="true">☰</span>
            </summary>
            <nav
              aria-label={locale === "zh" ? "移动导航" : "Mobile navigation"}
            >
              {NAV_KEYS.map((key) => {
                const path = PAGES[key][locale];
                return (
                  <a
                    key={key}
                    href={withBasePath(path)}
                    aria-current={norm(path) === current ? "page" : undefined}
                  >
                    {nav[key]}
                  </a>
                );
              })}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
