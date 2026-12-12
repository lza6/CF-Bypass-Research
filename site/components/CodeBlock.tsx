"use client";

import { useState } from "react";

type CopyState = "idle" | "copied" | "failed";

export default function CodeBlock({
  code,
  label,
  copyLabel = "复制",
  copiedLabel = "已复制",
  failedLabel = "复制失败",
}: {
  code: string;
  label?: string;
  copyLabel?: string;
  copiedLabel?: string;
  failedLabel?: string;
}) {
  const [state, setState] = useState<CopyState>("idle");

  function legacyCopy(): boolean {
    const previous = document.activeElement as HTMLElement | null;
    const textarea = document.createElement("textarea");
    textarea.value = code;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    // select() 会把焦点抢到 textarea；还回去，键盘用户不会丢失 Tab 位置。
    previous?.focus?.();
    return ok;
  }

  async function copy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      // Non-secure origin or denied permission: fall back before reporting failure.
      try {
        ok = legacyCopy();
      } catch {
        ok = false;
      }
    }
    setState(ok ? "copied" : "failed");
    window.setTimeout(() => setState("idle"), 1600);
  }

  return (
    <div className="code">
      <div className="code__bar">
        {label && <span>{label}</span>}
        <button type="button" onClick={copy} aria-live="polite">
          {state === "copied"
            ? copiedLabel
            : state === "failed"
              ? failedLabel
              : copyLabel}
        </button>
      </div>
      <pre tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
