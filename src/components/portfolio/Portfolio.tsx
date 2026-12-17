"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { profile } from "@/data/profile";
import { stations } from "@/data/stations";
import Planet from "@/components/planet/Planet";
import type { PlanetScene } from "@/components/planet/scene";
import { ArrowRight, Github, Linkedin, Mail } from "@/components/icons";
import DepartureBoard from "./DepartureBoard";
import Express from "./Express";
import Dock from "./Dock";
import Loader from "./Loader";
import StationPanel from "./StationPanel";

type Mode = "intro" | "ride";

const wrap = (i: number) => (i + stations.length) % stations.length;

function stationFromHash(): number | null {
  const id = window.location.hash.replace(/^#\/?/, "");
  if (!id) return null;
  const index = stations.findIndex((s) => s.id === id);
  return index >= 0 ? index : null;
}

export default function Portfolio() {
  const [planet, setPlanet] = useState<PlanetScene | null>(null);
  const [mode, setMode] = useState<Mode>("intro");
  /** The stop the train is at or heading for. */
  const [target, setTarget] = useState(0);
  /** The stop the train is standing at, or null while it moves. */
  const [arrived, setArrived] = useState<number | null>(null);
  const [express, setExpress] = useState(false);
  /** True when the browser can't draw the planet. */
  const [failed, setFailed] = useState(false);
  const [visited, setVisited] = useState<Set<number>>(() => new Set());
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const go = useCallback(
    (index: number) => {
      if (!planet) return;
      setTarget(index);
      setArrived((a) => (a === index ? a : null));
      planet.goTo(index);
      if (window.location.hash !== `#/${stations[index].id}`) {
        history.pushState(null, "", `#/${stations[index].id}`);
      }
    },
    [planet],
  );

  const ride = useCallback(
    (index = 0) => {
      if (!planet) return;
      setMode("ride");
      planet.setMode("ride");
      go(index);
    },
    [planet, go],
  );

  const close = useCallback(() => {
    setMode("intro");
    setArrived(null);
    planet?.setMode("orbit");
    history.replaceState(null, "", window.location.pathname);
  }, [planet]);

  const select = useCallback(
    (index: number) => (mode === "ride" ? go(index) : ride(index)),
    [mode, go, ride],
  );

  const arrive = useCallback((index: number) => {
    setArrived(index);
    setVisited((v) => (v.has(index) ? v : new Set(v).add(index)));
  }, []);

  useEffect(() => {
    if (!planet) return;
    // A shared link to a stop starts the ride there.
    const start = stationFromHash();
    if (start !== null) {
      planet.setMode("ride");
      planet.goTo(start);
      // Defer state updates out of the effect body.
      queueMicrotask(() => {
        setMode("ride");
        setTarget(start);
      });
    }
  }, [planet]);

  // Back and forward buttons move between stops too.
  useEffect(() => {
    if (!planet) return;
    const onHash = () => {
      const index = stationFromHash();
      if (index === null) {
        setMode("intro");
        setArrived(null);
        planet.setMode("orbit");
        return;
      }
      setMode("ride");
      setTarget(index);
      setArrived((a) => (a === index ? a : null));
      planet.setMode("ride");
      planet.goTo(index);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [planet]);

  // Frame the scene around the panel: beside it on wide screens, above it on narrow ones.
  useEffect(() => {
    if (!planet) return;
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => planet.setPanelSide(query.matches ? "right" : "bottom");
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [planet]);

  useEffect(() => {
    if (mode !== "ride" || express) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.key === "ArrowRight") go(wrap(target + 1));
      else if (e.key === "ArrowLeft") go(wrap(target - 1));
      else if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, express, target, go, close]);

  const atStop = arrived !== null ? stations[arrived] : null;

  return (
    <div className="relative h-dvh w-full overflow-clip">
      <div className="absolute inset-0">
        <Planet
          onReady={setPlanet}
          onSelect={select}
          onArrive={arrive}
          onError={() => setFailed(true)}
          labelsRef={labelRefs}
        />
      </div>

      {/* Station name tags, positioned every frame by the scene. */}
      <div className="pointer-events-none absolute inset-0 overflow-clip" aria-hidden="true">
        {stations.map((station, i) => (
          <button
            key={station.id}
            ref={(el) => {
              labelRefs.current[i] = el;
            }}
            tabIndex={-1}
            onClick={() => select(i)}
            style={{ visibility: "hidden" }}
            className={`glass pointer-events-auto absolute left-0 top-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors hover:text-accent ${
              mode === "ride" && i === target ? "text-accent" : "text-foreground/90"
            }`}
          >
            {station.name}
          </button>
        ))}
      </div>

      <TopBar hideOnMobile={mode === "ride"} />

      {mode === "intro" && (
        <Hero onRide={() => ride(0)} onExpress={() => setExpress(true)} />
      )}

      {mode === "ride" && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-3 sm:top-4">
            <DepartureBoard
              now={atStop ? atStop.board : "EN ROUTE"}
              next={stations[atStop ? wrap(arrived! + 1) : target].board}
              onPrev={() => go(wrap(target - 1))}
              onNext={() => go(wrap(target + 1))}
            />
          </div>

          {atStop && (
            <div
              key={atStop.id}
              className="pointer-events-none absolute inset-x-3 bottom-[76px] z-20 flex max-h-[52dvh] animate-[panel-in_0.45s_ease-out] md:inset-x-auto md:bottom-24 md:right-4 md:top-28 md:max-h-none md:w-[400px]"
            >
              <StationPanel
                station={atStop}
                platform={arrived!}
                next={arrived! + 1 < stations.length ? stations[arrived! + 1] : null}
                onContinue={() => go(wrap(arrived! + 1))}
                onClose={close}
                onExpress={() => setExpress(true)}
              />
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3 sm:bottom-4">
            <Dock stations={stations} current={target} visited={visited} onGo={go} />
          </div>
        </>
      )}

      {(express || failed) && (
        <Express
          onClose={failed ? undefined : () => setExpress(false)}
          onRide={
            failed || mode === "ride"
              ? undefined
              : () => {
                  setExpress(false);
                  ride(0);
                }
          }
        />
      )}

      <Loader done={planet !== null || failed} />
    </div>
  );
}

function TopBar({ hideOnMobile }: { hideOnMobile: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-0 z-20 items-center justify-between p-3 sm:p-4 ${
        hideOnMobile ? "hidden lg:flex" : "flex"
      }`}
    >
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

function Hero({ onRide, onExpress }: { onRide: () => void; onExpress: () => void }) {
  return (
    <main className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center p-3 pb-4 sm:items-center sm:p-4">
      <section
        aria-labelledby="hero-name"
        className="glass pointer-events-auto grid w-full max-w-4xl animate-[panel-in_0.6s_ease-out] gap-6 rounded-[28px] p-4 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-10 sm:p-5"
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
            <button
              onClick={onExpress}
              className="rounded-full border border-line px-6 py-3 text-sm font-medium text-foreground/90 transition-colors hover:border-accent hover:text-accent"
            >
              Express: 30-second version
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
