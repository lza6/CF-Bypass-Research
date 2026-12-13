"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

// The static HTML ships the final value so no-JS readers and SEO see the real
// number; once hydrated, the value rolls from 0 over 600ms when it enters the
// viewport. tabular-nums + fixed decimals keep the box from reflowing.
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function parse(value: string) {
  const match = value.match(/^([\d.]+)\s*(.*)$/);
  if (!match) return null;
  const at = value.indexOf(match[1]);
  return {
    num: Number.parseFloat(match[1]),
    decimals: (match[1].split(".")[1] || "").length,
    span: [at, at + match[1].length] as const,
  };
}

export default function MetricCountUp({
  value,
  label,
  note,
}: {
  value: string;
  label: string;
  note: ReactNode;
}) {
  const parsed = parse(value);
  const ref = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  const [display, setDisplay] = useState(value);

  const format = (num: number) => {
    if (!parsed) return value;
    const [start, end] = parsed.span;
    // Splice into the original string: re-concatenating prefix/suffix would
    // insert a space the source may not have when the unit is glued to the
    // number, causing a visible jitter during the animation.
    return (
      value.slice(0, start) + num.toFixed(parsed.decimals) + value.slice(end)
    );
  };

  // Zero before the first paint only for metrics already on screen, so the
  // static final value never flashes before the roll starts; below-fold ones
  // stay at the final value until their observer fires.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!parsed || !el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) setDisplay(format(0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!parsed || !el) return;
    // Reduced motion: the initial state already renders the final value, so
    // there is nothing to animate and nothing to set.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const start = () => {
      if (played.current) return;
      played.current = true;
      setDisplay(format(0));
      const t0 = performance.now();
      const frame = (now: number) => {
        const t = Math.min(1, (now - t0) / 600);
        if (t >= 1) {
          setDisplay(value);
          return;
        }
        setDisplay(format(parsed.num * easeOut(t)));
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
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
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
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
