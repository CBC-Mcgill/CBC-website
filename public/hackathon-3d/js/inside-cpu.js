// About: the Claude processor. The chip and the two flat halves of its cover are SVG images
// (public/hackathon-3d/assets/cpu); this file only plays the cover open and closed.
//
// The cover opens as one timed move at the hand-off from the dive (About's top at the top of the window, dive.js) and
// stays open until the section hands back to the dive: scroll only triggers it. The move is --open on the
// section (0 closed .. 1 open), split into --lift (the halves rise), --swing (they part and sink a layer to rest beside
// the chip) and --reveal (the chip pops up, its glow comes on). CSS turns these into transforms. Without the dive the
// section is a plain block and the cover starts open.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Share of the window scrolled past the hand-off at which the cover opens (About's top at the top of the window).
const OPEN_AT = -0.002, LEAVE_AT = -0.3;
const OPEN_MS = 1300;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const popOut = (t) => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export function createCpu(section) {
	if (!section.querySelector(".cpu")) return { update() {} };
	const root = section.closest(".hk") ?? document.documentElement;
	let open = -1, target = 0, frame = 0, last = 0;

	// past the hand-off the cover opens and stays open; it only shuts again (at once, unseen) once the section has handed
	// back to the dive's frame (LEAVE_AT matches dive.js), which hides it. So scrolling up and down a little never
	// replays the opening.
	function wanted() {
		if (!root.classList.contains("dive")) return 1;
		const past = -section.getBoundingClientRect().top / window.innerHeight;
		if (past >= OPEN_AT) return 1;
		if (past < LEAVE_AT || open < 0) return 0;
		return target;
	}

	function set(v) {
		open = v;
		const s = section.style;
		s.setProperty("--open", v.toFixed(4));
		s.setProperty("--lift", easeOut(clamp(v / 0.2)).toFixed(4));
		s.setProperty("--swing", easeInOut(clamp((v - 0.15) / 0.5)).toFixed(4));
		s.setProperty("--reveal", popOut(clamp((v - 0.6) / 0.4)).toFixed(4));
		section.classList.toggle("cpu-lit", v > 0.6);
	}

	function step(now) {
		const dt = last ? now - last : 16;
		last = now;
		const v = Math.min(1, open + dt / OPEN_MS);
		set(v);
		frame = v === target ? 0 : requestAnimationFrame(step);
	}

	function update() {
		const next = wanted();
		if (open < 0 || next === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			// first look, leaving (the section is hidden by then) or reduced motion: no animation
			cancelAnimationFrame(frame);
			frame = 0;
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
