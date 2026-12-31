"use client";

import { Component, useEffect, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import BarChart, { type BarItem } from "@/components/BarChart";
import type { BenchTabData } from "@/components/BenchTabs";

type TabsProps = { tabs: BenchTabData[]; title: string };

class TabsBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.warn("[bench-tabs] render failed; keeping static chart", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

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
  const fallback = <BarChart items={fallbackItems} title={fallbackTitle} />;

  useEffect(() => {
    let alive = true;
    import("@/components/BenchTabs")
      .then((mod) => {
        if (alive) setTabs(() => mod.default);
      })
      .catch((error) => {
        // Chunk fetch failed (e.g. a stale page against a new deploy): the
        // static chart fallback is the designed degraded state.
        console.warn("[bench-tabs] chunk load failed; keeping static chart", error);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!Tabs) return fallback;
  return (
    <TabsBoundary fallback={fallback}>
      <Tabs tabs={tabs} title={title} />
    </TabsBoundary>
  );
}
