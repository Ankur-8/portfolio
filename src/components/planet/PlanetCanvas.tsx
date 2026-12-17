"use client";

import { useEffect, useRef, type RefObject } from "react";
import { PlanetScene } from "./scene";

type Props = {
  className?: string;
  /** Receives the scene once it has drawn its first frame. */
  onReady?: (planet: PlanetScene | null) => void;
  onSelect?: (index: number) => void;
  onArrive?: (index: number) => void;
  /** Elements to pin above each station, in station order. */
  labelsRef?: RefObject<(HTMLElement | null)[]>;
};

export default function PlanetCanvas({
  className = "",
  onReady,
  onSelect,
  onArrive,
  labelsRef,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Keep the latest callbacks without rebuilding the scene when they change.
  const onReadyRef = useRef(onReady);
  const onSelectRef = useRef(onSelect);
  const onArriveRef = useRef(onArrive);
  useEffect(() => {
    onReadyRef.current = onReady;
    onSelectRef.current = onSelect;
    onArriveRef.current = onArrive;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const planet = new PlanetScene(canvas, { reducedMotion });
    planet.onSelect = (i) => onSelectRef.current?.(i);
    planet.onArrive = (i) => onArriveRef.current?.(i);
    if (labelsRef) planet.setLabels(labelsRef.current);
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
    // The scene is built once; the labels array is filled in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full touch-none ${className}`}
    />
  );
}
