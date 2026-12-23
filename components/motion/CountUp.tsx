"use client";

import { useEffect, useRef } from "react";

interface CountUpProps {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

const format = (n: number, prefix: string, suffix: string) => `${prefix}${n.toLocaleString("en-CA")}${suffix}`;

/**
 * Counts from 0 to value the first time it scrolls into view.
 * The server renders the final number, so it reads right without JavaScript and under reduced motion.
 */
export function CountUp({ value, prefix = "", suffix = "", duration = 1400, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // already on screen at load: leave the number alone rather than flash it back to zero
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    el.textContent = format(0, prefix, suffix);
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = format(Math.round(value * eased), prefix, suffix);
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = format(value, prefix, suffix);
    };
  }, [value, prefix, suffix, duration]);

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {format(value, prefix, suffix)}
    </span>
  );
}
