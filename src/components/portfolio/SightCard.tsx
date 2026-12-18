"use client";

import { sightCount, sights, type SightId } from "@/data/sights";

/** A small card naming the Vancouver sight that was just tapped. */
export default function SightCard({ id, spotted }: { id: SightId; spotted: number }) {
  const sight = sights[id];
  return (
    <div className="paper w-full max-w-sm animate-[panel-in_0.35s_ease-out] rounded-xl px-4 py-3">
      <p className="flex items-baseline justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
        <span className="text-xs font-bold text-accent">{sight.says}</span>
        {spotted < sightCount ? `Spotted ${spotted} of ${sightCount}` : "Spotted them all"}
      </p>
      <p className="mt-1 font-display text-lg font-bold leading-tight text-primary">{sight.name}</p>
      <p className="mt-1 text-sm leading-snug text-muted">{sight.note}</p>
    </div>
  );
}
