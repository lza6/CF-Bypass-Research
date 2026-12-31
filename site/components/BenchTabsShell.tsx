"use client";

import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import BarChart, { type BarItem } from "@/components/BarChart";
import type { BenchTabData } from "@/components/BenchTabs";

type TabsProps = { tabs: BenchTabData[]; title: string };

export default function BenchTabsShell({
  tabs,
  title,
  fallbackTitle,
  fallbackItems,
}: {
  tabs: BenchTabData[];
  title: string;
  fallbackTitle: string;
  fallbackItems: BarItem[];
}) {
  // SSR and no-JS keep the static chart; the interactive tabs chunk loads after
  // hydration so the motion payload stays out of the first-visit bundle.
  const [Tabs, setTabs] = useState<ComponentType<TabsProps> | null>(null);

  useEffect(() => {
    let alive = true;
    import("@/components/BenchTabs")
      .then((mod) => {
        if (alive) setTabs(() => mod.default);
      })
      .catch(() => {
        // Chunk fetch failed (e.g. a stale page against a new deploy): the
        // static chart fallback is the designed degraded state.
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!Tabs) {
    return <BarChart items={fallbackItems} title={fallbackTitle} />;
  }
  return <Tabs tabs={tabs} title={title} />;
}
