"use client";

import { useEffect } from "react";

/**
 * Observes every `[data-reveal]` element on the page and adds `is-revealed`
 * once it scrolls into view, triggering the slide-in defined in globals.css.
 *
 *   data-reveal="left" | "right" | "up"   → direction the element enters from
 *   style={{ "--reveal-delay": "120ms" }} → optional stagger
 */
export function ScrollReveal() {
  useEffect(() => {
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-revealed)"),
    );
    if (targets.length === 0) return;

    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-revealed"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <noscript>
      <style>{`[data-reveal]{opacity:1 !important;transform:none !important}`}</style>
    </noscript>
  );
}
