"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DICT, NAV_KEYS, PAGES, SITE, type Locale } from "@/content/site";
import { BASE_PATH, withBasePath } from "@/lib/paths";
import ThemeToggle from "@/components/ThemeToggle";

function languageTarget(locale: Locale, pathname: string): string {
  if (locale === "zh") {
    if (pathname === "/") return "/en/";
    return `/en${pathname}`;
  }
  if (pathname === "/en/") return "/";
  return pathname.replace(/^\/en/, "") || "/";
}

function stripBasePath(path: string): string {
  // usePathname() 在带 basePath 的部署上是否保留前缀随 Next 版本而变；
  // 统一归一后再拼语言链接/判 aria-current，避免双重前缀。
  if (BASE_PATH && path.startsWith(BASE_PATH)) {
    return path.slice(BASE_PATH.length) || "/";
  }
  return path;
}

export default function SiteHeader({ locale }: { locale: Locale }) {
  const d = DICT[locale];
  const pathname = stripBasePath(usePathname());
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
            const active = pathname === path;
            return (
              <a
                key={key}
                href={withBasePath(path)}
                aria-current={active ? "page" : undefined}
              >
                {d.nav[key]}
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
            aria-label={`${other === "zh" ? "中" : "EN"} — ${d.nav.language}`}
            title={d.nav.language}
          >
            {other === "zh" ? "中" : "EN"}
          </a>
          <ThemeToggle label={d.nav.theme} />
          <a
            className="icon-button"
            href={SITE.repo}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`GH — ${d.nav.github}`}
            title={d.nav.github}
          >
            GH
          </a>
          <details className="mobile-menu">
            <summary aria-label={d.nav.menu}>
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
                    aria-current={pathname === path ? "page" : undefined}
                  >
                    {d.nav[key]}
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
