"use client";

import type { Station, StationSection } from "@/data/stations";
import {
  Briefcase,
  Home,
  Mail,
  Rain,
  Restart,
  School,
  Telescope,
  User,
  Wrench,
} from "@/components/icons";

const icons: Record<StationSection["type"], typeof Home> = {
  home: Home,
  about: User,
  education: School,
  experience: Briefcase,
  project: Wrench,
  skills: Telescope,
  contact: Mail,
};

/** One button per stop along the bottom of the screen. */
export default function Dock({
  stations,
  current,
  visited,
  raining,
  onGo,
  onRain,
}: {
  stations: Station[];
  current: number;
  visited: Set<number>;
  raining: boolean;
  onGo: (index: number) => void;
  onRain: () => void;
}) {
  return (
    <nav
      aria-label="Stops"
      className="paper pointer-events-auto max-w-full overflow-x-auto rounded-full p-1.5 [scrollbar-width:none]"
    >
      <ol className="flex items-center gap-1">
        {stations.map((station, i) => {
          const Icon = icons[station.section.type];
          const active = i === current;
          return (
            <li key={station.id}>
              <button
                onClick={() => onGo(i)}
                aria-label={station.name}
                aria-current={active ? "step" : undefined}
                title={station.name}
                className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10 ${
                  active
                    ? "bg-primary text-on-primary"
                    : "text-foreground/80 hover:bg-foreground/10 hover:text-accent"
                }`}
              >
                <Icon size={17} />
                {visited.has(i) && !active && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" />
                )}
              </button>
            </li>
          );
        })}
        <li aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
        <li>
          <button
            onClick={() => onGo(0)}
            aria-label="Ride back home"
            title="Ride back home"
            className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-foreground/10 hover:text-accent sm:h-10 sm:w-10"
          >
            <Restart size={16} />
          </button>
        </li>
        <li>
          <button
            onClick={onRain}
            aria-pressed={raining}
            aria-label="Rain"
            title={raining ? "Stop the rain" : "Make it rain"}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10 ${
              raining
                ? "bg-foreground/15 text-primary"
                : "text-foreground/70 hover:bg-foreground/10 hover:text-accent"
            }`}
          >
            <Rain size={17} />
          </button>
        </li>
      </ol>
    </nav>
  );
}
