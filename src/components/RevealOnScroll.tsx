"use client";

import { useEffect } from "react";

/**
 * Fades [data-reveal] elements in as they scroll into view.
 *
 * Content is only hidden once this has run (via the .reveal-ready class), so
 * the page stays fully visible if JavaScript is slow or fails. Anything
 * already on screen when it runs is left as is.
 */
export function RevealOnScroll() {
  useEffect(() => {
    const root = document.documentElement;
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]"),
    );

    const viewportHeight = window.innerHeight;
    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewportHeight && rect.bottom > 0) el.dataset.shown = "";
    }

    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => (el.dataset.shown = ""));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.shown = "";
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );

    elements
      .filter((el) => !("shown" in el.dataset))
      .forEach((el) => observer.observe(el));
    root.classList.add("reveal-ready");

    return () => {
      observer.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, []);

  return null;
}
