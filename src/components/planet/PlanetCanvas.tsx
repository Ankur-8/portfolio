"use client";

import { useEffect, useRef } from "react";
import { PlanetScene } from "./scene";

export default function PlanetCanvas({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const planet = new PlanetScene(canvas, { reducedMotion });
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

    return () => {
      observer.disconnect();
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
