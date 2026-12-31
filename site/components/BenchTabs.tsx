"use client";

import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m,
  useReducedMotion,
} from "motion/react";

export type BenchTabItem = { label: string; display: string; value: number };
export type BenchTabData = { id: string; label: string; items: BenchTabItem[] };

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
    const last = tabs.length - 1;
    let next: number;
    switch (event.key) {
      case "ArrowRight":
        next = active === last ? 0 : active + 1;
        break;
      case "ArrowLeft":
        next = active === 0 ? last : active - 1;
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
  const max = Math.max(1, ...current.items.map((item) => item.value));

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
          <m.div
            key={current.id}
            className="bench-tabs__panel"
            role="tabpanel"
            tabIndex={0}
            id={`${base}-panel-${currentIndex}`}
            aria-labelledby={`${base}-tab-${currentIndex}`}
            exit={{ opacity: 0, y: -6 }}
            transition={
              reduce ? { duration: 0 } : { duration: 0.16, ease: EASE }
            }
          >
            <ul className="bench-tabs__bars">
              {current.items.map((item) => (
                <li className="bench-tabs__row" key={item.label}>
                  <span className="bench-tabs__label">{item.label}</span>
                  <span className="bench-tabs__track" aria-hidden="true">
                    <m.span
                      className="bench-tabs__fill"
                      initial={reduce ? false : { scaleX: 0 }}
                      animate={{ scaleX: item.value / max }}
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
          </m.div>
        </AnimatePresence>
      </div>
    </LazyMotion>
  );
}
