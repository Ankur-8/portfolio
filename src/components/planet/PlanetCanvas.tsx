"use client";

import { useEffect, useRef } from "react";
import { PlanetScene } from "./scene";

type Props = {
  className?: string;
  /** Receives the scene once it has drawn its first frame. */
  onReady?: (planet: PlanetScene | null) => void;
  onSelect?: (index: number) => void;
};

export default function PlanetCanvas({ className = "", onReady, onSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Keep the latest callbacks without rebuilding the scene when they change.
  const onReadyRef = useRef(onReady);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onReadyRef.current = onReady;
    onSelectRef.current = onSelect;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const planet = new PlanetScene(canvas, { reducedMotion });
    planet.onSelect = (i) => onSelectRef.current?.(i);
    if (process.env.NODE_ENV === "development") {
      // Handy for poking at the scene from the browser console.
      (window as unknown as { __planet?: PlanetScene }).__planet = planet;
    }

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) planet.resize(width, height);
    });
    observer.observe(canvas);
    planet.start();
    let alive = true;
    // Two frames: one to draw, one to be sure it reached the screen.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (alive) onReadyRef.current?.(planet);
      }),
    );

    return () => {
      alive = false;
      observer.disconnect();
      onReadyRef.current?.(null);
      planet.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full touch-none ${className}`}
    />
  );
}
