"use client";

import { useEffect, useRef } from "react";

// How long the visitor has to be still (no scrolling, pointer, touch or keys) before the cue fades in.
const IDLE_MS = 2200;

// A mouse with a scrolling wheel, bottom centre of the hero. It only shows while the visitor is idle, and it fades
// out with the headline as the camera moves in (--scene-labels on the stage). It is also a link down to About.
export function ScrollCue() {
  const cue = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const el = cue.current;
    if (!el) return;
    let timer = 0;
    const wake = () => {
      el.dataset.idle = "false";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { el.dataset.idle = "true"; }, IDLE_MS);
    };
    const events = ["scroll", "wheel", "pointermove", "pointerdown", "touchstart", "keydown"] as const;
    for (const type of events) window.addEventListener(type, wake, { passive: true });
    wake();
    return () => {
      window.clearTimeout(timer);
      for (const type of events) window.removeEventListener(type, wake);
    };
  }, []);

  return (
    <a ref={cue} className="scroll-cue" href="#about" aria-label="Scroll to enter" data-idle="false">
      <span className="scroll-cue-mouse" aria-hidden="true">
        <span className="scroll-cue-wheel"></span>
      </span>
    </a>
  );
}
