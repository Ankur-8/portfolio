"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "@/components/icons";

// The colours of Metro Vancouver's bus stop signs.
const TRANSIT_BLUE = "#0079c1";
const TRANSIT_NAVY = "#0b3a60";

/** The white T that marks transit in Vancouver. */
function TransitT() {
  return (
    <svg viewBox="0 0 28 32" className="h-7 sm:h-8" fill="#fff" aria-hidden="true">
      <path d="M0 0h28v8.5h-9.25V32h-9.5V8.5H0z" />
    </svg>
  );
}

function Row({ label, name, arrow = false }: { label: string; name: string; arrow?: boolean }) {
  return (
    <p className="flex min-w-0 items-baseline gap-2">
      <span className="w-9 shrink-0 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#ffd34e] sm:w-10 sm:text-[10px]">
        {label}
      </span>
      <span
        // Re-mount on change so the new name fades in.
        key={name}
        className="min-w-0 flex-1 animate-[sign-in_0.35s_ease-out] truncate font-display text-[15px] font-bold leading-tight sm:text-lg"
      >
        {name}
      </span>
      {arrow && <ArrowRight size={16} className="shrink-0 -rotate-45 self-center" />}
    </p>
  );
}

/** A Vancouver-style bus stop sign: where the bus is, and the next stop on the route. */
export default function BusStopSign({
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
  const button =
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fbf6ea]/15 transition-colors hover:bg-[#fbf6ea] hover:text-[#0b3a60] sm:h-9 sm:w-9";
  return (
    <div
      style={{ backgroundColor: TRANSIT_NAVY }}
      className="pointer-events-auto flex w-[min(94vw,440px)] items-center gap-1.5 rounded-xl p-1.5 text-[#fbf6ea] shadow-[2px_3px_0_rgba(38,48,74,0.18),0_14px_34px_-18px_rgba(38,48,74,0.6)] sm:gap-2 sm:p-2"
    >
      <button onClick={onPrev} aria-label="Previous stop" className={button}>
        <ChevronLeft />
      </button>
      <div className="flex min-w-0 flex-1 items-stretch overflow-hidden rounded-lg border-2 border-[#fbf6ea]/90">
        <span
          style={{ backgroundColor: TRANSIT_BLUE }}
          className="flex w-12 shrink-0 items-center justify-center sm:w-14"
        >
          <TransitT />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1 px-3 py-1.5" aria-live="polite">
          <Row label="Now" name={now} />
          <Row label="Next" name={next} arrow />
        </div>
      </div>
      <button onClick={onNext} aria-label="Next stop" className={button}>
        <ChevronRight />
      </button>
    </div>
  );
}
