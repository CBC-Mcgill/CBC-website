"use client";

import { useEffect, useRef, type ReactNode } from "react";
import s from "./PeopleCarousel.module.css";

const SPEED = 22; // px per second

/**
 * A row of people that drifts slowly to the left and can be dragged either way (mouse, touch or pen; horizontal
 * wheel and trackpad swipes move it too). The list is rendered twice so the drift can loop; the copy is hidden from
 * assistive tech. It moves with a transform rather than by scrolling, so it fires no scroll events (dev tools such as
 * Agentation pause their hover overlay while anything scrolls). Without JavaScript it is a plain horizontal scroller.
 * Drifting pauses while pointed at, focused or off screen, and never starts under reduced motion.
 */
export function PeopleCarousel({ children, label }: { children: ReactNode; label: string }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = viewportRef.current;
    const rail = railRef.current;
    if (!el || !rail) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.dataset.ready = "";

    let pos = 0;
    let last = performance.now();
    let frame = 0;
    let hovered = false;
    let paused = false;
    let visible = true;
    let drag: { x: number; start: number; id: number } | null = null;

    const draw = () => {
      const half = rail.scrollWidth / 2;
      if (half > 0) pos = ((pos % half) + half) % half;
      rail.style.transform = `translate3d(${-pos}px, 0, 0)`;
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      if (!paused && !drag && visible && !reduced) {
        pos += SPEED * dt;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    seen.observe(el);

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, start: pos, id: e.pointerId };
      el.setPointerCapture(e.pointerId);
      el.dataset.dragging = "";
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      pos = drag.start - (e.clientX - drag.x);
      draw();
    };
    const onUp = () => {
      drag = null;
      delete el.dataset.dragging;
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical wheel keeps scrolling the page
      e.preventDefault();
      pos += e.deltaX;
      draw();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      pos += e.key === "ArrowRight" ? 120 : -120;
      draw();
    };
    const updatePaused = () => {
      const hasKeyboardFocus = el.matches(":focus-visible, :has(:focus-visible)");
      paused = hovered || hasKeyboardFocus;
    };
    const onEnter = () => {
      hovered = true;
      updatePaused();
    };
    const onLeave = () => {
      hovered = false;
      updatePaused();
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("keydown", onKey);
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("focusin", updatePaused);
    el.addEventListener("focusout", updatePaused);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("focusin", updatePaused);
      el.removeEventListener("focusout", updatePaused);
    };
  }, []);

  return (
    <div ref={viewportRef} className={s.viewport} role="region" aria-label={label} tabIndex={0}>
      <div ref={railRef} className={s.rail}>
        <ul className={s.track}>{children}</ul>
        <ul className={`${s.track} ${s.copy}`} aria-hidden="true" inert>
          {children}
        </ul>
      </div>
    </div>
  );
}
