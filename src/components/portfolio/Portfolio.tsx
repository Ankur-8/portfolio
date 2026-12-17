"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { profile } from "@/data/profile";
import { stations } from "@/data/stations";
import Planet from "@/components/planet/Planet";
import type { PlanetScene } from "@/components/planet/scene";
import { ArrowRight, Github, Linkedin, Mail } from "@/components/icons";
import Loader from "./Loader";

type Mode = "intro" | "ride";

export default function Portfolio() {
  const [planet, setPlanet] = useState<PlanetScene | null>(null);
  const [mode, setMode] = useState<Mode>("intro");
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    planet?.setLabels(labelRefs.current);
  }, [planet]);

  const ride = useCallback(() => setMode("ride"), []);

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <div className="absolute inset-0">
        <Planet onReady={setPlanet} onSelect={ride} />
      </div>

      {/* Station name tags, positioned every frame by the scene. */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {stations.map((station, i) => (
          <button
            key={station.id}
            ref={(el) => {
              labelRefs.current[i] = el;
            }}
            tabIndex={-1}
            onClick={ride}
            style={{ visibility: "hidden" }}
            className="glass pointer-events-auto absolute left-0 top-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium text-foreground/90 transition-colors hover:text-accent"
          >
            {station.name}
          </button>
        ))}
      </div>

      <TopBar />

      {mode === "intro" && <Hero onRide={ride} />}

      <Loader done={planet !== null} />
    </div>
  );
}

function TopBar() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between p-3 sm:p-4">
      <a
        href={profile.links.github}
        target="_blank"
        rel="noopener noreferrer"
        className="glass pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors hover:text-accent"
      >
        <Github size={16} /> GitHub
      </a>
      <a
        href={`mailto:${profile.email}`}
        className="glass pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors hover:text-accent"
      >
        <Mail size={16} /> Contact
      </a>
    </div>
  );
}

function Monogram() {
  const initials = profile.name
    .split(" ")
    .map((w) => w[0])
    .join("");
  return (
    <div className="relative flex aspect-[4/5] w-full items-end overflow-hidden rounded-2xl bg-[radial-gradient(120%_90%_at_30%_10%,#f2c14e_0%,#e0679a_45%,#4b2a6b_100%)] p-5">
      <span className="font-display text-[5.5rem] font-bold leading-none tracking-tight text-[#24183a]/85 sm:text-[7rem]">
        {initials}
      </span>
      <span className="absolute right-4 top-4 rounded-full bg-[#24183a]/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-accent-soft">
        Platform 0
      </span>
    </div>
  );
}

function Hero({ onRide }: { onRide: () => void }) {
  return (
    <main className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4">
      <section
        aria-labelledby="hero-name"
        className="glass pointer-events-auto grid w-full max-w-4xl gap-6 rounded-[28px] p-4 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-10 sm:p-5"
      >
        <div className="hidden sm:block">
          <Monogram />
        </div>
        <div className="flex flex-col justify-center px-2 pb-2 sm:px-0 sm:pb-0 sm:pr-6">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent">
            {profile.role}
          </p>
          <h1
            id="hero-name"
            className="mt-3 font-display text-5xl font-bold leading-[0.95] tracking-tight text-accent-soft sm:text-7xl"
          >
            {profile.name.split(" ").map((part) => (
              <span key={part} className="block">
                {part}
              </span>
            ))}
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted sm:text-lg">
            {profile.tagline}
          </p>
          <nav aria-label="Links" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <HeroLink href={profile.links.linkedin} icon={<Linkedin size={15} />}>
              LinkedIn
            </HeroLink>
            <HeroLink href={profile.links.github} icon={<Github size={15} />}>
              GitHub
            </HeroLink>
            <HeroLink href={`mailto:${profile.email}`} icon={<Mail size={15} />}>
              Email
            </HeroLink>
          </nav>
          <div className="mt-7 flex flex-col gap-3 sm:max-w-sm">
            <button
              onClick={onRide}
              className="group flex items-center justify-center gap-2 rounded-full bg-accent-soft px-6 py-3.5 font-semibold text-accent-contrast shadow-[0_0_0_3px_rgba(242,193,78,0.55)] transition hover:shadow-[0_0_0_5px_rgba(242,193,78,0.7)]"
            >
              Ride the train
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

function HeroLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="flex items-center gap-1.5 text-foreground/80 underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
    >
      {icon}
      {children}
    </a>
  );
}
