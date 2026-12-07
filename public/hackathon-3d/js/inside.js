// Inside the computer: About holds the Claude processor; from Tracks down to the footer the parts are mounted on the same plain ground.
// About is plain: just the Claude processor (inside-cpu.js), which the dive transition (dive.js) can snapshot.
import SPRITES from "./inside-sprites.js?v=4";
import { paintLaptop } from "./inside-laptop.js?v=3";
import { createCpu } from "./inside-cpu.js?v=15";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ------------------------------------------------------------------ sprites */
// Square pixels with a lit top-left edge, a shaded bottom-right edge and a hard drop shadow.
const K = 12;                                    // canvas pixels per sprite pixel
const BODY = "#cd7b5f", LIT = "#e39a7c", SHADE = "#a65c47";

function paintSprite(canvas, runs) {
	const px = new Map();
	for (const [x, y, w, c] of runs) for (let i = 0; i < w; i++) px.set(`${x + i},${y}`, c);
	const g = canvas.getContext("2d");
	g.clearRect(0, 0, canvas.width, canvas.height);
	g.fillStyle = "#0a050470";
	for (const key of px.keys()) {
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
	face.addEventListener("click", () => face.setAttribute("aria-expanded", String(face.getAttribute("aria-expanded") !== "true")));
}

/* ------------------------------------------------------------------ About: the Claude processor (inside-cpu.js) */
const about = document.getElementById("about");
createCpu(about);

/* ------------------------------------------------------------------ the ruled background */
// The hatched strips down the sides are drawn per section from a 10px tile (hackathon.css, "rails"). Shift the tile in
// the sections under About by About's height, so the stripes carry on across the seam instead of starting over.
const machine = document.querySelector(".machine");
const alignHatch = () => machine?.style.setProperty("--hatch-y", `${-about.offsetHeight}px`);
const hatchWatcher = new ResizeObserver(alignHatch);
hatchWatcher.observe(about);
alignHatch();

/* ------------------------------------------------------------------ Tracks: the sticks stack as you scroll */
// Each stick is position: sticky (hackathon.css), so the next one slides over it and leaves its light bar showing.
// This only lights a stick's bar once it is well on screen.
const tracks = document.getElementById("tracks");
const sticks = [...tracks.querySelectorAll(".ram")];

function stackSticks() {
	const view = window.innerHeight;
	for (const stick of sticks) stick.classList.toggle("is-seated", stick.getBoundingClientRect().top < view * 0.8);
}
const layoutTracks = stackSticks;

let queued = 0;
const onScroll = () => {
	queued ||= requestAnimationFrame(() => { queued = 0; stackSticks(); });
};
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", layoutTracks);

/* ------------------------------------------------------------------ the laptop interior behind the team */
const team = document.getElementById("team");
function paintTeam() { paintLaptop(team.querySelector(".chassis"), team); }

/* ------------------------------------------------------------------ run */
function layoutAll() { layoutTracks(); paintTeam(); }
const teamWatcher = new ResizeObserver(paintTeam);
teamWatcher.observe(team);
layoutAll();
document.fonts.load('11px "Departure Mono"').then(layoutAll);
document.fonts.ready.then(layoutAll);
reducedMotion.addEventListener("change", layoutTracks);
(window.__hackathonCleanups ??= []).push(() => {
	cancelAnimationFrame(queued);
	teamWatcher.disconnect();
	hatchWatcher.disconnect();
	window.removeEventListener("scroll", onScroll);
	window.removeEventListener("resize", layoutTracks);
	reducedMotion.removeEventListener("change", layoutTracks);
});
