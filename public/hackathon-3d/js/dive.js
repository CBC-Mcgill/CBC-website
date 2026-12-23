// "Dither fade": the scroll transition from the terminal screen into the About section.
// The picture breaks up into a red beam, the beam dithers away, and About fades in through glitchy dither.
//
// How it fits together:
//   - site-3d.js renders the 3D scene as before, then calls capture(), which copies the frame, and draw(t).
//   - The shader runs over that frame and over a snapshot of the About section, on the scene's own canvas. It shares
//     the scene's WebGL context so the frame never leaves the GPU: handing it to a second canvas took Safari about
//     75 ms a frame.
//   - At the end of the journey the real About section, overlapped by one screen, takes over.
// Without WebGL 2, or with reduced motion, nothing here applies and the page keeps its plain scroll.
// Explorations: ../explorations/screen-dive/ ("Dither fade", round 4).

const TUNING = {
	colorSplit: 0.6,
	glitch: 0.4,
	grain: 0.25,             // dot and dither size, 0 fine .. 1 chunky (kept fine, so it reads as grain rather than pixels)
	diveTall: 6.5,           // how far the picture stretches vertically as we go into the screen
	diveWide: 2.0,           // and how far it widens
	diveRush: 2.5,           // extra stretch towards the top and bottom edges
	maxDpr: 1.25,            // canvas pixels per CSS px: the effect is chunky, and its shader is costly
	phoneMaxDpr: 1.5,
};
const SHARP_FROM = 0.94;    // About has fully resolved (see the shader timeline): draw at full resolution from here
const SHOW_FROM = 0.06;      // below this the shader output equals the 3D frame, so the layer stays hidden
// the effect waits for the first share of the scroll (site-3d.js's transition value) and then plays over the rest, so
// it starts a little later while still ending exactly at the hand-off to About
const DELAY = 0.12;
const delayed = (t) => Math.min(1, Math.max(0, (t - DELAY) / (1 - DELAY)));

export function createDive({ renderer, stage, about }) {
	const canvas = renderer.domElement;
	const gl = renderer.getContext();

	let program, uniforms, textures, cheap;
	function build() {
		program = link(gl, VERTEX, FRAGMENT);
		if (program) {
			uniforms = Object.fromEntries(["uScene", "uAbout", "uRes", "uT", "uTime"].map((n) => [n, gl.getUniformLocation(program, n)]));
			textures = [makeTexture(gl), makeTexture(gl)];
			cheap = { buffer: gl.createFramebuffer(), texture: makeTexture(gl, gl.LINEAR), vao: gl.createVertexArray() };
		}
		renderer.resetState();
		return Boolean(program);
	}
	if (!build()) return null;

	const root = document.querySelector(".hk");          // the .dive rules live in the scoped page CSS
	const paper = document.createElement("canvas");      // snapshot of the About section
	let enabled = false, capturedKey = "", capturedSize = "", aboutStale = true, staleSince = 0;
	// sizes in pixels: the scene's own canvas, the cheap one the effect runs at, and full density once About has resolved
	let normal = [1, 1], low = [1, 1], high = [1, 1];
	const active = () => enabled;

	// the real section takes over once its top reaches the top of the screen, and keeps the screen until the visitor has
	// scrolled back up through most of its empty lead (--cpu-lead, plain charcoal in both the live section and the
	// snapshot), so a small scroll back up never swaps it for the shader frame and replays its intro
	const LEAVE_AT = 0.3;   // share of the window About's top may sit below the top of the screen before handing back
	function arrive() {
		const top = about.getBoundingClientRect().top;
		const held = about.classList.contains("is-arrived") && top < window.innerHeight * LEAVE_AT;
		about.classList.toggle("is-arrived", active() && (top <= 1 || held));
	}
	function apply() {
		root.classList.toggle("dive", active());
		arrive();
	}
	const repaint = () => { aboutStale = true; staleSince = performance.now(); };

	window.addEventListener("scroll", arrive, { passive: true });
	window.addEventListener("resize", arrive);
	const aboutWatcher = new ResizeObserver(repaint);
	aboutWatcher.observe(about);
	document.fonts.ready.then(repaint);
	document.fonts.addEventListener("loadingdone", repaint);
	// images still loading are missing from the snapshot: retake it as each one arrives
	const loading = [...about.querySelectorAll("img")].filter((img) => !img.complete);
	for (const img of loading) img.addEventListener("load", repaint);
	function removeListeners() {
		for (const img of loading) img.removeEventListener("load", repaint);
		window.removeEventListener("scroll", arrive);
		window.removeEventListener("resize", arrive);
		document.fonts.removeEventListener("loadingdone", repaint);
		aboutWatcher.disconnect();
		root.classList.remove("dive");
	}

	// shared with three.js, so anything its last draw left on has to be off, and its record of the state is reset after
	function begin(buffer, [width, height]) {
		gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
		for (const test of [gl.DEPTH_TEST, gl.STENCIL_TEST, gl.SCISSOR_TEST, gl.BLEND, gl.CULL_FACE]) gl.disable(test);
		gl.colorMask(true, true, true, true);
		gl.viewport(0, 0, width, height);
		gl.useProgram(program);
		gl.bindVertexArray(cheap.vao);
	}
	function snapshot() {
		// the copy shows About as it first appears (the processor's cover shut), whatever its state right now:
		// it can be retaken while the visitor is further down the page with the cover open
		about.classList.add("is-snapshot");
		paintSection(about, paper, high[0], high[1], stage.clientWidth);
		about.classList.remove("is-snapshot");
		upload(gl, 1, textures[1], paper);
		aboutStale = false;
	}
	function setCanvas([width, height]) {
		if (canvas.width !== width) canvas.width = width;
		if (canvas.height !== height) canvas.height = height;
	}
	apply();

	return {
		get active() { return active(); },
		/** Turn the transition on once the 3D scene is ready, or off if it goes away. */
		setEnabled(on) { enabled = on; apply(); },
		/** The WebGL context came back after a loss: everything on the GPU is gone. */
		restore() {
			capturedKey = capturedSize = "";
			repaint();
			return build();
		},
		/** Unmount: release the GPU memory. */
		dispose() {
			enabled = false;
			removeListeners();
			tinted.clear();
			for (const t of [...textures, cheap.texture]) gl.deleteTexture(t);
			gl.deleteFramebuffer(cheap.buffer);
			gl.deleteVertexArray(cheap.vao);
			gl.deleteProgram(program);
			paper.width = paper.height = 1;
		},
		/** Call after the scene's canvas has been sized. */
		resize() {
			normal = [canvas.width, canvas.height];
			const scale = Math.min(1, (stage.clientWidth < 700 ? TUNING.phoneMaxDpr : TUNING.maxDpr) * Math.max(1, stage.clientWidth) / canvas.width);
			low = normal.map((n) => Math.max(1, Math.round(n * scale)));
			// full screen resolution, for the snapshot and for the last stretch once About has resolved
			const full = window.devicePixelRatio || 1;
			high = [stage.clientWidth, stage.clientHeight].map((n) => Math.max(1, Math.round(n * full)));
			if (Math.abs(high[0] - normal[0]) < 3 && Math.abs(high[1] - normal[1]) < 3) high = normal;
			capturedKey = "";
			repaint();
		},
		/** Take the picture of About ahead of time, while nobody scrolls, so the transition does not stop to do it. */
		warm() {
			if (!active() || !aboutStale || performance.now() - staleSince < 400 || loading.some((img) => !img.complete)) return;
			snapshot();
			renderer.resetState();
		},
		/** Size the canvas for this point of the transition. Call before the scene draws. */
		fit(t) { setCanvas(active() && delayed(t) >= SHARP_FROM ? high : normal); },
		/** True when the stored 3D frame was not captured with this camera pose. */
		needsFrame(key) { return key !== capturedKey; },
		/** Copy the frame on the canvas. Call in the same task as the render that drew it. */
		capture(key) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, textures[0]);
			const size = `${canvas.width}x${canvas.height}`;
			if (size === capturedSize) gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, canvas.width, canvas.height);
			else gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, canvas.width, canvas.height, 0);
			gl.generateMipmap(gl.TEXTURE_2D);
			renderer.resetState();
			capturedSize = size;
			capturedKey = key;
		},
		/** t runs 0 (plain 3D frame) to 1 (About section). */
		draw(t, time) {
			t = delayed(t);
			if (!active() || t <= SHOW_FROM || capturedKey === "") return;
			if (aboutStale) snapshot();
			// The effect is chunky and costly, so it runs at a reduced resolution and is scaled up; once About has fully
			// resolved (the shader then shows only the snapshot) it draws straight to the canvas at full resolution, so
			// the last frame is as sharp as the live section that replaces it and the hand-off shows no change.
			const sharp = t >= SHARP_FROM;
			const size = sharp ? [canvas.width, canvas.height] : low;
			if (!sharp && cheap.size !== `${low}`) {
				gl.bindTexture(gl.TEXTURE_2D, cheap.texture);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, low[0], low[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
				gl.bindFramebuffer(gl.FRAMEBUFFER, cheap.buffer);
				gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cheap.texture, 0);
				cheap.size = `${low}`;
			}
			begin(sharp ? null : cheap.buffer, size);
			textures.forEach((tex, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindSampler(i, null); });
			gl.uniform1i(uniforms.uScene, 0);
			gl.uniform1i(uniforms.uAbout, 1);
			gl.uniform2f(uniforms.uRes, size[0], size[1]);
			gl.uniform1f(uniforms.uT, t);
			gl.uniform1f(uniforms.uTime, time);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			if (!sharp) {
				gl.bindFramebuffer(gl.READ_FRAMEBUFFER, cheap.buffer);
				gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
				gl.blitFramebuffer(0, 0, low[0], low[1], 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT, gl.LINEAR);
			}
			renderer.resetState();
		},
	};
}

/* ------------------------------------------------------------------ WebGL helpers */
function link(gl, vertex, fragment) {
	const program = gl.createProgram();
	for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
		const shader = gl.createShader(type);
		gl.shaderSource(shader, src);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.warn("Dive shader:", gl.getShaderInfoLog(shader));
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
	console.warn("Dive transition unavailable:", gl.getProgramInfoLog(program));
	return null;
}
function makeTexture(gl, filter = gl.LINEAR_MIPMAP_LINEAR) {
	const t = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, t);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	return t;
}
function upload(gl, unit, texture, image) {
	gl.activeTexture(gl.TEXTURE0 + unit);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
	gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
	gl.generateMipmap(gl.TEXTURE_2D);
}

/* ------------------------------------------------------------------ About snapshot */
// Boxes on the About board are rounded and some are filled with a plain top-to-bottom gradient (hackathon.css,
// "About"). Read both, so the copy matches: the radius from the top-left corner, the gradient's colour stops in order.
const COLOR = /rgba?\([^)]*\)/g;
// The stops of a plain top-to-bottom linear-gradient(): [colour, position 0..1]. Stops without a position are spread
// evenly between their neighbours, as in CSS. Null for anything else.
function readStops(image) {
	if (!image.startsWith("linear-gradient(") || image.includes("deg") || image.includes(" to ")) return null;
	const stops = [...image.matchAll(/(rgba?\([^)]*\))(?:\s+(-?[\d.]+)%)?/g)].map((m) => [m[1], m[2] === undefined ? null : m[2] / 100]);
	if (stops.length < 2) return null;
	stops[0][1] ??= 0;
	stops[stops.length - 1][1] ??= 1;
	for (let i = 1; i < stops.length; i++) {
		if (stops[i][1] !== null) continue;
		let j = i;
		while (stops[j][1] === null) j++;
		stops[i][1] = stops[i - 1][1] + (stops[j][1] - stops[i - 1][1]) / (j - i + 1);
	}
	return stops;
}
function boxFill(g, s, y, h) {
	const stops = readStops(s.backgroundImage);
	if (!stops) return null;
	const grad = g.createLinearGradient(0, y, 0, y + h);
	for (const [color, at] of stops) grad.addColorStop(Math.min(1, Math.max(0, at)), color);
	return grad;
}

// The fade over the section's top edge (.about-fade-top): a gradient of one colour under a grain, inside a gradient
// mask. The grain is left out; the gradient and the mask are multiplied into one.
function fadeFill(g, s, y, h) {
	const fill = readStops(s.backgroundImage.slice(s.backgroundImage.indexOf("linear-gradient(")));
	const mask = readStops(s.maskImage || s.webkitMaskImage || "");
	if (!fill || !mask) return null;
	const rgba = (c) => c.match(/[\d.]+/g).map(Number);
	const alphaAt = (stops, x) => {
		let i = 0;
		while (i < stops.length - 2 && x > stops[i + 1][1]) i++;
		const [[c0, x0], [c1, x1]] = [stops[i], stops[i + 1]];
		const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0 || 1)));
		return (rgba(c0)[3] ?? 1) * (1 - t) + (rgba(c1)[3] ?? 1) * t;
	};
	const [r, gr, b] = rgba(fill[0][0]);
	const grad = g.createLinearGradient(0, y, 0, y + h);
	for (let i = 0; i <= 24; i++) grad.addColorStop(i / 24, `rgba(${r},${gr},${b},${(alphaAt(fill, i / 24) * alphaAt(mask, i / 24)).toFixed(4)})`);
	return grad;
}

// The colour part of a CSS filter (saturate, hue-rotate, brightness), baked into a copy of the image. Worked out on the
// pixels rather than with the canvas filter property, which Safari does not have. Kept per image file.
const tinted = new Map();
function tint(img, filter) {
	const steps = [...filter.matchAll(/(saturate|hue-rotate|brightness)\((-?[\d.]+)(?:deg)?\)/g)];
	if (!steps.length) return img;
	const key = `${img.currentSrc || img.src} ${filter}`;
	if (tinted.has(key)) return tinted.get(key);
	let m = [1, 0, 0, 0, 1, 0, 0, 0, 1];
	const L = [0.213, 0.715, 0.072];
	for (const [, kind, amount] of steps) {
		const v = +amount, c = Math.cos(v * Math.PI / 180), n = Math.sin(v * Math.PI / 180);
		const S = [-0.213, -0.715, 0.928, 0.143, 0.14, -0.283, -0.787, 0.715, 0.072];     // the filter spec's sine terms
		const step = Array.from({ length: 9 }, (_, i) => {
			const row = Math.floor(i / 3), col = i % 3, one = row === col ? 1 : 0;
			if (kind === "brightness") return one * v;
			if (kind === "saturate") return L[col] + (one - L[col]) * v;
			return L[col] + (one - L[col]) * c + S[i] * n;
		});
		m = Array.from({ length: 9 }, (_, i) => [0, 1, 2].reduce((sum, k) => sum + step[Math.floor(i / 3) * 3 + k] * m[k * 3 + (i % 3)], 0));
	}
	const copy = document.createElement("canvas");
	copy.width = img.naturalWidth;
	copy.height = img.naturalHeight;
	const g = copy.getContext("2d", { willReadFrequently: true });
	g.drawImage(img, 0, 0, copy.width, copy.height);
	const data = g.getImageData(0, 0, copy.width, copy.height), p = data.data;       // clamps to 0..255 as it is written
	for (let i = 0; i < p.length; i += 4) {
		if (!p[i + 3]) continue;
		const r = p[i], gr = p[i + 1], b = p[i + 2];
		p[i] = m[0] * r + m[1] * gr + m[2] * b;
		p[i + 1] = m[3] * r + m[4] * gr + m[5] * b;
		p[i + 2] = m[6] * r + m[7] * gr + m[8] * b;
	}
	g.putImageData(data, 0, 0);
	tinted.set(key, copy);
	return copy;
}

// Shadows, read from the computed style: box-shadow ("rgba(...) 0px 12px 30px 0px" with "inset" on the inner ones)
// and drop-shadow() in a filter. Canvas shadows ignore the transform, so offsets and blur are scaled by hand; its
// shadowBlur and CSS blur both mean twice the standard deviation, so they carry over as they are.
function readShadows(value) {
	if (!value || value === "none") return [];
	return value.split(/,(?![^(]*\))/).map((part) => {
		const color = part.match(COLOR)?.[0] || "#000";
		const [dx = 0, dy = 0, blur = 0] = (part.replace(COLOR, "").match(/-?[\d.]+px/g) || []).map(parseFloat);
		return { color, dx, dy, blur, inset: /\binset\b/.test(part) };
	});
}
function setShadow(g, sh, scale) {
	g.shadowColor = sh.color; g.shadowOffsetX = sh.dx * scale; g.shadowOffsetY = sh.dy * scale; g.shadowBlur = sh.blur * scale;
}
const dropShadows = (filter) => [...(filter || "").matchAll(/drop-shadow\(([^()]*(?:\([^)]*\)[^()]*)*)\)/g)].flatMap((m) => readShadows(m[1]));

// drawImage stretches; an image with object-fit: cover is cropped to its box instead
function drawFitted(g, art, s, x, y, w, h) {
	const iw = art.naturalWidth || art.width, ih = art.naturalHeight || art.height;
	if (s.objectFit !== "cover") return g.drawImage(art, x, y, w, h);
	const k = Math.max(w / iw, h / ih), [px, py] = s.objectPosition.split(" ").map((v) => parseFloat(v) / 100);
	g.drawImage(art, (iw - w / k) * px, (ih - h / k) * py, w / k, h / k, x, y, w, h);
}

// A shader cannot read live page text, so redraw the section from its own layout: boxes first, then each word
// where the browser put it. Handles text, backgrounds, borders, underlines, canvases and images (SVG files included; not inline SVG).
function paintSection(section, paper, width, height, cssWidth) {
	paper.width = width;
	paper.height = height;
	const g = paper.getContext("2d");
	const origin = section.getBoundingClientRect();
	g.fillStyle = "#151314";
	g.fillRect(0, 0, width, height);
	const scale = width / Math.max(1, cssWidth);
	g.setTransform(scale, 0, 0, scale, 0, 0);

	const visibleColor = (c) => c && c !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(c);
	for (const el of [section, ...section.querySelectorAll("*")]) {
		const s = getComputedStyle(el);
		for (const r of el.getClientRects()) {
			const x = r.left - origin.left, y = r.top - origin.top;
			const radius = Math.min(parseFloat(s.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
			const gradient = el.matches(".about-fade-top") ? fadeFill(g, s, y, r.height) : boxFill(g, s, y, r.height);
			const shadows = readShadows(s.boxShadow);
			if (gradient || visibleColor(s.backgroundColor)) {
				g.fillStyle = gradient || s.backgroundColor;
				// outer shadows first, cast by the box's own fill
				for (const sh of shadows.filter((sh) => !sh.inset)) {
					g.save(); setShadow(g, sh, scale);
					g.beginPath(); g.roundRect(x, y, r.width, r.height, radius); g.fill();
					g.restore();
				}
				g.beginPath(); g.roundRect(x, y, r.width, r.height, radius); g.fill();
			}
			// inner shadows: a frame round the box, outside the clip, so only its shadow falls inside
			for (const sh of shadows.filter((sh) => sh.inset)) {
				g.save();
				g.beginPath(); g.roundRect(x, y, r.width, r.height, radius); g.clip();
				setShadow(g, sh, scale); g.fillStyle = "#000";
				const m = sh.blur * 2 + Math.abs(sh.dx) + Math.abs(sh.dy) + 50;
				g.beginPath(); g.rect(x - m, y - m, r.width + 2 * m, r.height + 2 * m); g.roundRect(x, y, r.width, r.height, radius);
				g.fill("evenodd");
				g.restore();
			}
			if (el instanceof HTMLCanvasElement && el.width && el.height) g.drawImage(el, x, y, r.width, r.height);
			if (el instanceof HTMLImageElement && el.complete && el.naturalWidth && s.visibility !== "hidden" && +s.opacity > 0) {
				// crop to the nearest clipping box, as the page does (the CPU traces run past the bay)
				g.save();
				for (let box = el.parentElement; box && box !== section.parentElement; box = box.parentElement) {
					if (getComputedStyle(box).overflow === "visible") continue;
					const c = box.getBoundingClientRect();
					g.beginPath(); g.rect(c.left - origin.left, c.top - origin.top, c.width, c.height); g.clip();
					break;
				}
				g.globalAlpha = +s.opacity;
				const art = tint(el, s.filter);
				if (s.scale === "1 -1") { g.translate(0, 2 * y + r.height); g.scale(1, -1); }       // the mirrored copies
				const drops = dropShadows(s.filter);
				for (const sh of drops) { g.save(); setShadow(g, sh, scale); g.drawImage(art, x, y, r.width, r.height); g.restore(); }
				if (!drops.length) drawFitted(g, art, s, x, y, r.width, r.height);
				g.restore();
			}
			// a rounded box with one border all round: stroke it on the curve
			const bw = parseFloat(s.borderTopWidth);
			if (radius && bw && visibleColor(s.borderTopColor) && ["Right", "Bottom", "Left"].every((d) => s[`border${d}Width`] === s.borderTopWidth && s[`border${d}Color`] === s.borderTopColor)) {
				g.strokeStyle = s.borderTopColor; g.lineWidth = bw;
				g.beginPath(); g.roundRect(x + bw / 2, y + bw / 2, r.width - bw, r.height - bw, Math.max(0, radius - bw / 2)); g.stroke();
				continue;
			}
			for (const side of ["Top", "Right", "Bottom", "Left"]) {
				const w = parseFloat(s[`border${side}Width`]);
				if (!w || !visibleColor(s[`border${side}Color`])) continue;
				g.fillStyle = s[`border${side}Color`];
				if (side === "Top") g.fillRect(x, y, r.width, w);
				else if (side === "Bottom") g.fillRect(x, y + r.height - w, r.width, w);
				else if (side === "Left") g.fillRect(x, y, w, r.height);
				else g.fillRect(x + r.width - w, y, w, r.height);
			}
		}
	}

	const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
	const range = document.createRange();
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const el = node.parentElement, s = getComputedStyle(el);
		if (s.visibility === "hidden" || !node.textContent.trim()) continue;
		g.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
		if ("letterSpacing" in g) g.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
		g.fillStyle = s.color;
		const size = parseFloat(s.fontSize);
		const underlined = s.textDecorationLine.includes("underline");
		const lines = new Map();
		for (const match of node.textContent.matchAll(/\S+/g)) {
			range.setStart(node, match.index);
			range.setEnd(node, match.index + match[0].length);
			let pieces = [[match[0], range.getClientRects()[0]]];
			if (range.getClientRects().length > 1) {           // a word broken across lines: place it letter by letter
				pieces = [...match[0]].map((ch, i) => {
					range.setStart(node, match.index + i);
					range.setEnd(node, match.index + i + 1);
					return [ch, range.getClientRects()[0]];
				});
			}
			for (let [text, r] of pieces) {
				if (!r) continue;
				if (s.textTransform === "uppercase") text = text.toUpperCase();
				else if (s.textTransform === "lowercase") text = text.toLowerCase();
				const m = g.measureText(text);
				const ascent = m.fontBoundingBoxAscent ?? size * 0.8, descent = m.fontBoundingBoxDescent ?? size * 0.2;
				const x = r.left - origin.left;
				const baseline = r.top - origin.top + (r.height - ascent - descent) / 2 + ascent;
				g.fillText(text, x, baseline);
				if (underlined) {
					const key = Math.round(baseline);
					const span = lines.get(key) || [x, x + r.width];
					lines.set(key, [Math.min(span[0], x), Math.max(span[1], x + r.width)]);
				}
			}
		}
		const offset = parseFloat(s.textUnderlineOffset) || size * 0.12;
		for (const [baseline, [from, to]] of lines) g.fillRect(from, baseline + offset, to - from, Math.max(1, size / 16));
	}
}

/* ------------------------------------------------------------------ shaders */
const VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

// Timeline (uT): 0.08 dots appear, 0.26-0.49 the picture folds into the red beam, 0.55-0.69 the beam dithers out,
// 0.58-0.94 About dithers in and sharpens. Everything is a function of uT, so scrolling back replays it.
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uScene, uAbout;
uniform vec2 uRes;
uniform float uT, uTime;
out vec4 O;
const float SPLIT = ${TUNING.colorSplit.toFixed(3)}, GLITCH = ${TUNING.glitch.toFixed(3)}, GRAIN = ${TUNING.grain.toFixed(3)};
const float DIVE_TALL = ${TUNING.diveTall.toFixed(3)}, DIVE_WIDE = ${TUNING.diveWide.toFixed(3)}, DIVE_RUSH = ${TUNING.diveRush.toFixed(3)};
const vec3 INK = vec3(.082, .075, .078);   // the page's --screen charcoal
const vec3 AMBER = vec3(1.0, .64, .24);

float sat(float x){ return clamp(x, 0.0, 1.0); }
float ss(float a, float b, float x){ return smoothstep(a, b, x); }
float bell(float x, float c, float w){ float d = (x - c) / w; return exp(-d * d * 2.5); }
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float aspect(){ return uRes.x / uRes.y; }
vec3 sceneLod(vec2 p, float lod){ return textureLod(uScene, vec2(p.x, 1.0 - p.y), lod).rgb; }   // copied from the canvas, so it is bottom up
vec3 scene(vec2 p){ return sceneLod(p, 0.0); }
vec3 dest(vec2 p){ return textureLod(uAbout, p, 0.0).rgb; }

/* square phosphor dots; 'cells' counts dots down the screen height */
float boxMask(vec2 f, float half_, float soft){
	vec2 q = abs(f) - half_ + .12;
	float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - .12;
	return 1.0 - ss(-soft, soft, d);
}
vec3 phosphor(vec3 c){
	c *= mix(.42, 1.0, ss(.22, .55, max(c.r, max(c.g, c.b))));
	return c * 1.18 + max(c - .28, 0.0) * 1.05 + AMBER * .018;
}
vec3 matrix(vec2 q, float cells){
	vec2 asp = vec2(aspect(), 1.0);
	vec2 g = (q - .5) * asp * cells, id = floor(g), f = fract(g) - .5;
	vec3 c = sceneLod((id + .5) / cells / asp + .5, max(0.0, log2(uRes.y / cells) - 1.2));
	return INK * .55 + boxMask(f, .39, cells / uRes.y) * phosphor(c);
}
float coarseCells(){ return mix(130.0, 50.0, GRAIN); }

/* sync is lost and we fall into the screen: the picture stretches out from the middle of the glass
   while the window onto it shrinks to a red beam */
vec3 folded(vec2 p, float t){
	float coarse = coarseCells();
	float tick = floor(t * 32.0) + floor(uTime * 3.0) * step(.15, t);
	vec3 col = INK * .45;
	float fold = ss(.26, .49, t);
	float e = ss(.16, .34, t);
	float cells = exp(mix(log(240.0), log(coarse), ss(.1, .38, t)));
	float pinch = 1.0 - ss(.47, .55, t) * .62;
	float row = floor(p.y * 38.0), h = hash(vec2(row, tick));
	float dx = (hash(vec2(row, tick + 3.0)) - .5) * e * GLITCH * (step(.76, h) * .2 + .012);
	float plunge = ss(.2, .47, t);               // leads the window, so we are moving in before it closes
	for (int ch = 0; ch < 3; ch++){
		float o = float(ch) - 1.0;
		float open = max(.006, 1.0 - pow(sat(fold * (1.0 + o * SPLIT * .16)), .8));
		vec2 slip = vec2(dx + o * SPLIT * e * .009, -o * SPLIT * sin(fold * 3.14159) * .018);
		// the window: only this shrinks
		vec2 window_ = vec2(.5 + (p.x - .5) / pinch, .5 + (p.y - .5) / open) + vec2(slip.x, slip.y / open);
		if (window_.x >= 0.0 && window_.x <= 1.0 && window_.y >= 0.0 && window_.y <= 1.0){
			// the picture behind it: magnified from the centre of the glass, mostly upwards and downwards,
			// faster towards the edges, each colour channel by a slightly different amount
			vec2 d = p - .5 + slip;
			float wide = exp(log(DIVE_WIDE) * plunge);
			float tall = exp(log(DIVE_TALL) * plunge) * (1.0 + o * SPLIT * .045 * plunge);
			vec2 q = .5 + vec2(d.x / wide, d.y / (tall * (1.0 + DIVE_RUSH * plunge * abs(d.y))));
			vec3 c = mix(scene(q), matrix(q, cells), ss(.08, .27, t));
			// as the window becomes a slit, the beam takes its fine grain from the whole frame
			float ember = ss(.8, .98, fold);
			float grainR = ember > 0.0 ? mix(c.r, matrix(window_, cells).r, ember) : c.r;
			col[ch] = mix(c[ch] * (1.0 + fold * fold * .8), AMBER[ch] * (.25 + grainR * .85), ss(.6, 1.0, fold));
		}
	}
	float line = ss(.4, .49, t);
	if (line > 0.0){
		float w = mix(.8, .3, ss(.47, .55, t));
		float n = coarse * 1.6;                      // beads across the width
		for (int ch = 0; ch < 3; ch++){
			float o = float(ch) - 1.0;
			float x = p.x + o * SPLIT * .012;
			float id = floor(x * n), fx = fract(x * n) - .5;
			float dy = (p.y - .5) * n / aspect();
			float bright = .35 + .65 * hash(vec2(id, tick));
			float bead = boxMask(vec2(fx, dy), .4, 1.5 * n / uRes.x);
			float span = ss(w * .5, w * .5 - .12, abs(x - .5));
			col[ch] += (bead * bright + exp(-abs(dy) * .75) * .35) * span * line * mix(AMBER, vec3(1.0, .93, .82), bright)[ch];
		}
	}
	return col;
}

float bayer2(vec2 a){ a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }
float bayer8(vec2 a){ return bayer2(a * .25) * .0625 + bayer2(a * .5) * .25 + bayer2(a); }
float threshold(vec2 cell){ return bayer8(mod(cell, 8.0)) + .5 / 64.0; }

vec3 finish(vec3 col, vec2 p){
	float t = uT;
	float scan = ss(.14, .34, t) * (1.0 - ss(.72, .94, t));
	col *= 1.0 - scan * .16 * (.5 + .5 * sin(p.y * 270.0 * 6.2831));
	col += (hash(gl_FragCoord.xy + fract(uTime) * 91.7) - .5) * .05 * scan;
	col = mix(scene(p), col, ss(0.0, .05, t));       // exact 3D frame at the start
	return mix(col, dest(p), ss(.955, .998, t));     // exact About section at the end
}

void main(){
	vec2 p = vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y);
	float t = uT;
	if (t <= .535){ O = vec4(finish(folded(p, t), p), 1.0); return; }

	// dither cells are whole screen pixels, so the pattern stays crisp
	float coarsePx = max(2.0, floor(uRes.x / min(mix(340.0, 130.0, GRAIN), uRes.x / 3.5) + .5));
	float px = t < .755 ? coarsePx : t < .81 ? max(2.0, floor(coarsePx * .65 + .5)) : max(1.0, floor(coarsePx * .4 + .5));
	vec2 frag = p * uRes;

	// glitch: one main burst while the page appears, one short hiccup before it settles
	float g = bell(t, .675, .075) + .65 * bell(t, .795, .02);
	float tick = floor(t * 36.0) + floor(uTime * 3.0) * step(.12, g);
	vec2 cell0 = floor(frag / px);
	float bandH = exp2(floor(hash(vec2(tick, 4.0)) * 3.0)) * 2.0;
	float band = floor(cell0.y / bandH), h = hash(vec2(band, tick));
	float shift = floor((hash(vec2(band, tick + 9.0)) - .5) * g * GLITCH * (step(.76, h) * 52.0 + 2.0) + .5);
	float chroma = floor(SPLIT * g * (1.2 + 3.5 * step(.8, h)) + .4);
	vec2 patchId = floor(cell0 / vec2(26.0, 10.0));
	float chunky = step(1.0 - g * GLITCH * .16, hash(patchId + tick * 1.7));
	chroma *= 1.0 - chunky;
	px *= 1.0 + chunky;

	float leave = ss(.545, .685, t);     // the beam dithers out
	float arrive = ss(.575, .85, t);     // the page dithers in
	vec3 col = mix(INK * .45, INK, ss(.58, .86, t));
	vec3 beamNow = leave < 1.0 ? folded(p, .535) : vec3(0.0);

	for (int ch = 0; ch < 3; ch++){
		float k = float(ch) - 1.0;
		vec2 f = frag + vec2((shift - k * chroma) * px, 0.0);
		vec2 cell = floor(f / px);
		vec2 q = (cell + .5) * px / uRes;
		float th = threshold(cell + vec2(k * chroma, 0.0));

		// the red beam blooms into a cloud of dots that thins to nothing
		if (leave < 1.0){
			float beam = folded(q, .535)[ch] - INK[ch] * .45;
			float reach = .012 + leave * .2;
			float span = ss(.2 + leave * .34, .06, abs(q.x - .5));
			float cloud = exp(-abs(q.y - .5) / reach) * span * ss(0.0, .16, leave) * (1.0 - leave * .55);
			vec3 red = vec3(.96, .25, .1);
			float tone = max(beam, 0.0) + cloud * red[ch] * .85;
			float dithered = floor(tone * 3.0 + th) / 3.0;
			float alive = step(leave * 1.08 - .04, threshold(cell.yx + vec2(3.0, 5.0)) * .75 + hash(cell) * .25);
			col[ch] += mix(max(beamNow[ch] - INK[ch] * .45, 0.0), dithered * alive, ss(.535, .57, t));
		}

		// the About section: one-bit dither first, then finer cells and full tone
		if (arrive > 0.0){
			vec3 ink = max(textureLod(uAbout, q, max(0.0, log2(px) - .6)).rgb - INK, 0.0);
			float lum = dot(ink, vec3(.35, .5, .15));
			float v = pow(sat(lum / .66), .7);
			vec3 full = ink * min(.72 / max(lum, .001), 6.0);      // glyph colour at full coverage
			float late = hash(floor(cell / vec2(40.0, 14.0)) + 21.0);
			float fade = sat(arrive * 1.55 - late * .55);
			float oneBit = step(th, v * fade * 1.12) * min(full[ch], 1.0);
			col[ch] += mix(oneBit, ink[ch] * ss(0.0, 1.0, fade), ss(.77, .87, t));
		}

		// static the page condenses out of, carrying the beam's red
		float field = bell(t, .66, .075) * ss(.575, .625, t);
		float density = field * (.1 + .26 * hash(floor(cell / vec2(32.0, 5.0)) + floor(t * 20.0)));
		vec3 ember = vec3(.5, .17, .07);
		col[ch] += step(th, density) * ember[ch] * (.55 + .45 * step(.86, hash(cell + tick)));
	}
	// a few bright dashes ride the torn bands
	float dash = step(.93, h) * step(.62, hash(vec2(floor(cell0.x / 6.0), band + tick))) * step(mod(cell0.y, bandH), .5);
	col += dash * g * GLITCH * AMBER * .7;
	// fine film grain over the page as it condenses, like the grain on the site's textures, fading out as it settles
	float filmGrain = (hash(frag + floor(uTime * 24.0) * 17.3) - .5) * .09 * arrive * (1.0 - ss(.82, .95, t));
	col += filmGrain;
	col = mix(col, dest(p), ss(.845, .94, t));
	O = vec4(finish(col, p), 1.0);
}`;
