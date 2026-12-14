import localFont from "next/font/local";

// Latin-only subsets, self-hosted: CJK falls through to the system stack by
// design (a CJK webfont is MB-scale on a static export site).
export const fontDisplay = localFont({
  src: "../fonts/bricolage-grotesque-latin-wght-normal.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-display",
  display: "swap",
  preload: true,
});

export const fontMono = localFont({
  src: [
    {
      path: "../fonts/ibm-plex-mono-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/ibm-plex-mono-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-plex-mono",
  display: "swap",
  preload: false,
});

export const fontClassName = `${fontDisplay.variable} ${fontMono.variable}`;
