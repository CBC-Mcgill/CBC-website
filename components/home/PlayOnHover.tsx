"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * A list item whose drawing plays while it is pointed at (on touch screens, while it is in view).
 * It sets data-playing; the loop itself is CSS, and every part inside shares one duration and rests in its first
 * frame. Leaving lets the current loop finish first, so nothing jumps. The [data-clock] part says when a loop ends.
 */
export function PlayOnHover({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const card = ref.current;
    const clock = card?.querySelector("[data-clock]");
    if (!card || !clock) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let wanted = false;
    const play = () => {
      if (reduced.matches) return;
      wanted = true;
      card.dataset.playing = "";
    };
    const rest = () => {
      wanted = false;
      if (reduced.matches) delete card.dataset.playing;
    };
    const loopEnded = (event: Event) => {
      if (event.target === clock && !wanted) delete card.dataset.playing;
    };
    clock.addEventListener("animationiteration", loopEnded);

    let observer: IntersectionObserver | undefined;
    if (matchMedia("(hover: hover)").matches) {
      card.addEventListener("pointerenter", play);
      card.addEventListener("pointerleave", rest);
    } else {
      observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : rest()), { threshold: 0.6 });
      observer.observe(card);
    }

    return () => {
      clock.removeEventListener("animationiteration", loopEnded);
      card.removeEventListener("pointerenter", play);
      card.removeEventListener("pointerleave", rest);
      observer?.disconnect();
    };
  }, []);

  return (
    <li ref={ref} className={className}>
      {children}
    </li>
  );
}
