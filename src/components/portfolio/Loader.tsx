"use client";

import { useEffect, useState } from "react";

/** Covers the page until the planet has drawn, then fades away. */
export default function Loader({ done }: { done: boolean }) {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 700);
    return () => clearTimeout(t);
  }, [done]);

  if (gone) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background/85 backdrop-blur-sm transition-opacity duration-700 ${done ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div className="relative h-28 w-28">
        <svg viewBox="0 0 100 100" className="h-full w-full animate-spin [animation-duration:1.6s]">
          <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(243,233,210,0.15)" strokeWidth="5" />
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="70 207"
          />
        </svg>
      </div>
      <p className="font-mono text-sm text-accent-soft">
        {done ? "All aboard!" : "Laying the tracks…"}
      </p>
    </div>
  );
}
