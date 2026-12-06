// About: the Claude processor. A flat, top-down chip package whose metal heat spreader has Claude engraved in it,
// under a socket cover of two interlocking doors that part, sink a layer and slide out to rest beside it as you scroll.
//
// The chip carries no text, only Claude engraved in the metal. Both the chip and the cover are canvases, so the dive transition's snapshot of About (dive.js) can draw them;
// it sees the doors closed, which is how the section first appears. Scroll progress is --open on the section
// (0 closed .. 1 open), played as a timed move once the visitor scrolls just past the hand-off; CSS turns it into the doors' swing. Without the dive the section is a plain block and
// the cover starts open.

const U = 1000;                                   // drawing units across the chip canvas

// Claude on its 2x grid (clawd-sprites/build.py): body, arms, four legs, two eyes. [x, y, w, h], origin top left.
const CLAUDE = { w: 24, h: 16, body: [[4, 0, 16, 12], [0, 4, 24, 4], [4, 11, 2, 5], [8, 11, 2, 5], [14, 11, 2, 5], [18, 11, 2, 5]], eyes: [[6, 2, 2, 2], [16, 2, 2, 2]] };

function rng(seed) {
	return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function roundRect(g, x, y, w, h, r) {
	g.beginPath();
	g.roundRect(x, y, w, h, r);
}

/** Fine horizontal brushing over whatever is in the current clip. */
function brush(g, x, y, w, h, seed, strength) {
	const random = rng(seed);
	for (let i = 0; i < h * 0.9; i++) {
		const yy = y + random() * h;
		g.fillStyle = random() < 0.5 ? `rgba(255,255,255,${random() * strength})` : `rgba(0,0,0,${random() * strength})`;
		g.fillRect(x + random() * w * 0.3 - w * 0.1, yy, w * (0.6 + random() * 0.6), 0.6 + random() * 1.4);
	}
}

/* ------------------------------------------------------------------ the chip */
const IHS = { x: 200, y: 200, s: 600 };
const CELLU = 17;                                 // units per imprint cell
const IMPRINT = { x: 500 - (CLAUDE.w * CELLU) / 2, y: 500 - (CLAUDE.h * CELLU) / 2 };

function paintPackage(g) {
	// gold contacts along each edge, kept few
	const gold = g.createLinearGradient(0, 0, U, U);
	gold.addColorStop(0, "#f3c46b"); gold.addColorStop(0.5, "#b98536"); gold.addColorStop(1, "#e4b05a");
	g.fillStyle = gold;
	for (let i = 0; i < 9; i++) {
		const p = 175 + i * 81.25;
		g.fillRect(p - 11, 22, 22, 50); g.fillRect(p - 11, U - 72, 22, 50);
		g.fillRect(22, p - 11, 50, 22); g.fillRect(U - 72, p - 11, 50, 22);
	}
	// substrate
	const sub = g.createLinearGradient(0, 60, 0, 940);
	sub.addColorStop(0, "#221815"); sub.addColorStop(1, "#130d0b");
	roundRect(g, 60, 60, 880, 880, 22);
	g.fillStyle = sub; g.fill();
	g.strokeStyle = "#3a2a23"; g.lineWidth = 3; g.stroke();
	// a little copper routing peeking out round the spreader
	g.strokeStyle = "#3b241a"; g.lineWidth = 4; g.lineCap = "round";
	for (let i = 0; i < 7; i++) {
		const p = 255 + i * 82;
		for (const [ax, ay, bx, by, cx, cy] of [[p, 72, p, 150, p + 18, 185], [p, 928, p, 850, p - 18, 815], [72, p, 150, p, 185, p - 18], [928, p, 850, p, 815, p + 18]]) {
			g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.stroke();
		}
	}
	// two mounting rings and a few capacitors in the corners
	for (const [x, y] of [[118, 118], [882, 882]]) {
		g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.fillStyle = gold; g.fill();
		g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = "#0a0605"; g.fill();
	}
	const cap = (x, y, vertical) => {
		const [w, h] = vertical ? [26, 48] : [48, 26];
		g.fillStyle = "#b9a58a"; g.fillRect(x, y, w, h);
		g.fillStyle = "#d9d4cc";
		if (vertical) { g.fillRect(x, y, w, 11); g.fillRect(x, y + h - 11, w, 11); } else { g.fillRect(x, y, 11, h); g.fillRect(x + w - 11, y, 11, h); }
	};
	cap(840, 96, true); cap(880, 96, true); cap(96, 850, false); cap(96, 890, false);
	// pin-one marker
	g.fillStyle = "#c9944a";
	g.beginPath(); g.moveTo(150, 880); g.lineTo(150, 840); g.lineTo(190, 880); g.fill();
}

function paintSpreader(g) {
	const { x, y, s } = IHS;
	g.save();
	// drop shadow on the substrate
	g.shadowColor = "#000a"; g.shadowBlur = 28; g.shadowOffsetY = 10;
	roundRect(g, x, y, s, s, 28);
	g.fillStyle = "#8b847d"; g.fill();
	g.restore();

	g.save();
	roundRect(g, x, y, s, s, 28);
	g.clip();
	const metal = g.createLinearGradient(x, y, x + s, y + s);
	metal.addColorStop(0, "#c9c3bb"); metal.addColorStop(0.35, "#efebe5"); metal.addColorStop(0.62, "#a9a29a"); metal.addColorStop(1, "#d8d3cc");
	g.fillStyle = metal; g.fillRect(x, y, s, s);
	brush(g, x, y, s, s, 7, 0.09);
	// soft radial falloff so the plate reads as a slightly domed surface
	const dome = g.createRadialGradient(x + s * 0.4, y + s * 0.35, s * 0.1, x + s / 2, y + s / 2, s * 0.8);
	dome.addColorStop(0, "#ffffff22"); dome.addColorStop(1, "#00000038");
	g.fillStyle = dome; g.fillRect(x, y, s, s);
	g.restore();
	// machined edge
	roundRect(g, x + 2, y + 2, s - 4, s - 4, 26);
	g.strokeStyle = "#5a544e"; g.lineWidth = 4; g.stroke();
	roundRect(g, x + 7, y + 7, s - 14, s - 14, 22);
	g.strokeStyle = "#ffffff66"; g.lineWidth = 2; g.stroke();
}

/** Claude engraved into the spreader: a recessed, frosted floor with shaded walls. Eyes stay as raised metal. */
function paintImprint(g) {
	const px = g.canvas.width, k = px / U;
	const layer = () => { const c = document.createElement("canvas"); c.width = c.height = px; const x = c.getContext("2d"); x.setTransform(k, 0, 0, k, 0, 0); return [c, x]; };
	const X = IMPRINT.x, Y = IMPRINT.y, w = CLAUDE.w * CELLU, h = CLAUDE.h * CELLU;

	// the shape as a mask
	const [mask, m] = layer();
	m.fillStyle = "#fff";
	for (const [x, y, cw, ch] of CLAUDE.body) m.fillRect(X + x * CELLU, Y + y * CELLU, cw * CELLU, ch * CELLU);
	for (const [x, y, cw, ch] of CLAUDE.eyes) m.clearRect(X + x * CELLU, Y + y * CELLU, cw * CELLU, ch * CELLU);

	// floor: darker, matte metal with a fine frosted grain, brushed the other way
	const [floor, f] = layer();
	const tone = f.createLinearGradient(X, Y, X + w, Y + h);
	tone.addColorStop(0, "#7e7871"); tone.addColorStop(0.5, "#a49d96"); tone.addColorStop(1, "#77716a");
	f.fillStyle = tone; f.fillRect(X - 10, Y - 10, w + 20, h + 20);
	const random = rng(41);
	for (let i = 0; i < 2600; i++) {
		f.fillStyle = random() < 0.5 ? `rgba(255,255,255,${random() * 0.18})` : `rgba(0,0,0,${random() * 0.18})`;
		f.fillRect(X + random() * w, Y + random() * h, 1.6, 1.6);
	}
	f.setTransform(1, 0, 0, 1, 0, 0);
	f.globalCompositeOperation = "destination-in";
	f.drawImage(mask, 0, 0);

	// walls: shade cast by the top and left edges, light caught by the bottom and right ones
	const wall = (colour, dx, dy, blur) => {
		const [c, x] = layer();
		x.setTransform(1, 0, 0, 1, 0, 0);
		x.save();
		x.shadowColor = colour; x.shadowOffsetX = dx * k; x.shadowOffsetY = dy * k; x.shadowBlur = blur * k;
		// everything outside the shape casts into it
		x.drawImage(invert, 0, 0);
		x.restore();
		x.globalCompositeOperation = "destination-out";
		x.drawImage(invert, 0, 0);
		x.globalCompositeOperation = "destination-in";
		x.drawImage(mask, 0, 0);
		return c;
	};
	const [invert, v] = layer();
	v.setTransform(1, 0, 0, 1, 0, 0);
	v.fillStyle = "#000"; v.fillRect(0, 0, px, px);
	v.globalCompositeOperation = "destination-out";
	v.drawImage(mask, 0, 0);

	g.save();
	g.setTransform(1, 0, 0, 1, 0, 0);
	g.drawImage(floor, 0, 0);
	g.drawImage(wall("rgba(20,14,10,.85)", 5, 6, 5), 0, 0);
	g.drawImage(wall("rgba(255,255,255,.75)", -3, -3, 2), 0, 0);
	// a bright lip on the plate just above and left of each top/left edge
	g.globalAlpha = 0.5;
	g.globalCompositeOperation = "screen";
	const [lip, l] = layer();
	l.setTransform(1, 0, 0, 1, 0, 0);
	l.drawImage(mask, -2 * k, -2 * k);
	l.globalCompositeOperation = "destination-out";
	l.drawImage(mask, 0, 0);
	g.drawImage(lip, 0, 0);
	g.restore();
}

/** Pin-one dot on the spreader. */
function paintMarking(g) {
	g.beginPath(); g.arc(IHS.x + 46, IHS.y + IHS.s - 46, 9, 0, Math.PI * 2);
	g.fillStyle = "#6d665f"; g.fill();
}

/* ------------------------------------------------------------------ the cover */
function paintCover(g) {
	g.save();
	g.shadowColor = "#000b"; g.shadowBlur = 30; g.shadowOffsetY = 14;
	roundRect(g, 40, 40, 920, 920, 30);
	g.fillStyle = "#2f2926"; g.fill();
	g.restore();
	g.save();
	roundRect(g, 40, 40, 920, 920, 30);
	g.clip();
	const steel = g.createLinearGradient(40, 40, 960, 960);
	steel.addColorStop(0, "#5a524c"); steel.addColorStop(0.4, "#3d3632"); steel.addColorStop(0.7, "#4b433e"); steel.addColorStop(1, "#2a2421");
	g.fillStyle = steel; g.fillRect(40, 40, 920, 920);
	brush(g, 40, 40, 920, 920, 3, 0.07);
	// raised centre panel
	roundRect(g, 170, 170, 660, 660, 20);
	const panel = g.createLinearGradient(170, 170, 830, 830);
	panel.addColorStop(0, "#4e4640"); panel.addColorStop(1, "#302a27");
	g.fillStyle = panel; g.fill();
	g.strokeStyle = "#ffffff20"; g.lineWidth = 3; g.stroke();
	g.restore();
	roundRect(g, 42, 42, 916, 916, 29);
	g.strokeStyle = "#7a706a"; g.lineWidth = 3; g.stroke();
	// screws
	for (const [x, y] of [[100, 100], [900, 100], [100, 900], [900, 900]]) {
		g.beginPath(); g.arc(x, y, 24, 0, Math.PI * 2); g.fillStyle = "#8a817a"; g.fill();
		g.beginPath(); g.arc(x, y, 24, 0, Math.PI * 2); g.strokeStyle = "#1c1715"; g.lineWidth = 3; g.stroke();
		g.fillStyle = "#2a2421"; g.save(); g.translate(x, y); g.rotate(0.6); g.fillRect(-15, -3, 30, 6); g.restore();
	}
}

/** The seam where the two doors interlock: square teeth down the middle. Left door when `side` is -1, right when 1. */
function doorPath(g, side) {
	const teeth = 10, top = 40, step = 920 / teeth, edge = side < 0 ? 0 : U;
	g.beginPath();
	g.moveTo(edge, 0);
	let x = 500 - 26;
	g.lineTo(x, 0);
	for (let i = 0; i < teeth; i++) {
		x = 500 + (i % 2 ? 26 : -26);
		const y0 = i ? top + i * step : 0, y1 = i === teeth - 1 ? U : top + (i + 1) * step;
		g.lineTo(x, y0);
		g.lineTo(x, y1);
	}
	g.lineTo(edge, U);
	g.closePath();
}

/* ------------------------------------------------------------------ setup */
export function createCpu(section) {
	const chip = section.querySelector(".cpu-chip"), doors = [...section.querySelectorAll(".cpu-door")];
	const root = document.querySelector(".hk");
	const base = document.createElement("canvas"), shine = document.createElement("canvas"), band = document.createElement("canvas");
	let size = 0, open = -1, sweep = -1;

	function layout() {
		const css = chip.getBoundingClientRect().width;
		if (!css) return;
		const px = Math.round(css * Math.min(2, window.devicePixelRatio || 1));
		if (px === size) return;
		size = px;
		const whole = document.createElement("canvas");
		for (const c of [chip, ...doors, base, shine, band, whole]) { c.width = c.height = px; }
		const k = px / U;
		const g = base.getContext("2d"), m = shine.getContext("2d");
		for (const c of [g, m]) { c.setTransform(k, 0, 0, k, 0, 0); }
		g.clearRect(0, 0, U, U);
		m.clearRect(0, 0, U, U);
		paintPackage(g);
		paintSpreader(g);
		// the spreader catches the sweep
		m.globalAlpha = 0.45; roundRect(m, IHS.x, IHS.y, IHS.s, IHS.s, 28); m.fillStyle = "#fff"; m.fill(); m.globalAlpha = 1;
		paintImprint(g);
		paintMarking(g);
		// the cover is painted whole, then cut along the seam into a left and a right door
		const c = whole.getContext("2d");
		c.setTransform(k, 0, 0, k, 0, 0);
		paintCover(c);
		doors.forEach((door, i) => {
			const d = door.getContext("2d");
			d.setTransform(k, 0, 0, k, 0, 0);
			d.clearRect(0, 0, U, U);
			d.save();
			doorPath(d, i ? 1 : -1);
			d.clip();
			d.drawImage(whole, 0, 0, U, U);
			// a dark gap and a lit edge along the teeth
			doorPath(d, i ? 1 : -1);
			d.lineWidth = 6; d.strokeStyle = "#0d0a09"; d.stroke();
			d.translate(-1.5, -1.5);
			doorPath(d, i ? 1 : -1);
			d.lineWidth = 2; d.strokeStyle = "#ffffff30"; d.stroke();
			d.restore();
		});
		sweep = -1;
		paint(clamp(((open < 0 ? 0 : open) - 0.3) / 0.6));
	}

	/** A diagonal band of light crossing the metal; `at` runs 0..1 across. */
	function paint(at) {
		const key = Math.round(at * 400);
		if (key === sweep || !size) return;
		sweep = key;
		const g = chip.getContext("2d");
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, size, size);
		g.drawImage(base, 0, 0);
		const b = band.getContext("2d");
		b.setTransform(1, 0, 0, 1, 0, 0);
		b.globalCompositeOperation = "source-over";
		b.clearRect(0, 0, size, size);
		const pos = (-0.3 + at * 1.6) * size, w = size * 0.22;
		const grad = b.createLinearGradient(pos - w, pos - w, pos + w, pos + w);
		grad.addColorStop(0, "#fff0"); grad.addColorStop(0.5, "#fffa"); grad.addColorStop(1, "#fff0");
		b.fillStyle = grad; b.fillRect(0, 0, size, size);
		b.globalCompositeOperation = "destination-in";
		b.drawImage(shine, 0, 0);
		g.globalCompositeOperation = "screen";
		g.drawImage(band, 0, 0);
		g.globalCompositeOperation = "source-over";
	}

	// The cover opens as one timed move once the visitor scrolls a little past the hand-off from the dive (About's top
	// at the top of the window, dive.js), and closes again if they scroll back up. Scroll only triggers it.
	const OPEN_AT = 0.03, CLOSE_AT = 0.01;            // shares of the window scrolled past the hand-off
	const OPEN_MS = 1300, CLOSE_MS = 650;
	const easeOut = (t) => 1 - Math.pow(1 - t, 3);
	const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
	const popOut = (t) => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
	let target = 0, frame = 0, last = 0;

	function wanted() {
		if (!root.classList.contains("dive")) return 1;
		const past = -section.getBoundingClientRect().top / window.innerHeight;
		return past > OPEN_AT ? 1 : past < CLOSE_AT ? 0 : target;
	}

	/** v runs 0..1 through the whole move: the doors lift and part, slide out to rest beside the chip, then the chip pops. */
	function set(v) {
		open = v;
		section.style.setProperty("--open", v.toFixed(4));
		section.style.setProperty("--lift", easeOut(clamp(v / 0.2)).toFixed(4));
		section.style.setProperty("--swing", easeInOut(clamp((v - 0.15) / 0.5)).toFixed(4));
		section.style.setProperty("--reveal", popOut(clamp((v - 0.6) / 0.4)).toFixed(4));
		// a band of light crosses the metal as the cover comes away
		paint(clamp((v - 0.3) / 0.6));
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

	const watcher = new ResizeObserver(layout);
	watcher.observe(chip);
	document.fonts.ready.then(() => { size = 0; layout(); });
	const onScroll = () => update();
	window.addEventListener("scroll", onScroll, { passive: true });
	window.addEventListener("resize", onScroll);
	layout();
	update();
	(window.__hackathonCleanups ??= []).push(() => { cancelAnimationFrame(frame); watcher.disconnect(); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); });
	return { update };
}
