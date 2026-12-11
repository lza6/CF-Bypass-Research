"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

// The static HTML ships the final value so no-JS readers and SEO see the real
// number; once hydrated, the value rolls from 0 over 600ms when it enters the
// viewport. tabular-nums + fixed decimals keep the box from reflowing.
const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function parse(value: string) {
  const match = value.match(/^([\d.]+)\s*(.*)$/);
  if (!match) return null;
  return {
    num: Number.parseFloat(match[1]),
    decimals: (match[1].split(".")[1] || "").length,
    suffix: match[2],
  };
}

export default function MetricCountUp({
  value,
  label,
  note,
}: {
  value: string;
  label: string;
  note: string;
}) {
  const parsed = parse(value);
  const ref = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  const [display, setDisplay] = useState(value);

  const format = (num: number) => {
    if (!parsed) return value;
    const text = num.toFixed(parsed.decimals);
    return parsed.suffix ? `${text} ${parsed.suffix}` : text;
  };

  useIsoLayoutEffect(() => {
    if (!parsed) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setDisplay(format(0));
  }, [parsed?.num]);

  useEffect(() => {
    const el = ref.current;
    if (!parsed || !el) return;
    // Reduced motion: the initial state already renders the final value, so
    // there is nothing to animate and nothing to set.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = () => {
      if (played.current) return;
      played.current = true;
      const t0 = performance.now();
      const frame = (now: number) => {
        const t = Math.min(1, (now - t0) / 600);
        if (t >= 1) {
          setDisplay(value);
          return;
        }
        setDisplay(format(parsed.num * easeOut(t)));
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        start();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsed?.num, value]);

  return (
    <div className="metric" ref={ref}>
      <div className="metric__value" aria-hidden={parsed ? "true" : undefined}>
        {display}
      </div>
      {parsed ? <span className="sr-only">{value}</span> : null}
      <div className="metric__label">{label}</div>
      <div className="metric__note">{note}</div>
    </div>
  );
}
