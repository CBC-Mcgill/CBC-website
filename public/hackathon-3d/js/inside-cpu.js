// About: the Claude processor. The chip and the two flat halves of its cover are SVG images
// (public/hackathon-3d/assets/cpu); this file only plays the cover open and closed.
//
// The cover opens as one timed move once the visitor scrolls a little past the hand-off from the dive (About's top at
// the top of the window, dive.js), and closes as they scroll back up towards it: scroll only triggers it. The move is --open on the
// section (0 closed .. 1 open), split into --lift (the halves rise), --swing (they part and sink a layer to rest beside
// the chip) and --reveal (the chip pops up, its glow comes on). CSS turns these into transforms. Without the dive the
// section is a plain block and the cover starts open.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Shares of the window scrolled past the hand-off. On the way down it opens just past it; on the way back up it closes
// well before it, so the cover is already shut when the section hands back to the dive's frame (drawn closed).
const OPEN_AT = -0.002, CLOSE_AT = 0.22;
const OPEN_MS = 1300, CLOSE_MS = 700;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const popOut = (t) => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export function createCpu(section) {
	if (!section.querySelector(".cpu")) return { update() {} };
	const root = section.closest(".hk") ?? document.documentElement;
	let open = -1, target = 0, frame = 0, last = 0, lastY = window.scrollY;

	function wanted() {
		if (!root.classList.contains("dive")) return 1;
		const past = -section.getBoundingClientRect().top / window.innerHeight;
		const moved = window.scrollY - lastY;
		lastY = window.scrollY;
		if (past < OPEN_AT) return 0;
		if (open < 0) return past > CLOSE_AT ? 1 : 0;          // first look: settle by position alone
		if (moved < 0) return past < CLOSE_AT ? 0 : target;     // going up
		if (moved > 0) return past >= OPEN_AT ? 1 : target;     // going down: opens on its own at the hand-off
		return target;                                          // no movement (a resize, a repeated event)
	}

	function set(v) {
		open = v;
		const s = section.style;
		s.setProperty("--open", v.toFixed(4));
		s.setProperty("--lift", easeOut(clamp(v / 0.2)).toFixed(4));
		s.setProperty("--swing", easeInOut(clamp((v - 0.15) / 0.5)).toFixed(4));
		s.setProperty("--reveal", popOut(clamp((v - 0.6) / 0.4)).toFixed(4));
		section.classList.toggle("cpu-lit", v > 0.6);
		// the About text pops in on its own as the chip pops (hackathon.css)
		section.classList.toggle("cpu-popped", v >= 0.75);
	}

	function step(now) {
		const dt = last ? now - last : 16;
		last = now;
		const v = target > open ? Math.min(1, open + dt / OPEN_MS) : Math.max(0, open - dt / CLOSE_MS);
		set(v);
		frame = v === target ? 0 : requestAnimationFrame(step);
	}

	function update() {
		const next = wanted();
		if (open < 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			target = next;
			if (open !== next) set(next);
			return;
		}
		if (next === target && (frame || open === target)) return;
		target = next;
		if (!frame && open !== target) { last = 0; frame = requestAnimationFrame(step); }
	}

	const onScroll = () => update();
	window.addEventListener("scroll", onScroll, { passive: true });
	window.addEventListener("resize", onScroll);
	update();
	(window.__hackathonCleanups ??= []).push(() => { cancelAnimationFrame(frame); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); });
	return { update };
}
