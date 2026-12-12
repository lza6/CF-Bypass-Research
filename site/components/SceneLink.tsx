"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import SceneShell, { WALL_NODES } from "./SceneShell";
import type { Locale } from "@/content/site";

type SceneLinkState = { selected: string; setSelected: (key: string) => void };

const SceneLinkContext = createContext<SceneLinkState | null>(null);

export function SceneLinkProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState("jsd");
  return (
    <SceneLinkContext.Provider value={{ selected, setSelected }}>
      {children}
    </SceneLinkContext.Provider>
  );
}

export function LinkedScene({ locale }: { locale: Locale }) {
  const ctx = useContext(SceneLinkContext);
  if (!ctx) return <SceneShell variant="wall" locale={locale} />;
  return (
    <SceneShell
      variant="wall"
      locale={locale}
      selected={ctx.selected}
      onSelect={ctx.setSelected}
    />
  );
}

// 从 WALL_NODES 派生：benchmark id 与场景节点的映射只有一份，改名不会静默断高亮。
const NODE_FOR_BENCHMARK: Record<string, string> = Object.fromEntries(
  WALL_NODES.filter((node) => node.benchmarkId).map((node) => [
    node.benchmarkId as string,
    node.key,
  ]),
);

export type SceneRow = {
  id: string;
  label: string;
  value: string;
  conditions: string;
};

export function LinkedRows({ rows }: { rows: SceneRow[] }) {
  const ctx = useContext(SceneLinkContext);
  return (
    <>
      {rows.map((row) => {
        const active = ctx
          ? NODE_FOR_BENCHMARK[row.id] === ctx.selected
          : false;
        return (
          <tr
            key={row.id}
            className={active ? "is-linked" : undefined}
            aria-current={active ? "true" : undefined}
          >
            <td>{row.label}</td>
            <td className="num">{row.value}</td>
            <td>{row.conditions}</td>
          </tr>
        );
      })}
    </>
  );
}
