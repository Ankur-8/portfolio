"use client";

import { useEffect, useState } from "react";
import { BOARD_WIDTH } from "@/data/stations";
import { ChevronLeft, ChevronRight } from "@/components/icons";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** A row of split-flap cells that riffle through letters when the text changes. */
function FlapRow({ text }: { text: string }) {
  const target = text.toUpperCase().padEnd(BOARD_WIDTH, " ").slice(0, BOARD_WIDTH);
  const [shown, setShown] = useState(target);

  useEffect(() => {
    // With reduced motion, start past the end so the first tick just settles.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tick = reduced ? 1000 : 0;
    const id = setInterval(() => {
      tick++;
      setShown(
        Array.from(target, (ch, i) =>
          // Each cell settles a little after the one to its left.
          tick > 4 + i * 1.2 ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        ).join(""),
      );
      if (tick > 6 + BOARD_WIDTH * 1.2) clearInterval(id);
    }, 45);
    return () => clearInterval(id);
  }, [target]);

  return (
    <span className="flex gap-[2px] sm:gap-[3px]" aria-hidden="true">
      {Array.from(shown, (ch, i) => (
        <span
          key={i}
          className="relative flex h-5 w-[12px] items-center justify-center overflow-hidden rounded-[2px] bg-primary font-mono text-[11px] font-semibold text-on-primary shadow-[inset_0_-1px_0_rgba(255,255,255,0.06)] after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-black/60 sm:h-7 sm:w-[18px] sm:rounded-[3px] sm:text-[15px]"
        >
          {ch}
        </span>
      ))}
    </span>
  );
}

export default function DepartureBoard({
  now,
  next,
  onPrev,
  onNext,
}: {
  now: string;
  next: string;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="paper pointer-events-auto flex max-w-full items-center gap-1.5 rounded-2xl px-1.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2">
      <button
        onClick={onPrev}
        aria-label="Previous stop"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground/5 sm:h-9 sm:w-9 transition-colors hover:bg-foreground/10 hover:text-accent"
      >
        <ChevronLeft />
      </button>
      <div className="flex flex-col gap-1.5" aria-live="polite">
        <p className="flex items-center gap-2">
          <span className="w-7 font-mono text-[8px] sm:w-8 sm:text-[9px] uppercase tracking-[0.2em] text-muted">
            Now
          </span>
          <FlapRow text={now} />
          <span className="sr-only">Now: {now}</span>
        </p>
        <p className="flex items-center gap-2">
          <span className="w-7 font-mono text-[8px] sm:w-8 sm:text-[9px] uppercase tracking-[0.2em] text-muted">
            Next
          </span>
          <FlapRow text={next} />
          <span className="sr-only">Next: {next}</span>
        </p>
      </div>
      <button
        onClick={onNext}
        aria-label="Next stop"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground/5 sm:h-9 sm:w-9 transition-colors hover:bg-foreground/10 hover:text-accent"
      >
        <ChevronRight />
      </button>
    </div>
  );
}
