"use client";

import { Component, useEffect, useState } from "react";
import type { ComponentType, ReactNode } from "react";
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
  fallback,
}: {
  tabs: BenchTabData[];
  title: string;
  fallback: ReactNode;
}) {
  // SSR/no-JS render the fallback the server page passes in (a slot, so the
  // chart component stays a server component and ships no client JS). Only the
  // tabs chunk loads after hydration.
  const [Tabs, setTabs] = useState<ComponentType<TabsProps> | null>(null);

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

  if (!Tabs) return <>{fallback}</>;
  return (
    <TabsBoundary fallback={fallback}>
      <Tabs tabs={tabs} title={title} />
    </TabsBoundary>
  );
}
