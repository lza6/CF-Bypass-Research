import type { CSSProperties, ReactNode } from "react";

// Progressive enhancement: the server HTML is fully visible; browsers that
// support scroll-driven animation reveal the block on entry. No client JS, so a
// disabled/blocked script can no longer hide the capability cards.
export default function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div
      className={className ? `reveal ${className}` : "reveal"}
      style={{ "--reveal-delay": `${delay}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}
