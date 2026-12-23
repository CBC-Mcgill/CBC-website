// Inside the computer: About holds the Claude processor; from Tracks down to the footer the parts are mounted on the same plain ground.
// About is plain: just the Claude processor (inside-cpu.js), which the dive transition (dive.js) can snapshot.
import SPRITES from "./inside-sprites.js?v=4";
import { createCpu } from "./inside-cpu.js?v=16";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ------------------------------------------------------------------ sprites */
// Square pixels with a lit top-left edge, a shaded bottom-right edge and a hard drop shadow (none on data-flat).
const K = 12;                                    // canvas pixels per sprite pixel
const BODY = "#cd7b5f", LIT = "#e39a7c", SHADE = "#a65c47";

function paintSprite(canvas, runs) {
	const px = new Map();
	for (const [x, y, w, c] of runs) for (let i = 0; i < w; i++) px.set(`${x + i},${y}`, c);
	const g = canvas.getContext("2d");
	g.clearRect(0, 0, canvas.width, canvas.height);
	if ("flat" in canvas.dataset) {
		// stickers: fill the narrow gaps (between the legs, under an arm) with white so the die-cut edge
		// (hackathon.css) runs round one solid shape: a gap pixel is filled when the art is within two pixels
		// on both sides of it, across or up and down
		const has = (x, y) => px.has(`${x},${y}`);
		const near = (x, y, dx, dy) => has(x + dx, y + dy) || has(x + 2 * dx, y + 2 * dy);
		const xs = [...px.keys()].map(k => +k.split(",")[0]), ys = [...px.keys()].map(k => +k.split(",")[1]);
		g.fillStyle = "#fff";
		for (let y = Math.min(...ys); y <= Math.max(...ys); y++) for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
			if (has(x, y)) continue;
			if ((near(x, y, -1, 0) && near(x, y, 1, 0)) || (near(x, y, 0, -1) && near(x, y, 0, 1))) g.fillRect(x * K, y * K, K, K);
		}
	}
	g.fillStyle = "#0a050470";
	// stickers (data-flat, the Team crew) have a white die-cut edge instead of the shadow
	if (!("flat" in canvas.dataset)) for (const key of px.keys()) {
		const [x, y] = key.split(",").map(Number);
		if (!px.has(`${x + 1},${y + 1}`)) g.fillRect((x + 1) * K, (y + 1) * K, K, K);
	}
	for (const [key, colour] of px) {
		const [x, y] = key.split(",").map(Number);
		let fill = colour;
		if (colour === BODY) {
			if (!px.has(`${x + 1},${y}`) || !px.has(`${x},${y + 1}`)) fill = SHADE;
			else if (!px.has(`${x - 1},${y}`) || !px.has(`${x},${y - 1}`)) fill = LIT;
		}
		g.fillStyle = fill;
		g.fillRect(x * K, y * K, K, K);
	}
}

export function mount() {
	const listeners = new AbortController();
	const { signal } = listeners;

	for (const canvas of document.querySelectorAll("canvas[data-sprite]")) {
		const art = SPRITES[canvas.dataset.sprite];
		canvas.width = art.w * K;
		canvas.height = (art.h + 1) * K;             // one spare row for the drop shadow
		canvas.style.setProperty("--cols", art.w);
		canvas.style.setProperty("--rows", art.h + 1);
		paintSprite(canvas, art.frames[0]);
	}
	/* ------------------------------------------------------------------ FAQ switches */
	for (const face of document.querySelectorAll(".bay-face")) {
		face.addEventListener("click", () => face.setAttribute("aria-expanded", String(face.getAttribute("aria-expanded") !== "true")), { signal });
	}

	/* ------------------------------------------------------------------ Last year: the photo previews on the SSD */
	// Pressing a preview cross-fades its photo into the label (hackathon.css); only one photo is exposed to readers.
	const slides = [...document.querySelectorAll(".ssd-slide")];
	const thumbs = [...document.querySelectorAll(".ssd-thumb")];
	thumbs.forEach((thumb, i) => thumb.addEventListener("click", () => {
		slides.forEach((slide, j) => {
			slide.toggleAttribute("data-active", i === j);
			if (i === j) slide.removeAttribute("aria-hidden"); else slide.setAttribute("aria-hidden", "true");
		});
		thumbs.forEach((t, j) => t.setAttribute("aria-pressed", String(i === j)));
	}, { signal }));

	/* ------------------------------------------------------------------ About: the Claude processor (inside-cpu.js) */
	const about = document.getElementById("about");
	const cpu = createCpu(about);

	/* ------------------------------------------------------------------ Tracks: the stack springs open once */
	// The sticks start shut in one stack, each tucked under the one before it with only its bottom edge showing (--peek).
	// When the bank comes well into view they all spread down into their slots at once, in one eased move like the
	// processor's cover opening (hackathon.css runs the transition); after that the page just scrolls. JS only measures
	// how far each stick sits from its shut place (--shut) and sets .is-open, from an IntersectionObserver, so nothing
	// runs while scrolling. Without script, or with reduced motion, the sticks sit open in their slots.
	const tracks = document.getElementById("tracks");
	const bank = tracks.querySelector(".bank");
	const sticks = [...tracks.querySelectorAll(".ram")];

	function measureSticks() {
		const peek = parseFloat(getComputedStyle(bank).getPropertyValue("--peek")) || 16;
		const slots = sticks.map((stick) => ({ top: stick.offsetTop, h: stick.offsetHeight }));
		let prevTop = slots[0]?.top ?? 0;
		slots.forEach((slot, i) => {
			let shut = slot.top;
			// shut: this stick's bottom edge shows peek below the one above it (never above that stick's top)
			if (i > 0) shut = Math.max(prevTop + 4, prevTop + slots[i - 1].h - slot.h + peek);
			sticks[i].style.setProperty("--shut", `${(shut - slot.top).toFixed(1)}px`);
			prevTop = shut;
		});
	}
	function openStack() {
		bank.classList.add("is-open");
		for (const stick of sticks) stick.classList.add("is-seated");
	}
	// armed only when motion is allowed; until then the bank sits open (no .is-armed)
	if (!reducedMotion.matches) {
		measureSticks();
		bank.classList.add("is-armed");
	}
	const opener = new IntersectionObserver((entries) => {
		// open once its first stick is in the lower part of the window, or if the page was loaded already past it
		if (entries.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) { openStack(); opener.disconnect(); }
	}, { rootMargin: "0px 0px -30% 0px" });
	opener.observe(bank.querySelector(".ram"));
	const stickWatcher = new ResizeObserver(measureSticks);
	for (const stick of sticks) stickWatcher.observe(stick);
	const layoutTracks = () => { measureSticks(); if (reducedMotion.matches) openStack(); };

	/* ------------------------------------------------------------------ Last year slides over Tracks */
	// Tracks sticks once its bottom meets the bottom of the window (hackathon.css, "Last year over Tracks"); CSS can't
	// say "the window height minus my own", so this measures it into --stick, then turns the effect on with .is-stacked.
	const stack = tracks.closest(".stack");
	function measureStack() {
		if (!stack) return;
		stack.style.setProperty("--stick", `${Math.min(0, window.innerHeight - tracks.offsetHeight)}px`);
		stack.classList.add("is-stacked");
	}
	const stackWatcher = new ResizeObserver(measureStack);
	stackWatcher.observe(tracks);

	/* ------------------------------------------------------------------ run */
	function layoutAll() { layoutTracks(); measureStack(); }
	layoutAll();
	document.fonts.load('11px "Departure Mono"').then(layoutAll);
	document.fonts.ready.then(layoutAll);
	window.addEventListener("resize", layoutTracks, { signal });
	window.addEventListener("resize", measureStack, { signal });
	reducedMotion.addEventListener("change", layoutTracks, { signal });
	return () => {
		listeners.abort();
		cpu.dispose();
		opener.disconnect();
		stickWatcher.disconnect();
		stackWatcher.disconnect();
		stack?.classList.remove("is-stacked");
	};
}
