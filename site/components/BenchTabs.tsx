"use client";

import { useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m,
  useIsPresent,
  useReducedMotion,
} from "motion/react";

// weight is the 0..1 bar length computed by the caller; for lower-is-better
// metrics it is the ratio of the fastest value to this one, so a longer bar
// always reads as the better result.
export type BenchTabItem = { label: string; display: string; weight: number };
export type BenchTabData = {
  id: string;
  label: string;
  note?: string;
  items: BenchTabItem[];
};

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function Panel({
  id,
  labelledBy,
  reduce,
  children,
}: {
  id: string;
  labelledBy: string;
  reduce: boolean | null;
  children: ReactNode;
}) {
  // The exiting (stale) panel stays in the DOM during the 160ms exit; hide it
  // from assistive tech and the tab order so two tabpanels never compete.
  const isPresent = useIsPresent();
  return (
    <m.div
      className="bench-tabs__panel"
      role="tabpanel"
      id={id}
      aria-labelledby={labelledBy}
      tabIndex={isPresent ? 0 : -1}
      aria-hidden={isPresent ? undefined : true}
      style={
        isPresent
          ? undefined
          : { position: "absolute", inset: 0, pointerEvents: "none" }
      }
      exit={{ opacity: 0, y: -6 }}
      transition={reduce ? { duration: 0 } : { duration: 0.16, ease: EASE }}
    >
      {children}
    </m.div>
  );
}

export default function BenchTabs({
  tabs,
  title,
}: {
  tabs: BenchTabData[];
  title: string;
}) {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const base = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const select = (index: number) => {
    setActive(index);
    tabRefs.current[index]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Leave browser/system chords (Alt+Arrow = history, Ctrl/Cmd combos) alone.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const last = tabs.length - 1;
    const cur = Math.min(active, last);
    let next: number;
    switch (event.key) {
      case "ArrowRight":
        next = cur === last ? 0 : cur + 1;
        break;
      case "ArrowLeft":
        next = cur === 0 ? last : cur - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    select(next);
  };

  const currentIndex = Math.min(active, tabs.length - 1);
  const current = tabs[currentIndex];
  if (!current) return null;

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="bench-tabs">
        <div
          className="bench-tabs__list"
          role="tablist"
          aria-label={title}
          onKeyDown={onKeyDown}
        >
          {tabs.map((tab, index) => (
            <m.button
              key={tab.id}
              type="button"
              role="tab"
              id={`${base}-tab-${index}`}
              aria-selected={index === currentIndex}
              aria-controls={
                index === currentIndex ? `${base}-panel-${index}` : undefined
              }
              tabIndex={index === currentIndex ? 0 : -1}
              className="bench-tabs__tab"
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              onClick={() => select(index)}
              whileTap={reduce ? undefined : { scale: 0.97 }}
            >
              {tab.label}
            </m.button>
          ))}
        </div>
        <AnimatePresence>
          <Panel
            key={current.id}
            id={`${base}-panel-${currentIndex}`}
            labelledBy={`${base}-tab-${currentIndex}`}
            reduce={reduce}
          >
            {current.note && (
              <p className="bench-tabs__note">{current.note}</p>
            )}
            <ul className="bench-tabs__bars">
              {current.items.map((item) => (
                <li className="bench-tabs__row" key={item.label}>
                  <span className="bench-tabs__label">{item.label}</span>
                  <span className="bench-tabs__track" aria-hidden="true">
                    <m.span
                      className="bench-tabs__fill"
                      initial={reduce ? false : { scaleX: 0 }}
                      animate={{ scaleX: Math.min(1, Math.max(0, item.weight)) }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { duration: 0.45, ease: EASE }
                      }
                    />
                  </span>
                  <span className="bench-tabs__value">{item.display}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </AnimatePresence>
      </div>
    </LazyMotion>
  );
}
