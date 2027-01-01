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
    let attempts = 0;
    let timer: number | undefined;
    const load = () => {
      if (!alive) return;
      import("@/components/BenchTabs")
        .then((mod) => {
          if (alive) setTabs(() => mod.default);
        })
        .catch((error) => {
          attempts += 1;
          if (!alive) return;
          if (attempts < 2) {
            // One bounded retry: a single 503 mid-deploy should not pin the
            // page to the static fallback for the whole navigation.
            timer = window.setTimeout(load, 800);
            return;
          }
          // Still failing: the static chart is the designed degraded state.
          console.warn("[bench-tabs] chunk load failed after retry; keeping static chart", error);
        });
    };
    load();
    return () => {
      alive = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  if (!Tabs) return <>{fallback}</>;
  return (
    <TabsBoundary fallback={fallback}>
      <Tabs tabs={tabs} title={title} />
    </TabsBoundary>
  );
}
