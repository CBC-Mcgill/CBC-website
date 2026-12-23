// CBC hero: a painterly 3D room. The terminal is assets/cbc-terminal.glb; the room around it (desk, round window,
// distant city, props) is hero-room.js with assets/hero-room/room.glb.
// Load: the scene fills the screen under the site header from the first frame.
// Scroll: the camera then orbits round until it is square to the terminal (the scene stays put), dives into the screen,
// then the "Dither fade" transition (dive.js) hands off to About. Without it, .screen-fill fades across instead.
// Painterly look = brush-stroke albedo breakup + soft rim light on every material, then a warm grade + film grain.
import * as THREE from "../vendor/three/three.module.min.js";
import { GLTFLoader } from "../vendor/three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "../vendor/three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "../vendor/meshoptimizer/meshopt_decoder.js";
import { createDive } from "./dive.js?v=12";
import { makeRoom, REF as ROOM_REF } from "./hero-room.js?v=62";

let root = null;                                 // page wrapper: scoped CSS plus the scroll-ready / dive classes
let journey = null;
let stage = null;
let canvas = null;
let renderer = null;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => v * v * (3 - 2 * v);
const smoothRange = (v, a, b) => ease(clamp((v - a) / (b - a)));
const RAD = Math.PI / 180;
const ASSET_V = "27";                            // bump after re-exporting cbc-terminal.glb (busts the browser cache)
const ROOM_TEX_V = "5";                          // bump after changing the room textures in assets/hero-room/textures
const DECAL_RECT = [-0.15, 0.05, -0.03, 0.152];     // world z0, y0, z1, y1 on the right flank (x > 0)
const STRIPE_RECT = [-0.15, 0.007, 0.15, 0.026];      // world x0, y0, x1, y1 on the front lip under the keys (z > 0.08)
let weatherTex = null;
const artLoads = [];                             // the SVG art drawn into canvas textures; the scene waits for it before it shows
const TERM_FRAME = new THREE.Matrix4();          // world -> the terminal's original pose (see the room's Terminal_Anchor)
const DEBUG_NOPOST = new URLSearchParams(location.search).has("nopost");   // ?nopost = skip the paint filter (perf check)
// ?pose=ref holds the camera at the painting's own viewpoint, to compare the model against it
const REF_POSE = new URLSearchParams(location.search).get("pose") === "ref";
// ?still=1.25&overscan=1.2 is for capturing the loading pictures (scripts/hero-stills.mjs): the opening frame composed
// for a stage of that aspect ratio, whatever the canvas's own shape, with that much more of the scene all round, and
// the screen's animation held at its first frame.
const params = new URLSearchParams(location.search);
const STILL = Number(params.get("still")) || 0;
const OVERSCAN = Number(params.get("overscan")) || 1;
// Render budget: the hero renders at the screen's own density (up to 2x), so edges, keycap legends and the screen's type
// stay crisp instead of being scaled up.
const QUALITY = {
	output: 2,         // most canvas pixels per CSS px
	maxPixels: 5e6,
	samples: 4,        // antialiasing on the 3D pass
	idleMs: 48,        // while nobody scrolls, redraw about 20 times a second (the screen's own pace)
};

/* ------------------------------------------------------------------ tuning */
const POSE = {
	fov: 24,
	// The room opens on the painting's own viewpoint (hero-room.js REF): square to the window, 5.5° down, 1.44 m back
	// on a 16:9 screen (wider or narrower screens pull back just enough to keep the same picture in frame). The scroll
	// then aims and dollies into the screen.
	startElev: 5.5 * RAD,
	startWidth: 2 * 1.44 * Math.tan(12 * RAD) * 16 / 9,      // metres across the viewport at the start (desktop)
	startWidthMobile: 0.5,
	startHeight: 2 * 1.44 * Math.tan(12 * RAD),              // and at least this much of the scene top to bottom
	mobileDrop: [-0.05, 0.08], // portrait: the desk's offset down, as a share of the frame height: framed, then full screen
	startTarget: [0.01, 0.2, -0.03],
	fillOverscan: 0.9,
	diveMinScreenShare: 0.5,    // with the dive: never end closer than this share of the glass width (keeps the wordmark on phones)
};
// Scroll positions. "plain" is the fallback, in shares of the journey (0..1). "dive" is in svh scrolled
// (100 = one screen), so each stretch can be retimed without moving the others.
const PATH = {
	plain: { aim: [0.1, 0.74], dolly: (p) => smoothRange(p, 0.3, 0.92), labels: [0.015, 0.22] },
	dive: {
		length: 228,                  // total scroll; dive.css takes the journey height from this
		aim: [10, 95], labels: [1.5, 22],
		// [scroll, zoom]: move in, ease to a slow creep as the first dots show (about 127), then accelerate
		// through the break up. The last stop must come before the shader reaches 0.5 (about 187), where it
		// holds the final frame.
		dolly: (s) => glide(s, [[28, 0], [75, 0.2], [130, 0.27], [160, 0.62], [185, 1]]),
		// [scroll, shader time]: tease and break up up to the red beam (0.535), then resolve all the way. About opens
		// still (the processor's cover is closed and nothing on it moves), so the shader's last frame, a copy of the
		// section, matches the live section and the hand-off at the end of the journey is seamless.
		// The last stretch is kept short: the frame is pinned while About resolves, so a long one reads as the scroll
		// stalling before the section starts to move.
		transition: [[115, 0], [192.5, 0.535], [228, 0.98]],
	},
};

// straight lines through [x, y] stops, held flat outside them
function along(x, stops) {
	let i = 0;
	while (i < stops.length - 2 && x > stops[i + 1][0]) i++;
	const [x0, y0] = stops[i], [x1, y1] = stops[i + 1];
	return y0 + (y1 - y0) * clamp((x - x0) / (x1 - x0));
}

// smooth curve through [x, y] stops that never overshoots or reverses (monotone cubic), at rest at both ends
function glide(x, stops) {
	if (x <= stops[0][0]) return stops[0][1];
	if (x >= stops[stops.length - 1][0]) return stops[stops.length - 1][1];
	const secant = (i) => (stops[i + 1][1] - stops[i][1]) / (stops[i + 1][0] - stops[i][0]);
	const slope = (i) => (i === 0 || i === stops.length - 1 ? 0 : 2 / (1 / secant(i - 1) + 1 / secant(i)));
	let i = 0;
	while (x > stops[i + 1][0]) i++;
	const h = stops[i + 1][0] - stops[i][0], t = (x - stops[i][0]) / h, t2 = t * t, t3 = t2 * t;
	return (2 * t3 - 3 * t2 + 1) * stops[i][1] + (t3 - 2 * t2 + t) * h * slope(i)
		+ (-2 * t3 + 3 * t2) * stops[i + 1][1] + (t3 - t2) * h * slope(i + 1);
}
// The terminal's skin, "Overgrown": aged cream shell, olive-brown trim, moss on the tops, light rust, a peeling
// inventory label. Weathering is 2D only (textures in the shader and canvases), no new geometry. The grime is the
// sections' own ram/grime.webp, laid hard-light over the paint as it is on the RAM sticks; the label carries their moss.
// A strong warm rim stands in for the sun glowing through the shell's thin edges.
const SKIN = {
	rim: "#ffc888", rimAmt: 0.42,
	weather: { grime: 0.85, moss: 0.95, mossBase: 0.9, rust: 0.35, mossA: "#4a5420", mossB: "#7d7838", rustColor: "#7a3d1c" },
	badge: ["#d8c592", "#8a7346"], keyDirt: 0.6,
};
const WARMTH = 0.12;             // how much of the warm colour grade reaches the picture
const COLORS = {
	orange: "#cdbd98", orangeEdge: "#e4d6b4", plum: "#3a3122", lid: "#3b3223", bezel: "#2a251d",
	cream: "#e3d8bd", keyOrange: "#b5543a", keyPlum: "#3e3a2b", knob: "#1b1a17",
	amber: "#ffb347",
};

/* ------------------------------------------------------------------ stage */
// The stage is pinned under the sticky site header and fills the rest of the screen from the first frame.
// `stuck` is the distance from the top of the screen where it pins (the header height).
const frame = { stuck: 0 };
// layout reads, only when the layout changes
function measureFrame() {
	frame.stuck = parseFloat(getComputedStyle(stage).top) || 0;
}

/* ------------------------------------------------------------------ renderer */
export function mount() {
	root = document.querySelector(".hk");
	journey = document.querySelector(".journey");
	stage = document.querySelector(".stage");
	canvas = document.querySelector(".terminal-3d");
	weatherTex = null;
	artLoads.length = 0;
	TERM_FRAME.identity();
	try {
		renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
	} catch (e) {
		console.warn("WebGL unavailable, keeping the painted scene.", e);
		return () => {};
	}
	return init();
}

function outputRatio(width, height) {
	const density = Math.min(devicePixelRatio, QUALITY.output);
	if (STILL) return density;
	return Math.min(density, Math.sqrt(QUALITY.maxPixels / (width * height)));
}

function keepReaderInPlace(changeLayout) {
	const sections = [...root.querySelectorAll("section")].map((section) => section.querySelector(".about-body") ?? section);
	const isPastHero = sections[0].getBoundingClientRect().top < 1;
	const reading = sections.find((section) => section.getBoundingClientRect().bottom > frame.stuck);
	if (!isPastHero || !reading) {
		changeLayout();
		window.scrollTo({ top: 0, behavior: "instant" });
		return;
	}
	const before = reading.getBoundingClientRect().top;
	changeLayout();
	const moved = reading.getBoundingClientRect().top - before;
	window.scrollBy({ top: moved, behavior: "instant" });
}

function init() {
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.AgXToneMapping;          // filmic highlights: the window stays bright without washing out
	renderer.toneMappingExposure = 1.3;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;        // filtered PCF at 2K: soft, stable edges (VSM blurred into blotchy bands)
	renderer.shadowMap.autoUpdate = false;               // nothing in the scene moves: shadows are drawn once

	const scene = new THREE.Scene();
	scene.background = roomSky();
	scene.backgroundIntensity = 1.7;            // AgX dims white; this keeps the sky in the window high-key
	const lightEnvironment = () => {
		scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
	};
	lightEnvironment();
	scene.environmentIntensity = 0.2;              // enough for a crisp highlight on edges and glazes; the sun does the lighting

	const camera = new THREE.PerspectiveCamera(POSE.fov, 1, 0.005, 60);
	const brush = brushTexture();
	const screen = makeScreen();
	const post = makePost();
	const state = { loaded: false, ready: false, lost: false, journeyOn: false, gone: false };      // gone: unmounted, so a late model load does nothing
	root.style.setProperty("--dive-length", `${PATH.dive.length}svh`);
	let dive = createDive({ renderer, stage, about: document.getElementById("about") });

	const lights = roomLights();
	scene.add(...lights);
	const room = makeRoom(loadModel, (url) => new THREE.TextureLoader().loadAsync(url));
	scene.add(room.group);

	// the terminal alone, cut out of the earlier desk scene
	const nextFrame = () => new Promise((done) => { requestAnimationFrame(done); });
	Promise.all([loadModel(`/hackathon-3d/assets/cbc-terminal.glb?v=${ASSET_V}`), room.ready, roomTextures()]).then(async ([gltf, pose, roomTex]) => {
		if (state.gone) return;
		const model = gltf.scene;
		const term = model.getObjectByName("Terminal");
		if (pose) {
			// the terminal's paint (brush, grime, moss, the front stripe and side label) is projected in world space and
			// was laid out for the terminal standing square at its original spot: TERM_FRAME maps the moved terminal back
			// there, so its textures look exactly as before however it is turned on the desk
			model.updateMatrixWorld(true);
			const home = term.matrixWorld.clone();
			pose.decompose(term.position, term.quaternion, term.scale);
			model.updateMatrixWorld(true);
			TERM_FRAME.copy(home).multiply(term.matrixWorld.clone().invert());
		}
		dressRoom(room.group, brush, roomTex);
		const mats = makeMaterials(brush, screen, model);
		model.traverse((o) => {
			if (!o.isMesh) return;
			o.castShadow = true;
			o.receiveShadow = true;
			const owner = ownerName(o);
			o.material = mats.byObject[owner] || mats.byMaterial[o.material.name] || mats.generic(o.material);
		});
		scene.add(model);
		model.updateMatrixWorld(true);
		renderer.shadowMap.needsUpdate = true;

		// terminal contact shadow rides with the terminal
		const tb = new THREE.Box3().setFromObject(term);
		term.add(contactShadow(tb.max.x - tb.min.x, tb.max.z - tb.min.z));

		// camera path anchors: the glass centre and its normal
		const glass = model.getObjectByName("Screen_Main");
		const sBox = new THREE.Box3().setFromObject(glass);
		// size measured in the terminal's own frame, so a terminal turned on the desk still fills the frame exactly
		if (!glass.geometry.boundingBox) glass.geometry.computeBoundingBox();
		const toTerm = new THREE.Matrix4().copy(term.matrixWorld).invert().multiply(glass.matrixWorld);
		const sSize = glass.geometry.boundingBox.clone().applyMatrix4(toTerm).getSize(new THREE.Vector3());
		state.screenCentre = sBox.getCenter(new THREE.Vector3());
		state.screenBox = sBox;
		state.screenW = sSize.x;
		state.screenH = Math.hypot(sSize.y, sSize.z);
		const nAttr = glass.geometry.attributes.normal, n = new THREE.Vector3();
		for (let i = 0; i < nAttr.count; i++) n.add(new THREE.Vector3().fromBufferAttribute(nAttr, i));
		state.normal = n.transformDirection(glass.matrixWorld).normalize();

		screen.setAspect(state.screenW / state.screenH);
		// get the GPU ready behind the still, off the main thread where the browser can: compile the shaders in the
		// background, then upload one texture a frame, so the page keeps scrolling smoothly until the scene appears
		await Promise.all([room.outside, ...artLoads]);
		if (state.gone) return;
		renderer.setRenderTarget(post.target);          // the shaders depend on where they draw to
		const compiled = renderer.compileAsync(scene, camera);
		renderer.setRenderTarget(null);
		await compiled;
		screen.tick(renderer, 0);
		for (const t of texturesIn(scene)) {
			if (state.gone) return;
			renderer.initTexture(t);
			await nextFrame();
		}
		if (state.gone) return;

		state.loaded = true;
		if (!state.lost) showScene();
	}).catch((err) => {
		// either model missing: keep the still, and the page scrolls straight on to About
		if (state.gone) return;
		console.warn("Could not load the 3D scene; keeping the painted one.", err);
	});

	function showScene() {
		state.ready = true;
		stage.classList.add("has-3d");
		resize();
		openJourney();
	}

	function openJourney() {
		const isAtTop = window.scrollY <= 1;
		if (!state.ready || state.journeyOn || reducedMotion.matches || !isAtTop) return;
		state.journeyOn = true;
		root.classList.add("scroll-ready");
		dive?.setEnabled(true);
		resize();
	}

	function closeJourney() {
		if (!state.journeyOn) return;
		state.journeyOn = false;
		keepReaderInPlace(() => {
			root.classList.remove("scroll-ready");
			dive?.setEnabled(false);
		});
		resize();
	}

	function onContextLost() {
		if (state.gone) return;
		state.lost = true;
		state.ready = false;
		stage.classList.remove("has-3d");
		closeJourney();
	}

	function onContextRestored() {
		if (state.gone) return;
		state.lost = false;
		lightEnvironment();
		renderer.shadowMap.needsUpdate = true;
		if (dive && !dive.restore()) { dive.dispose(); dive = null; }
		if (state.loaded) showScene();
	}
	canvas.addEventListener("webglcontextlost", onContextLost);
	canvas.addEventListener("webglcontextrestored", onContextRestored);

	/* ---------------- layout + scroll */
	let W = 1, H = 1;
	function resize() {
		measureFrame();
		W = stage.clientWidth; H = stage.clientHeight;
		renderer.setPixelRatio(outputRatio(W, H));
		renderer.setSize(W, H, false);
		post.setSize(canvas.width, canvas.height);
		dive?.resize();
		draw();
	}
	function progress() {
		if (!state.journeyOn) return 0;
		const distance = Math.max(1, journey.offsetHeight - H);
		return clamp((frame.stuck - journey.getBoundingClientRect().top) / distance);
	}

	function draw() {
		if (!state.ready) return;
		const p = progress();
		const diving = Boolean(dive?.active);
		const path = diving ? PATH.dive : PATH.plain;
		const at = diving ? p * path.length : p;                      // in the units of the path
		const aim = smoothRange(at, ...path.aim);
		const dolly = path.dolly(at);
		const transition = diving ? along(at, path.transition) : 0;
		dive?.fit(transition);

		camera.aspect = W / H;
		const vfov = camera.fov * RAD, hfov = 2 * Math.atan(Math.tan(vfov / 2) * (STILL || camera.aspect));
		const width = W < 700 ? POSE.startWidthMobile : POSE.startWidth;
		const d0 = Math.max(width / 2 / Math.tan(hfov / 2), POSE.startHeight / 2 / Math.tan(vfov / 2));
		const fillDistance = Math.min(state.screenW / 2 / Math.tan(hfov / 2), state.screenH / 2 / Math.tan(vfov / 2)) * POSE.fillOverscan;
		const d1 = diving ? Math.max(fillDistance, state.screenW * POSE.diveMinScreenShare / 2 / Math.tan(hfov / 2)) : fillDistance;
		const target = new THREE.Vector3(...POSE.startTarget).lerp(state.screenCentre, aim);
		const look = new THREE.Vector3(0, Math.sin(POSE.startElev), Math.cos(POSE.startElev)).lerp(state.normal, aim).normalize();
		camera.position.copy(target).addScaledVector(look, d0 * Math.pow(d1 / d0, dolly));
		camera.lookAt(target);
		if (REF_POSE) { camera.position.copy(ROOM_REF.position); camera.quaternion.copy(ROOM_REF.quaternion); }
		// portrait: keep the desk clear of the frame's bottom edge, then let it settle lower on the full screen; gone by the dive
		const full = POSE.mobileDrop[1];
		const shift = W < 700 ? full * (1 - aim) : 0;
		if (STILL) {
			camera.zoom = 1 / OVERSCAN;
			post.uniforms.uView.value.set(camera.aspect * OVERSCAN / STILL, OVERSCAN, shift);
		}
		camera.setViewOffset(W, H, 0, STILL ? 0 : -shift * H, W, H);
		camera.updateProjectionMatrix();
		const labels = 1 - smoothRange(at, ...path.labels);
		stage.style.setProperty("--scene-labels", labels);
		stage.style.setProperty("--screen-opacity", diving ? 0 : smoothRange(p, 0.88, 0.98));
		stage.toggleAttribute("data-copy-hidden", labels === 0 && !stage.contains(document.activeElement));

		// once the camera has landed the dive reuses its last copy of the frame, so the 3D scene can rest
		const frameKey = `${W}x${H}:${aim.toFixed(4)}:${dolly.toFixed(4)}`;
		if (!diving || transition < 0.5 || dive.needsFrame(frameKey)) {
			// a tight glare that eases off as the camera closes in
			post.uniforms.uBloom.value = ROOM_BLOOM * (1 - 0.75 * smoothRange(dolly, 0.15, 0.6));
			post.uniforms.uRetro.value = 1 - smoothRange(dolly, 0.35, 0.8);
			if (DEBUG_NOPOST) renderer.render(scene, camera);
			else post.render(renderer, scene, camera);
			if (diving && transition > 0) dive.capture(frameKey);      // same task as the render, so the pixels are still there
		}
		dive?.draw(transition, post.uniforms.uTime.value);
	}

	let frameId = 0, visible = true, drawnAt = -Infinity, drawnScroll = -1, startedAt = 0;
	const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
	seen.observe(stage);
	function loop(t) {
		frameId = requestAnimationFrame(loop);
		if (!visible || !state.ready || reducedMotion.matches) return;
		// redraw on every scrolled frame, otherwise only as often as something on the desk changes
		const idle = t - drawnAt >= QUALITY.idleMs;
		if (!idle && window.scrollY === drawnScroll) return;
		if (idle) {
			drawnAt = t;
			post.uniforms.uTime.value = t / 1000;
			// the screen's clock starts with the scene, so the live picture picks up exactly where the still left off
			startedAt ||= t;
			if (!STILL) screen.tick(renderer, (t - startedAt) / 1000);
			dive?.warm();
		}
		drawnScroll = window.scrollY;
		draw();
	}
	frameId = requestAnimationFrame(loop);

	function syncMotion() {
		if (reducedMotion.matches) closeJourney();
		else openJourney();
		resize();
	}
	reducedMotion.addEventListener("change", syncMotion);
	window.addEventListener("resize", resize);
	window.addEventListener("scroll", openJourney, { passive: true });
	resize();

	return () => {
		state.gone = true;
		state.ready = false;
		cancelAnimationFrame(frameId);
		seen.disconnect();
		reducedMotion.removeEventListener("change", syncMotion);
		window.removeEventListener("resize", resize);
		window.removeEventListener("scroll", openJourney);
		canvas.removeEventListener("webglcontextlost", onContextLost);
		canvas.removeEventListener("webglcontextrestored", onContextRestored);
		root.classList.remove("scroll-ready");
		dive?.dispose();
		renderer.dispose();
		// give the GPU memory back by hand, but not while the canvas is still on the page (a hot reload): the next mount
		// needs its context
		if (!canvas.isConnected) renderer.forceContextLoss();
		root = journey = stage = canvas = renderer = null;
		weatherTex = null;
		artLoads.length = 0;
	};
}

// the models are meshopt-compressed (see archive-explorations/model/ship_room.sh)
function loadModel(url) {
	return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
}

// every texture the scene's materials use, the shader-patched ones included
function texturesIn(scene) {
	const found = new Set([scene.background]);
	const add = (v) => { if (v?.isTexture && v.image) found.add(v); };
	scene.traverse((o) => { if (o.material) Object.values(o.material).forEach(add); });
	Object.values(weatherTextures()).forEach(add);
	return found;
}

function ownerName(o) {
	for (let n = o; n; n = n.parent) if (["Keycaps", "Badge", "Screen_Main"].includes(n.name)) return n.name;
	return "";
}

/* ------------------------------------------------------------------ painterly materials */
function tex(c, { srgb = true, repeat = false, flip = false } = {}) {
	const t = new THREE.CanvasTexture(c);
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
	t.flipY = flip;
	t.anisotropy = 16;                                   // clamped to what the GPU supports; keeps glancing surfaces sharp
	return t;
}

// grayscale brush-stroke field (tileable): long soft dabs in a few directions
function brushTexture() {
	const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
	const g = c.getContext("2d"), rnd = mulberry(11);
	g.fillStyle = "#808080"; g.fillRect(0, 0, S, S);
	for (let i = 0; i < 2600; i++) {
		const x = rnd() * S, y = rnd() * S, l = 18 + rnd() * 46, w = 3 + rnd() * 7;
		const a = (rnd() < 0.6 ? -0.5 : 0.9) + (rnd() - 0.5) * 0.6;
		g.globalAlpha = 0.05 + rnd() * 0.09;
		g.fillStyle = rnd() < 0.5 ? "#fff" : "#000";
		for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
			g.save(); g.translate(x + ox, y + oy); g.rotate(a);
			g.beginPath(); g.ellipse(0, 0, l, w, 0, 0, Math.PI * 2); g.fill(); g.restore();
		}
	}
	return tex(c, { srgb: false, repeat: true });
}

// patches a MeshStandardMaterial: triplanar brush breakup of the albedo, darker low areas, warm rim light
function paintify(mat, brush, { amt = 0.22, scale = 7, rim = 0.18, rimColor = "#ffb070", ground = 0.18, frame = null } = {}) {
	const frameM = frame || new THREE.Matrix4();
	mat.onBeforeCompile = (sh) => {
		sh.uniforms.uPaintFrame = { value: frameM };
		sh.uniforms.uBrush = { value: brush };
		sh.uniforms.uAmt = { value: amt };
		sh.uniforms.uScale = { value: scale };
		sh.uniforms.uRim = { value: new THREE.Color(rimColor).multiplyScalar(rim) };
		sh.uniforms.uGround = { value: ground };
		sh.vertexShader = sh.vertexShader
			.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform mat4 uPaintFrame;")
			.replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = (uPaintFrame * modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(uPaintFrame) * mat3(modelMatrix) * objectNormal);");
		sh.fragmentShader = sh.fragmentShader
			.replace("#include <common>", `#include <common>
varying vec3 vWP; varying vec3 vWN;
uniform sampler2D uBrush; uniform float uAmt; uniform float uScale; uniform vec3 uRim; uniform float uGround;
float cbcBrush() {
	vec3 w = pow(abs(normalize(vWN)), vec3(4.0)); w /= (w.x + w.y + w.z);
	vec3 p = vWP * uScale;
	return texture2D(uBrush, p.zy).r * w.x + texture2D(uBrush, p.xz).r * w.y + texture2D(uBrush, p.xy).r * w.z;
}`)
			.replace("#include <map_fragment>", `#include <map_fragment>
float cbcB = cbcBrush();
diffuseColor.rgb *= 1.0 + (cbcB - 0.5) * 2.0 * uAmt;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 0.97, 0.9), clamp((cbcB - 0.5) * 3.0, 0.0, 1.0));
diffuseColor.rgb *= mix(1.0 - uGround, 1.0, smoothstep(0.0, 0.06, vWP.y + 0.04));
// cbc:after-paint`)
			.replace("#include <opaque_fragment>", `float cbcF = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
outgoingLight += uRim * cbcF;
#include <opaque_fragment>`);
	};
	mat.customProgramCacheKey = () => "paint";     // every option is a uniform, so all painted materials share one program
	return mat;
}

/* ------------------------------------------------------------------ weathering */
function loadArt(src, draw) {
	artLoads.push(new Promise((done) => {
		const img = new Image();
		img.onload = () => { draw(img); done(); };
		img.onerror = done;                          // the surface just stays cleaner
		img.src = src;
	}));
}

// Layered on top of paintify, all in world space so it needs no UVs: the sections' grime (hard-light, triplanar),
// low rust blooms that gather towards the base, blue-green oxide, moss on the surfaces that face up and creeping up
// from the foot, and an optional decal projected onto the terminal's right flank (the side the camera opens on).
function weatherTextures() {
	if (weatherTex) return weatherTex;
	// grime: ram/grime.webp rasterised over neutral grey, so the hard-light blend leaves bare paint alone
	const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
	const g = c.getContext("2d");
	g.fillStyle = "#808080"; g.fillRect(0, 0, c.width, c.height);
	const grime = tex(c, { srgb: false });
	grime.wrapS = grime.wrapT = THREE.MirroredRepeatWrapping;    // the sheet is not a tile: mirrored, it repeats without seams
	loadArt("/hackathon-3d/assets/ram/grime.webp", (img) => { g.drawImage(img, 0, 0, c.width, c.height); grime.needsUpdate = true; });
	weatherTex = { grime, decal: labelDecal(), stripe: stripeDecal() };
	return weatherTex;
}

function weather(mat, { grime = 1, moss = 1, rust = 1, decal = false } = {}) {
	const w = SKIN.weather, t = weatherTextures();
	const paint = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh) => {
		paint(sh);
		Object.assign(sh.uniforms, {
			uGrime: { value: t.grime }, uDecal: { value: t.decal }, uStripe: { value: t.stripe },
			uStripeRect: { value: new THREE.Vector4(...STRIPE_RECT) },
			uDecalRect: { value: new THREE.Vector4(...DECAL_RECT) }, uDecalOn: { value: decal ? 1 : 0 },
			uGrimeAmt: { value: w.grime * grime }, uMossAmt: { value: w.moss * moss }, uMossBase: { value: w.mossBase * moss },
			uRustAmt: { value: w.rust * rust }, uOxideAmt: { value: w.oxide ? rust : 0 },
			uMossA: { value: new THREE.Color(w.mossA) }, uMossB: { value: new THREE.Color(w.mossB) },
			uRustC: { value: new THREE.Color(w.rustColor) }, uOxideC: { value: new THREE.Color(w.oxide || "#000") },
		});
		sh.fragmentShader = sh.fragmentShader
			.replace("#include <common>", `#include <common>
uniform sampler2D uGrime; uniform sampler2D uDecal; uniform vec4 uDecalRect; uniform float uDecalOn; uniform sampler2D uStripe; uniform vec4 uStripeRect;
uniform float uGrimeAmt; uniform float uMossAmt; uniform float uMossBase; uniform float uRustAmt; uniform float uOxideAmt;
uniform vec3 uMossA; uniform vec3 uMossB; uniform vec3 uRustC; uniform vec3 uOxideC;`)
			.replace("// cbc:after-paint", `{
	vec3 tw = pow(abs(normalize(vWN)), vec3(4.0)); tw /= (tw.x + tw.y + tw.z);
	#define CBC_TRI(T, S) (texture2D(T, vWP.zy * (S)) * tw.x + texture2D(T, vWP.xz * (S)) * tw.y + texture2D(T, vWP.xy * (S)) * tw.z)
	vec3 base = diffuseColor.rgb;
	// decal on the right flank, under the weathering so the grime and moss run over it
	if (uDecalOn > 0.5 && vWN.x > 0.6) {
		vec2 d = (vWP.zy - uDecalRect.xy) / (uDecalRect.zw - uDecalRect.xy);
		if (d.x > 0.0 && d.x < 1.0 && d.y > 0.0 && d.y < 1.0) {
			vec4 dc = texture2D(uDecal, vec2(1.0 - d.x, 1.0 - d.y));
			base = mix(base, dc.rgb, dc.a);
		}
	}
	// a printed stripe across the front lip, the old-computer kind
	if (uDecalOn > 0.5 && vWN.z > 0.6 && vWP.z > 0.08) {
		vec2 d = (vWP.xy - uStripeRect.xy) / (uStripeRect.zw - uStripeRect.xy);
		if (d.x > 0.0 && d.x < 1.0 && d.y > 0.0 && d.y < 1.0) {
			vec4 sc = texture2D(uStripe, vec2(d.x, 1.0 - d.y));
			base = mix(base, sc.rgb, sc.a);
		}
	}
	// grime: hard-light, like the RAM sticks
	vec3 gr = CBC_TRI(uGrime, 5.5).rgb;
	vec3 hl = mix(2.0 * base * gr, 1.0 - 2.0 * (1.0 - base) * (1.0 - gr), step(0.5, gr));
	base = mix(base, hl, uGrimeAmt);
	float nBig = CBC_TRI(uBrush, 1.7).r, nMid = CBC_TRI(uBrush, 5.3).r, nFine = CBC_TRI(uBrush, 17.0).r;
	float low = 1.0 - smoothstep(0.0, 0.09, vWP.y);
	// rust blooms: patchy, more of them towards the foot
	float rth = 0.73 - 0.14 * uRustAmt;
	float rustM = smoothstep(rth, rth + 0.07, nMid * 0.55 + nFine * 0.45 + low * 0.06 + (nBig - 0.5) * 0.2) * min(1.0, uRustAmt * 1.4);
	base = mix(base, uRustC * (0.65 + 0.7 * nFine), rustM * 0.85);
	// blue-green oxide in the rust's lee
	float oxM = smoothstep(0.56, 0.66, (1.0 - nBig) * 0.6 + nFine * 0.4) * uOxideAmt * (1.0 - rustM);
	base = mix(base, uOxideC * (0.7 + 0.5 * nMid), oxM * 0.7);
	// moss: on what faces up, and creeping up from the foot
	float up = smoothstep(0.5, 0.92, normalize(vWN).y);
	// clumps: large soft patches (not a speckle, which reads as camouflage), with a fuzzy edge from the fine noise
	float patchN = nBig * 0.6 + nMid * 0.4;
	float th = 0.64 - 0.11 * uMossAmt;                  // more moss = a lower threshold, so the patches join up
	float clump = smoothstep(th, th + 0.045, patchN + (nFine - 0.5) * 0.08);
	float creep = 1.0 - smoothstep(0.002, 0.006 + smoothstep(0.45, 0.7, nBig) * 0.016, vWP.y - 0.003);
	creep *= smoothstep(0.46, 0.5, nMid + (nFine - 0.5) * 0.2);
	float mossM = max(up * clump * min(1.0, uMossAmt * 1.3), creep * uMossBase);
	vec3 mossC = mix(uMossA, uMossB, smoothstep(0.35, 0.65, nMid)) * (0.6 + 0.8 * nFine);
	base = mix(base, mossC, clamp(mossM, 0.0, 1.0));
	diffuseColor.rgb = base;
}`);
	};
	const inner = mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => `weather|${inner()}`;      // uniforms again: nothing else changes the program
	return mat;
}

/* ------------------------------------------------------------------ the room hero: materials and light */
// The painting's room: weathered concrete round the window, a dark worn desk. Same paint and weathering as the
// terminal (paintify + weather), so the room and the computer read as one made thing, plus a tiling surface texture
// (concrete pores, drips and pour lines; wood planks and grain) projected in world space, so no UVs are needed.
function dressRoom(group, brush, tx) {
	// the props carry the same hard-light grime as the sections below the hero (weather), lighter than the terminal's
	const worn = (m, grime = 0.55, rust = 0) => weather(m, { grime, moss: 0, rust });
	const make = (Mat, o, { paint, surface: [map, scale, depth, relief], wx }) =>
		weather(surface(paintify(new Mat(o), brush, paint), map, scale, depth, relief), wx);
	const mats = {
		// plaster: a mottled sheen and a little relief, so the low sun picks out soft patches instead of one flat gradient
		Wall: make(THREE.MeshStandardMaterial, { color: "#917e74", roughness: 0.82 },
			{ paint: { amt: 0.2, scale: 3, rim: 0.06, ground: 0 }, surface: [tx.wall, 0.9, 1, { rough: 0.45 }], wx: { grime: 0.7, moss: 0.12, rust: 0 } }),
		Window_Surround: make(THREE.MeshStandardMaterial, { color: "#ab9787", roughness: 0.85 },
			{ paint: { amt: 0.2, scale: 5, rim: 0.12, ground: 0 }, surface: [tx.wall, 1.6, 0.8, { rough: 0.35 }], wx: { grime: 0.6, moss: 0.35, rust: 0 } }),
		// the frame's inner bevel catches the sun as a bright grazing rim
		Window_Frame: make(THREE.MeshStandardMaterial, { color: "#b6a283", roughness: 0.45, metalness: 0.2 },
			{ paint: { amt: 0.15, scale: 8, rim: 0.4, rimColor: "#ffd9a0", ground: 0 }, surface: [tx.wall, 2.5, 0.5], wx: { grime: 0.6, moss: 0.1, rust: 0.5 } }),
		// oiled, worn planks: a soft sheen that catches the window's light, never a varnished mirror
		Desk_Top: make(THREE.MeshPhysicalMaterial, { color: "#4c3528", roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35, specularIntensity: 0.8 },
			{ paint: { amt: 0.1, scale: 4, rim: 0.05, ground: 0 }, surface: [tx.desk, 1.6, 1, { rough: 0.12, bump: 0.002 }], wx: { grime: 0.15, moss: 0, rust: 0 } }),
		// the desk's base: the same worn wood, darker, falling off to a dark grey towards the floor
		Desk_Apron: fadeDown(make(THREE.MeshStandardMaterial, { color: "#2a1d15", roughness: 0.85 },
			{ paint: { amt: 0.12, scale: 4, rim: 0.04, ground: 0 }, surface: [tx.desk, 1.6, 1], wx: { grime: 0.2, moss: 0, rust: 0 } }), 0.02, 0.22, "#121212"),
		// desk props, matched by material name. The mug and mat have their own painted textures (wrapped on by the UVs the
		// export gives them), so they need almost none of the projected brush and grime: on the mug's curved sides that
		// projection smeared into streaks. The mug is dusty beige stoneware: a soft clearcoat sheen, a raw clay foot.
		Mug_Glaze: dusty(paintify(new THREE.MeshPhysicalMaterial({ map: tx.mug, color: "#fcf8ed", roughness: 0.62, clearcoat: 0.45, clearcoatRoughness: 0.3 }), brush, { amt: 0.02, scale: 9, rim: 0.22, ground: 0 }), 0.08, 0.04, 0.2),
		Mug_Clay: paintify(new THREE.MeshStandardMaterial({ map: tx.mug, roughness: 0.9 }), brush, { amt: 0.02, scale: 9, rim: 0.08, ground: 0 }),
		Desk_Mat: paintify(new THREE.MeshPhysicalMaterial({ map: tx.mat, color: "#a1a5b0", roughness: 0.95, sheen: 0.6, sheenColor: "#6b5444", sheenRoughness: 0.8 }), brush, { amt: 0.03, scale: 6, rim: 0.05, ground: 0 }),
	};
	group.traverse((o) => {
		if (!o.isMesh || o.name === "Buildings" || o.name.startsWith("Window_Glow") || o.name === "Wall_Wear") return;
		const matName = (o.material?.name || "").replace(/\.\d+$/, "");
		const m = mats[o.name] || mats[o.name.replace(/_\d+$/, "")] || mats[matName];
		if (m) o.material = m;
		// the cable: a worn warm grey that sits in the light, not a black line
		else if (matName === "Material" || /^B.?zierCurve/.test(o.name))     // the cable (Blender's default material name)
			o.material = worn(paintify(new THREE.MeshStandardMaterial({ color: "#6a6058", roughness: 0.75 }), brush, { amt: 0.12, scale: 9, rim: 0.12, ground: 0 }));
		// the pen keeps its own textures (Poly Haven, CC0), with the same brush and rim as the rest of the room
		// recoloured to the mug's beige: the texture's light and dark stay as shading, so the gold trim still reads
		// the pothos and its pot: muted and dusted to sit in the room; the leaves glow warm green where the sun is behind them
		else if (matName === "WOODEN_LEGS_POT") o.material = worn(dusty(paintify(o.material, brush, { amt: 0.12, scale: 9, rim: 0.1, ground: 0 }), 0.85, 0.3));
		else if (matName === "POTHOS_Mat") o.material = translucent(worn(dusty(paintify(o.material, brush, { amt: 0.12, scale: 9, rim: 0.1, ground: 0 }), 0.4, 0.12)), 0.45);
		// coffee: glossy and clean (no grime), dark with a lighter band painted at its edge
		else if (matName === "Coffee") o.material = liquid(paintify(o.material, brush, { amt: 0.06, scale: 9, rim: 0, ground: 0 }), o.getWorldPosition(new THREE.Vector3()));
		// the old hardback keeps its painted cover; sharp filtering, since the low camera sees it at a glancing angle
		else if (matName === "Book" || matName === "Book_Pages") {
			if (o.material.map) o.material.map.anisotropy = 16;
			o.material = worn(paintify(o.material, brush, { amt: 0.1, scale: 9, rim: 0.1, ground: 0 }), 0.4);
		}
		// the desk lamp (Poly Haven, CC0): its own worn orange paint under the room's brush and grime
		else if (matName === "Desk_Lamp") {
			if (o.material.map) o.material.map.anisotropy = 16;
			o.material = worn(dusty(paintify(o.material, brush, { amt: 0.1, scale: 9, rim: 0.14, ground: 0 }), 0.45, 0.14), 0.55);
		}
		else if (matName === "Pen") o.material = worn(beige(paintify(o.material, brush, { amt: 0.1, scale: 9, rim: 0.12, ground: 0 })));
	});
	// contact shadows: a tight dark core right under each prop, so the mug, pen and desk mat sit on the desk
	group.updateMatrixWorld(true);
	// below: only the part within this height of the desk casts it (the lamp's foot, not its arm and shade)
	const ground = (name, spread, opacity, pad = 0, below = Infinity) => {       // pad: metres added all round, for thin things standing up
		const o = group.getObjectByName(name);
		if (!o) return;
		let b = new THREE.Box3().setFromObject(o), pts = [];
		const v = new THREE.Vector3();
		o.traverse((m) => {
			const pos = m.isMesh && m.geometry.attributes.position;
			if (!pos) return;
			const step = below < Infinity ? 1 : Math.max(1, Math.floor(pos.count / 400));
			for (let k = 0; k < pos.count; k += step) {
				v.fromBufferAttribute(pos, k).applyMatrix4(m.matrixWorld);
				if (v.y < b.min.y + below) pts.push(v.clone());
			}
		});
		if (below < Infinity) b = new THREE.Box3().setFromPoints(pts);
		// the footprint's long axis (from the spread of its points on the desk), so a pen's shadow lies along the pen
		const c = b.getCenter(new THREE.Vector3());
		let xx = 0, zz = 0, xz = 0;
		for (const p of pts) { const dx = p.x - c.x, dz = p.z - c.z; xx += dx * dx; zz += dz * dz; xz += dx * dz; }
		const yaw = 0.5 * Math.atan2(2 * xz, xx - zz);
		const dir = new THREE.Vector2(Math.cos(yaw), Math.sin(yaw));
		let L = 0, D = 0;
		for (const p of pts) { const dx = p.x - c.x, dz = p.z - c.z; L = Math.max(L, Math.abs(dx * dir.x + dz * dir.y)); D = Math.max(D, Math.abs(-dx * dir.y + dz * dir.x)); }
		const sh = contactShadow(2 * (L * spread + pad), 2 * (D * spread + pad), true);
		sh.material.opacity = opacity;
		sh.position.set(c.x, b.min.y + 0.0006, c.z);
		sh.rotation.z = -yaw;
		group.add(sh);
	};
	ground("Mug", 0.95, 0.75);
	ground("Pen", 0.85, 0.6);
	ground("Book", 0.8, 0.85, 0.022);
	ground("Desk_Mat", 0.76, 0.5);
	ground("POT_WOOD_LEGS_WOODEN_LEGS_POT_0", 0.9, 0.7);
	ground("Desk_Lamp", 1.15, 0.75, 0, 0.03);
	addNotes(group, brush, tx.notes, worn);
}

// Hackathon easter eggs (handwriting baked in textures-v2/notes.py): two sheets of paper left of the pen and three
// sticky notes on the wall. Papers lie on the desk with one corner lifting; stickies are stuck where a ray from the
// front meets the wall and curl away from it at the bottom. Positions in three's frame (Blender x, z, -y), metres.
function addNotes(group, brush, notes, worn) {
	const mat = (map) => worn(paintify(new THREE.MeshStandardMaterial({ map, roughness: 0.88, alphaTest: 0.5, side: THREE.DoubleSide }), brush, { amt: 0.06, scale: 9, rim: 0.06, ground: 0 }), 0.25);
	// a plane w x h, bent: lift(u, v) gives the offset off its surface for u, v in 0..1 (v = 1 at the top)
	const sheet = (w, h, lift) => {
		const g = new THREE.PlaneGeometry(w, h, 12, 16), pos = g.attributes.position, uv = g.attributes.uv;
		for (let k = 0; k < pos.count; k++) pos.setZ(k, lift(uv.getX(k), uv.getY(k)));
		g.computeVertexNormals();
		return g;
	};
	const add = (name, g, map) => {
		const m = new THREE.Mesh(g, mat(map));
		m.name = name; m.castShadow = m.receiveShadow = true;
		group.add(m);
		return m;
	};
	// papers (A5): flat on the desk, the to-do list on top with its far corner curling up a little
	const A5 = [0.148, 0.21];
	[["paper-2", -0.39, 0.075, 0.0006, 0.22, (u, v) => 0.0025 * Math.max(0, u + v - 1.5) ** 2 * 4],
	 ["paper-1", -0.435, 0.1, 0.0014, 0.52, (u, v) => 0.006 * Math.max(0, (u - 0.55) / 0.45) ** 2 * Math.max(0, (v - 0.4) / 0.6)]]
		.forEach(([name, x, z, y, yaw, lift]) => {
			const m = add(name, sheet(...A5, lift), notes[name]);
			m.rotation.set(-Math.PI / 2, 0, yaw);
			m.position.set(x, y, z);
		});
	// stickies (76 mm): found on the wall by a ray from the front, so they sit on whichever surface is there
	const ray = new THREE.Raycaster(), hits = [];
	// a faint soft shadow under each sticky: the sticky's square, a touch lower and left, blurred, deepest under the
	// curled bottom edge. Drawn on a mesh that hugs the wall (each vertex dropped onto it), so it follows the ring's bevel.
	const SH = 1.4;                                                    // the shadow mesh's size, in stickies
	const shade = (() => {
		const c = document.createElement("canvas"); c.width = c.height = 140;
		const g = c.getContext("2d"), s = 140 / SH, o = (140 - s) / 2;  // s: one sticky in canvas pixels
		// blurred as canvas shadows of shapes parked off the canvas, since Safari has no canvas blur filter
		const soft = (blur, color, x, y, w, h) => { g.shadowBlur = blur; g.shadowOffsetX = 1000; g.shadowColor = color; g.fillStyle = "#000"; g.fillRect(x - 1000, y, w, h); };
		soft(10, "rgba(20,10,4,0.62)", o, o, s, s);
		soft(8, "rgba(20,10,4,0.5)", o + 3, o + s * 0.72, s - 6, s * 0.3);
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
		return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
	})();
	group.traverse((o) => { if (o.isMesh && /^(Wall|Window_(Surround|Frame))/.test(o.name)) hits.push(o); });
	[["sticky-2", -0.27, 0.052, 5, 0.0016], ["sticky-1", -0.213, 0.082, -4, 0.0026], ["sticky-3", 0.335, 0.1, 3, 0.002]]
		.forEach(([name, x, y, deg, off]) => {
			ray.set(new THREE.Vector3(x, y, 0.05), new THREE.Vector3(0, 0, -1));
			const hit = ray.intersectObjects(hits, false)[0];
			if (!hit) return;
			const m = add(name, sheet(0.068, 0.068, (u, v) => 0.0045 * (1 - v) ** 2.2), notes[name]);
			m.position.copy(hit.point).add(new THREE.Vector3(0, 0, off));
			m.rotation.set(0, 0, THREE.MathUtils.degToRad(deg));
			const g = new THREE.PlaneGeometry(0.068 * SH, 0.068 * SH, 14, 14), pos = g.attributes.position;
			g.applyMatrix4(new THREE.Matrix4().makeRotationZ(THREE.MathUtils.degToRad(deg)));
			const p = new THREE.Vector3(), down = new THREE.Vector3(0, 0, -1);
			for (let k = 0; k < pos.count; k++) {
				p.fromBufferAttribute(pos, k).add(hit.point).add(new THREE.Vector3(-0.0025, -0.0035, 0));
				ray.set(new THREE.Vector3(p.x, p.y, 0.05), down);
				const h = ray.intersectObjects(hits, false)[0];
				pos.setXYZ(k, p.x, p.y, (h ? h.point.z : hit.point.z) + 0.0005);
			}
			const sh = new THREE.Mesh(g, shade);
			sh.renderOrder = 1;
			group.add(sh);
		});
}

// the coffee's shine: the bright window mirrored on the flat surface (where the mug's wall doesn't block it), and a
// glint where the edge curls up the wall and faces the light. `mug` is the mug's place on the desk.
function liquid(mat, mug) {
	const prev = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		prev?.(sh, r);
		sh.uniforms.uMug = { value: mug };
		sh.fragmentShader = sh.fragmentShader
			.replace("#include <common>", "#include <common>\nuniform vec3 uMug;")
			.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
	{
		vec3 n = normalize(vWN), v = normalize(cameraPosition - vWP), r = reflect(-v, n);
		float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
		// the way out of the mug (radius 39 mm, rim at 98 mm), then on to the window (round, in the back wall)
		vec2 p = vWP.xz - uMug.xz, d = r.xz;
		float a = max(dot(d, d), 1e-5), b = dot(p, d);
		float out_ = (-b + sqrt(max(b * b - a * (dot(p, p) - 0.00155), 0.0))) / a;
		float clear = smoothstep(-0.004, 0.006, vWP.y + r.y * out_ - uMug.y - 0.098);
		vec3 hit = vWP + r * ((-0.44 - vWP.z) / min(r.z, -1e-3));
		float win = r.z < 0.0 ? 1.0 - smoothstep(0.5, 0.6, distance(hit.xy, vec2(0.01, 0.65))) : 0.0;
		totalEmissiveRadiance += vec3(1.0, 0.93, 0.82) * 2.2 * fres * win * clear;
		vec3 h = normalize(v + normalize(vec3(-0.45, 0.85, 0.3)));
		totalEmissiveRadiance += vec3(1.0, 0.92, 0.78) * 2.4 * pow(max(dot(n, h), 0.0), 260.0);
	}`);
	};
	const inner = mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => `liquid|${inner()}`;
	return mat;
}

// leaf translucency: light passing through from behind (the sun outside the window) shows as a warm green glow,
// strongest where the leaf faces the camera, so it reads as backlit rather than painted flat
function translucent(mat, amount) {
	const prev = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		prev?.(sh, r);
		sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
	{
		float face = abs(dot(normalize(vNormal), normalize(vViewPosition)));
		totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.92, 0.5) * ${amount.toFixed(3)} * (0.35 + 0.65 * face);
	}`);
	};
	const inner = mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => `leaf${amount}|${inner()}`;
	mat.needsUpdate = true;
	return mat;
}

// recolour a textured material to the mug's dusty beige, keeping its texture's light and dark as shading
function beige(mat) {
	const prev = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		prev?.(sh, r);
		sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
	{
		float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
		diffuseColor.rgb = vec3(0.58, 0.49, 0.36) * (0.7 + 1.1 * sqrt(lum));
	}`);
	};
	const inner = mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => `beige|${inner()}`;
	mat.metalness = 0; mat.roughness = Math.max(mat.roughness ?? 0.6, 0.7);
	mat.needsUpdate = true;
	return mat;
}

// mute a textured material toward the room: desaturate by sat (0-1), lay a pale warm dust over it by dust (0-1), and
// a thicker layer on surfaces that face up by top (0-1)
function dusty(mat, sat, dust, top = 0) {
	const prev = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		prev?.(sh, r);
		sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
{
	float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
	diffuseColor.rgb = mix(diffuseColor.rgb, lum * vec3(1.04, 1.0, 0.94), ${sat.toFixed(3)});
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.38, 0.33), ${dust.toFixed(3)});
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.46, 0.4), ${top.toFixed(3)} * smoothstep(0.55, 0.95, normalize(vWN).y));
}`);
	};
	const inner = mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => `dusty${sat}/${dust}/${top}|${inner()}`;
	return mat;
}

const ROOM_BLOOM = 0.18;   // a tight glare off the brightest edges only (high threshold, small radius)
// darken a material towards a colour as it goes down from the desk top (world y from -y0 to -y1)
function fadeDown(mat, y0, y1, color) {
	const prev = mat.onBeforeCompile, c = new THREE.Color(color);
	mat.onBeforeCompile = (sh, r) => {
		prev?.(sh, r);
		sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)}), smoothstep(${y0.toFixed(3)}, ${y1.toFixed(3)}, -vWP.y));
#include <emissivemap_fragment>`);
	};
	const inner = mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => `fade${y0}${y1}${color}|${inner()}`;
	return mat;
}

// a tiling colour texture multiplied over a material's colour, projected triplanar in world space (after paintify,
// which declares the world position and normal)
// rough: how much the texture varies the roughness (mottled sheen); bump: how much it tilts the normal (relief)
function surface(mat, map, scale, depth = 1, { rough = 0, bump = 0 } = {}) {
	const prev = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh) => {
		prev(sh);
		sh.uniforms.uSurf = { value: map };
		sh.uniforms.uSurfScale = { value: scale };
		sh.uniforms.uSurfDepth = { value: depth };
		sh.fragmentShader = sh.fragmentShader
			.replace("#include <common>", `#include <common>
uniform sampler2D uSurf; uniform float uSurfScale; uniform float uSurfDepth;
float cbcSurfH = 0.5;
vec3 cbcBump(vec3 p, vec3 n, float h, float k) {
	vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx);
	float det = dot(sx, r1);
	vec2 dh = vec2(dFdx(h), dFdy(h)) * k;
	return normalize(abs(det) * n - sign(det) * (dh.x * r1 + dh.y * r2));
}`)
			.replace("float cbcB = cbcBrush();", `{
	vec3 sw = pow(abs(normalize(vWN)), vec3(4.0)); sw /= (sw.x + sw.y + sw.z);
	vec3 sp = vWP * uSurfScale;
	vec3 st = texture2D(uSurf, sp.zy).rgb * sw.x + texture2D(uSurf, sp.xz).rgb * sw.y + texture2D(uSurf, sp.xy).rgb * sw.z;
	diffuseColor.rgb *= mix(vec3(1.0), st * 1.35, uSurfDepth);
	cbcSurfH = dot(st, vec3(0.333));
}
float cbcB = cbcBrush();`)
			.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
	roughnessFactor = clamp(roughnessFactor * (1.0 + ${rough.toFixed(3)} * (0.5 - cbcSurfH) * 2.0), 0.04, 1.0);`)
			.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
	normal = cbcBump(-vViewPosition, normal, cbcSurfH, ${bump.toFixed(3)});`);
	};
	const inner = mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => `surf${rough}${bump}|${inner()}`;
	return mat;
}

// The room's painted textures (made in archive-explorations/textures-v2, layered copies in Figma "Hero room textures").
// Wall and desk are light, neutral tiles the materials tint; the mug and mat are finished colour maps laid on by UVs.
// If one fails to load the hero keeps its still picture, as it does when a model fails.
function roomTextures() {
	const load = (f, repeat, flipY = false) => new THREE.TextureLoader().loadAsync(`/hackathon-3d/assets/hero-room/textures/${f}.webp?v=${ROOM_TEX_V}`).then((t) => {
		t.colorSpace = THREE.SRGBColorSpace;
		t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
		t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
		t.flipY = flipY;                                 // glTF UVs run top-down; the notes' planes made here bottom-up
		t.anisotropy = 16;
		return t;
	});
	const notes = ["paper-1", "paper-2", "sticky-1", "sticky-2", "sticky-3"];
	return Promise.all([load("wall", true), load("desk", true), load("mug", false), load("desk-mat", false), ...notes.map((f) => load(f, false, true))])
		.then(([wall, desk, mug, mat, ...n]) => { mug.wrapS = THREE.RepeatWrapping; return { wall, desk, mug, mat, notes: Object.fromEntries(notes.map((f, i) => [f, n[i]])) }; });
}

// the painting's light: the sun comes in through the round window, behind and above the terminal, so the terminal
// throws its shadow towards the camera and the wall round the window stays in its own shade. A warm low fill keeps
// the shade readable, a soft front light picks out the keys, and a glow just in front of the opening lights its rim.
function roomLights() {
	// golden hour: a low, strong sun (about 4200 K) through the window from the upper left, raking across the desk
	const sun = new THREE.DirectionalLight(0xffbf7a, 3.0);
	sun.position.set(-0.22, 1.3, -2.3);
	sun.target.position.set(0, 0.05, 0);
	sun.castShadow = true;
	// a tight frustum and a big map, so the terminal's shadow edge is smooth rather than stair-stepped
	sun.shadow.mapSize.set(4096, 4096);
	Object.assign(sun.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 1.2, far: 4.2 });
	sun.shadow.bias = -0.0002;
	sun.shadow.normalBias = 0.004;
	sun.shadow.radius = 6;
	// the fill is low and a little cool (muted blue-violet), so the shade on the wall and desk contrasts with the sun
	const sky = new THREE.HemisphereLight(0xb9b8d4, 0x1a1620, 0.2);
	const front = new THREE.DirectionalLight(0xc4c6e0, 0.16);
	front.position.set(-0.3, 0.6, 1.5);
	const rim = new THREE.PointLight(0xffd49a, 2.4, 2.2, 1.4);
	rim.position.set(0.01, 0.62, -0.26);
	return [sun, sun.target, sky, front, rim];
}

function makeMaterials(brush, screen, model) {
	const plain = (o, p) => paintify(new THREE.MeshStandardMaterial(o), brush, { ...p, frame: TERM_FRAME });
	const std = (o, p, wx) => (wx ? weather(plain(o, p), wx) : plain(o, p));
	const keys = model.getObjectByName("Keycaps");
	const shell = { amt: 0.2, scale: 9, rim: SKIN.rimAmt, rimColor: SKIN.rim };
	const byMaterial = {
		Shell_Orange: std({ color: COLORS.orange, roughness: 0.82 }, shell, { decal: true }),
		Shell_Orange_Edge: std({ color: COLORS.orangeEdge, roughness: 0.8 }, shell, {}),
		Trim_Plum: std({ color: COLORS.plum, roughness: 0.7 }, { amt: 0.25, rim: 0.12 }, { rust: 1.3, moss: 0.6 }),
		Lid_Plum: std({ color: COLORS.lid, roughness: 0.62 }, { amt: 0.25, rim: 0.12 }, { rust: 1.2 }),
		Bezel_Plum: std({ color: COLORS.bezel, roughness: 0.5 }, { amt: 0.18, rim: 0.16 }, { rust: 0.5, moss: 0.4 }),
		Knob_Black: std({ color: COLORS.knob, roughness: 0.4 }, { amt: 0.1, rim: 0.2 }, { rust: 0.6, moss: 0 }),
		Side_Bar: std({ color: COLORS.knob, roughness: 0.5 }, { amt: 0.1, rim: 0.2 }, { rust: 0.6, moss: 0 }),
		// the inset face beside the knob: a small orange LED panel, lit from within
		Side_LED: new THREE.MeshBasicMaterial({ map: tex(ledPanel()), color: new THREE.Color(1.5, 1.5, 1.5) }),
		// the dark plate the keycaps sit on (the key well, cut out of the shell in export_terminal_from_room.py)
		Key_Well: std({ color: "#2a2623", roughness: 0.78 }, { amt: 0.14, rim: 0.06, ground: 0 }, { grime: 0.6, rust: 0.25, moss: 0.15 }),
		// the side vents' slats, frame and fans: dark iron, rustier than the knob
		Vent_Steel: std({ color: "#37322a", roughness: 0.6 }, { amt: 0.18, rim: 0.12 }, { rust: 1.2, moss: 0.3 }),
		Knob_Pointer: std({ color: COLORS.cream, roughness: 0.5 }, { amt: 0.05 }),
	};
	return {
		byMaterial,
		byObject: {
			Keycaps: std({ map: tex(keycapAtlas(keys)), roughness: 0.6 }, { amt: 0.1, scale: 14, rim: 0.2, ground: 0 }, { grime: 0.5, moss: 0.08, rust: 0 }),
			Badge: std({ map: tex(badgeCanvas()), roughness: 0.6, metalness: 0.45 }, { amt: 0.05, rim: 0.2, ground: 0 }),
			Screen_Main: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: screen.texture, emissiveIntensity: 1.7, roughness: 0.55, envMapIntensity: 0.015 }),   // room: hot enough that the amber art blooms
		},
		generic(m) {
			console.warn(`No paint for the terminal material "${m.name}": add it to makeMaterials.`);
			return m;
		},
	};
}

/* ------------------------------------------------------------------ canvases: LED panel, keycaps, badge */
// the LED panel beside the knob: rows of round orange diodes on a lit orange ground, a little brighter in the middle
function ledPanel() {
	const c = document.createElement("canvas"); c.width = 220; c.height = 385;
	const g = c.getContext("2d"), step = 27.5;
	g.fillStyle = "#a84a00"; g.fillRect(0, 0, c.width, c.height);
	for (let y = step / 2; y < c.height; y += step) for (let x = step / 2; x < c.width; x += step) {
		const mid = 1 - Math.hypot((x / c.width - 0.5) * 1.1, y / c.height - 0.5);
		g.fillStyle = `rgb(255,${Math.round(118 + 52 * mid)},${Math.round(4 + 20 * mid)})`;
		g.beginPath(); g.arc(x, y, 10.5, 0, Math.PI * 2); g.fill();
	}
	return c;
}

// keycaps carry a top-down "atlas" UV (see build_terminal_v4.py): one cell per key unit, rows from the back
function keycapAtlas(keys) {
	const layout = keys && keys.userData.layout ? JSON.parse(keys.userData.layout) : [];
	const kbU = (keys && keys.userData.kbU) || 16, rows = (keys && keys.userData.rows) || layout.length;
	const cell = 96, c = document.createElement("canvas");
	c.width = kbU * cell; c.height = (rows + 1) * cell;
	const g = c.getContext("2d"), rnd = mulberry(3);
	g.fillStyle = COLORS.cream; g.fillRect(0, 0, c.width, c.height);
	const fill = { o: COLORS.keyOrange, p: COLORS.keyPlum };
	layout.forEach((row, r) => {
		let x = 0;
		for (const k of row) {
			const w = k.length > 1 ? Number(k[1]) : 1, tag = k[2] || "", label = k[0];
			const x0 = x * cell, y0 = r * cell, ww = w * cell;
			g.globalAlpha = 1; g.fillStyle = fill[tag] || COLORS.cream; g.fillRect(x0, y0, ww, cell);
			for (let i = 0; i < 14; i++) {                    // dabs of paint on each cap
				g.globalAlpha = 0.06; g.fillStyle = rnd() < 0.5 ? "#fff" : "#7a5a40";
				g.beginPath(); g.ellipse(x0 + rnd() * ww, y0 + rnd() * cell, 10 + rnd() * 20, 3 + rnd() * 4, -0.4, 0, Math.PI * 2); g.fill();
			}
			g.globalAlpha = 1;
			if (tag !== "k" && label) {
				const isArrow = "←↑→↓".includes(label), big = label.length === 1;
				g.fillStyle = tag ? "#fff1dc" : "#5b4334";
				g.font = `${big ? 600 : 500} ${big ? (isArrow ? 34 : 28) : 17}px "Helvetica Neue", Arial, sans-serif`;
				g.textBaseline = "top";
				if (isArrow) { g.textAlign = "center"; g.fillText(label, x0 + ww / 2, y0 + cell * 0.32); }
				else { g.textAlign = "left"; g.fillText(label, x0 + cell * 0.27, y0 + cell * 0.26); }
			}
			keyDirt(g, rnd, x0, y0, ww, cell, SKIN.keyDirt);
			x += w;
		}
	});
	return c;
}

// years of fingers and dust: a dark rim round each cap, a worn shine where the thumb lands, a few stains
function keyDirt(g, rnd, x0, y0, w, h, amt) {
	g.save();
	g.globalAlpha = 0.35 * amt; g.strokeStyle = "#2a2116"; g.lineWidth = 7;
	g.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6);
	g.globalAlpha = 0.14 * amt; g.fillStyle = "#fff6e0";
	g.beginPath(); g.ellipse(x0 + w * 0.5, y0 + h * 0.52, w * 0.22, h * 0.16, 0, 0, Math.PI * 2); g.fill();
	for (let i = 0; i < 3; i++) {
		if (rnd() > 0.55 * amt) continue;
		g.globalAlpha = (0.08 + rnd() * 0.14) * amt; g.fillStyle = rnd() < 0.6 ? "#4a3a22" : "#6e4a26";
		g.beginPath(); g.ellipse(x0 + rnd() * w, y0 + rnd() * h, 4 + rnd() * 14, 3 + rnd() * 8, rnd() * 3, 0, Math.PI * 2); g.fill();
	}
	g.restore();
}

// the peeling inventory label on the right flank: yellowed paper, a faded rust-red band, a barcode,
// a torn corner, water stains, and the sections' moss creeping in at the bottom right
function labelDecal() {
	const W = 512, H = 470, c = document.createElement("canvas"); c.width = W; c.height = H;
	const g = c.getContext("2d"), rnd = mulberry(41);
	const t = tex(c);
	const draw = (moss) => {
		g.clearRect(0, 0, W, H);
		g.save();
		const L = 40, T = 70, R = W - 34, B = H - 58;
		const paper = new Path2D();                                   // the label, its top right corner torn off
		g.save(); g.shadowColor = "rgba(30,20,8,0.7)"; g.shadowBlur = 10; g.shadowOffsetY = 4;
		paper.moveTo(L, T); paper.lineTo(R - 70, T); paper.lineTo(R - 52, T + 14); paper.lineTo(R - 40, T + 8);
		paper.lineTo(R - 30, T + 34); paper.lineTo(R, T + 60); paper.lineTo(R, B); paper.lineTo(L, B); paper.closePath();
		g.fillStyle = "#efe5c2"; g.fill(paper); g.restore();
		g.clip(paper);
		g.fillStyle = "#8e3b24"; g.fillRect(L, T, R - L, 64);           // faded band
		g.fillStyle = "#efe4c6"; g.font = '700 34px "Helvetica Neue", Arial, sans-serif';
		g.textBaseline = "middle"; g.fillText("CLAUDE BUILDERS", L + 22, T + 34);
		g.fillStyle = "#3a3022"; g.font = '600 22px ui-monospace, Menlo, monospace';
		g.fillText("MODEL 27  TERMINAL", L + 22, T + 98);
		g.fillText("SER  04-04-2027", L + 22, T + 130);
		g.fillText("PROPERTY OF MCGILL", L + 22, T + 162);
		g.fillRect(L + 22, T + 182, R - L - 44, 3);
		for (let x = L + 22; x < R - 30; x += 3 + Math.floor(rnd() * 3) * 2) {   // barcode
			const bw = 2 + Math.floor(rnd() * 3) * 2;
			g.fillRect(x, T + 198, bw, 74); x += bw;
		}
		g.font = '500 16px ui-monospace, Menlo, monospace'; g.fillText("0 4 0 4 2 0 2 7 1 3", L + 26, T + 290);
		// age: water stains, foxing, a scuff through the middle
		for (let i = 0; i < 90; i++) {
			g.globalAlpha = 0.05 + rnd() * 0.12; g.fillStyle = rnd() < 0.7 ? "#7a5a2c" : "#3c2c18";
			g.beginPath(); g.ellipse(L + rnd() * (R - L), T + rnd() * (B - T), 6 + rnd() * 40, 4 + rnd() * 22, rnd() * 3, 0, Math.PI * 2); g.fill();
		}
		g.globalAlpha = 0.5; g.strokeStyle = "#cdbd98"; g.lineCap = "round";
		for (let i = 0; i < 7; i++) { g.lineWidth = 2 + rnd() * 5; g.beginPath(); const y = T + 120 + rnd() * 140; g.moveTo(L + rnd() * 60, y); g.lineTo(R - rnd() * 80, y + 30 + rnd() * 40); g.stroke(); }
		g.restore();
		g.globalAlpha = 0.7; g.strokeStyle = "#5a4a2c"; g.lineWidth = 2; g.stroke(paper);   // the lifted edge
		g.globalAlpha = 1;
		if (moss) g.drawImage(moss, W - 280 * 0.95, H - 150 * 0.95, 280 * 0.95, 150 * 0.95);
		t.needsUpdate = true;
	};
	draw(null);
	loadArt("/hackathon-3d/assets/ram/moss-bottom-right.webp", draw);
	return t;
}

// the printed stripe on the front lip: a few colour bands and a model number, scuffed through to the shell
function stripeDecal() {
	const W = 1024, H = 64, c = document.createElement("canvas"); c.width = W; c.height = H;
	const g = c.getContext("2d"), rnd = mulberry(5);
	const bands = ["#8e3b24", "#c0822f", "#6b7232"];
	const x0 = W * 0.56, bw = W * 0.3;
	bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(x0, 10 + i * 15, bw, 11); });
	g.fillStyle = "#3a3022";
	g.font = '700 26px "Helvetica Neue", Arial, sans-serif'; g.textBaseline = "middle";
	g.fillText("MODEL 27", x0 + bw + 18, H / 2 + 1);
	g.globalCompositeOperation = "destination-out";
	for (let i = 0; i < 180; i++) { g.globalAlpha = 0.3 + rnd() * 0.7; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 2 + rnd() * 14, 1 + rnd() * 4, rnd() * 0.6 - 0.3, 0, Math.PI * 2); g.fill(); }
	return tex(c);
}

function badgeCanvas() {
	const c = document.createElement("canvas"); c.width = 1024; c.height = 84;
	const g = c.getContext("2d");
	const [hi, lo] = SKIN.badge;   // a plain plate, no lettering
	const grd = g.createLinearGradient(0, 0, 0, 84);
	grd.addColorStop(0, hi); grd.addColorStop(1, lo);
	g.fillStyle = grd; g.fillRect(0, 0, 1024, 84);
	{                                               // tarnish: dark pits, green verdigris in the low spots, rubbed edges
		const rnd = mulberry(9);
		for (let i = 0; i < 160; i++) {
			g.globalAlpha = 0.1 + rnd() * 0.3;
			g.fillStyle = rnd() < 0.7 ? "#3a2614" : "#5d6a3a";
			g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 84, 2 + rnd() * 16, 1 + rnd() * 6, rnd() * 3, 0, Math.PI * 2); g.fill();
		}
		g.globalAlpha = 1;
	}
	return c;
}

// the Claude mark, from Figma "Terminal / Screen" (node 269:14257), drawn on a 51 x 51 box
function spark(g, cx, cy, size, color) {
	g.save(); g.translate(cx - size / 2, cy - size / 2); g.scale(size / 51, size / 51);
	g.fillStyle = color; g.fill(new Path2D("M10.006 33.915L20.0631 28.305L20.2162 27.795L20.0631 27.54H19.5526L17.8679 27.438L12.1501 27.285L7.14715 27.03L2.2973 26.775L1.07207 26.52L0 24.99L0.102102 24.225L1.12312 23.562L2.6036 23.664L5.81982 23.919L10.6697 24.225L14.1922 24.429L19.3994 25.041H20.2162L20.3183 24.684L20.0631 24.48L19.8589 24.276L14.8048 20.91L9.39339 17.34L6.53453 15.249L5.003 14.229L4.23724 13.209L3.93093 11.067L5.30931 9.537L7.1982 9.69L7.65766 9.792L9.54655 11.271L13.6306 14.382L18.8889 18.36L19.6547 18.972L19.961 18.768L20.012 18.615L19.6547 18.054L16.8468 12.75L13.7838 7.446L12.4054 5.253L12.048 3.927C11.8949 3.417 11.8438 2.907 11.8438 2.397L13.3754 0.255L14.2943 0L16.4384 0.306L17.2553 1.02L18.5826 4.08L20.6757 8.823L23.994 15.249L25.015 17.187L25.5255 18.921L25.6787 19.431H26.036V19.176L26.2913 15.504L26.8018 11.067L27.3123 5.355L27.4655 3.723L28.2823 1.785L29.8138 0.765L31.1411 1.326L32.1622 2.805L32.009 3.723L31.4474 7.65L30.1201 13.821L29.3544 18.003H29.8138L30.3243 17.442L32.4174 14.688L35.9399 10.302L37.4715 8.517L39.3093 6.63L40.4835 5.712H42.6787L44.2613 8.109L43.5465 10.608L41.3003 13.464L39.4114 15.861L36.7057 19.482L35.0721 22.389L35.2252 22.593H35.5826L41.7087 21.267L44.976 20.706L48.8559 20.043L50.6426 20.859L50.8468 21.675L50.1321 23.409L45.9459 24.429L41.045 25.449L33.7447 27.132L33.6426 27.183L33.7447 27.336L37.012 27.642L38.4414 27.744H41.9129L48.3453 28.254L50.03 29.274L51 30.651L50.8468 31.671L48.2432 32.997L44.7718 32.181L36.6036 30.243L33.8468 29.58H33.4384V29.784L35.7868 32.079L40.024 35.904L45.4354 40.851L45.6907 42.075L45.027 43.095L44.3123 42.993L39.6156 39.423L37.7778 37.893L33.6937 34.425H33.4384V34.782L34.3574 36.159L39.3604 43.656L39.6156 45.951L39.2583 46.665L37.9309 47.175L36.5526 46.869L33.5916 42.789L30.5285 38.199L28.1291 34.017L27.8739 34.221L26.3934 49.623L25.7297 50.388L24.1982 51L22.9219 49.98L22.2072 48.45L22.9219 45.288L23.7387 41.208L24.4024 37.944L25.015 33.915L25.3724 32.589V32.487H25.015L21.952 36.72L17.3574 42.993L13.6817 46.869L12.8138 47.226L11.2823 46.461L11.4354 45.033L12.2523 43.86L17.3574 37.332L20.4204 33.303L22.4625 30.957L22.4114 30.702H22.2583L8.78078 39.474L6.38138 39.78L5.36036 38.76L5.46246 37.23L5.97297 36.72L10.0571 33.915H10.006Z"));
	g.restore();
}

/* ------------------------------------------------------------------ the terminal screen: globe idle UI */
// The artwork is drawn once on a canvas; the globe's turning meridians and the blinking cursor are drawn over it by a
// shader, into the texture the terminal's glass shows. Redrawing and uploading the whole canvas for every step of the
// animation took Safari about 35 ms each time.
function makeScreen() {
	const c = document.createElement("canvas");
	const g = c.getContext("2d");
	const art = new THREE.CanvasTexture(c);          // read as plain sRGB numbers, so the lines blend as they would on a canvas
	art.flipY = false;
	art.generateMipmaps = false;
	art.minFilter = art.magFilter = THREE.NearestFilter;
	const target = new THREE.WebGLRenderTarget(2, 2, {
		depthBuffer: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 16,
		generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
	});
	const uniforms = {
		tArt: { value: art }, uTime: { value: 0 }, uSize: { value: new THREE.Vector2(2, 2) },
		uGlobe: { value: new THREE.Vector4() },         // centre x, y, radius x, y
		uBand: { value: 0 },                            // half the height kept clear for the wordmark
		uCursor: { value: new THREE.Vector4() },        // x, y, width, height
	};
	const amberRgb = [1, 3, 5].map((i) => (parseInt(COLORS.amber.slice(i, i + 2), 16) / 255).toFixed(4)).join(", ");
	const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
		uniforms, depthTest: false, depthWrite: false,
		vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
		fragmentShader: `
			varying vec2 vUv;
			uniform sampler2D tArt; uniform float uTime, uBand; uniform vec2 uSize; uniform vec4 uGlobe, uCursor;
			const vec3 AMBER = vec3(${amberRgb});
			float edge(float d, float sigma){ return 0.5 + 0.5 * tanh(clamp(d / sigma * 0.85, -8.0, 8.0)); }   // a blurred edge
			void main(){
				vec2 p = vUv * uSize;                                       // canvas pixels, y down
				vec3 col = texture2D(tArt, vUv).rgb;
				float h = uSize.y, glow = 0.0, line = 0.0;
				vec2 q = (p - uGlobe.xy) / uGlobe.zw;
				if (dot(q, q) < 1.0 && abs(p.y - uGlobe.y) > uBand) {
					float wide = h * 0.0025, blur = h * 0.0025, r = sqrt(max(1.0 - q.y * q.y, 1e-4));
					for (int k = 0; k < 10; k++) {
						float longitude = uTime * 0.35 + float(k) * 0.6283185;
						if (cos(longitude) <= 0.0) continue;
						float x = uGlobe.z * sin(longitude);
						float slope = x * q.y / (uGlobe.w * r);
						float d = abs(p.x - uGlobe.x - x * r) / sqrt(1.0 + slope * slope);
						line = max(line, clamp(wide - d + 0.5, 0.0, 1.0));
						glow = max(glow, edge(d + wide, blur) - edge(d - wide, blur));
					}
					line *= 0.82; glow *= 0.82;
				}
				if (mod(floor(uTime * 1.6), 2.0) < 1.0) {
					vec2 a = p - uCursor.xy, b = uCursor.xy + uCursor.zw - p;
					float s = h * 0.006;
					glow = max(glow, (edge(a.x, s) + edge(b.x, s) - 1.0) * (edge(a.y, s) + edge(b.y, s) - 1.0));
					line = max(line, clamp(min(min(a.x, b.x), min(a.y, b.y)) + 0.5, 0.0, 1.0));
				}
				// the scanlines and vignette lie over the lines too
				float row = mod(floor(p.y), 4.0);
				float over = 1.0 - 0.16 * (row < 0.5 ? 1.0 : row < 1.5 ? 0.6 : 0.0);
				over *= 1.0 - 0.45 * clamp((distance(p, uSize * 0.5) - h * 0.35) / (uSize.x * 0.6 - h * 0.35), 0.0, 1.0);
				col = mix(col, AMBER * over, 1.0 - (1.0 - line) * (1.0 - glow));
				gl_FragColor = sRGBTransferEOTF(vec4(col, 1.0));            // the target stores sRGB and encodes on write
			}`,
	}));
	const flat = new THREE.Scene();
	flat.add(quad);
	const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
	function setAspect(a) {
		c.height = 1440; c.width = Math.round(1440 * a);       // 2x, so the type stays crisp up close
		target.setSize(c.width, c.height);
		uniforms.uSize.value.set(c.width, c.height);
		drawArt();
	}
	function drawArt() {
		const w = c.width, h = c.height, m = h * 0.075, amber = COLORS.amber;
		const bg = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.62);
		bg.addColorStop(0, "#22130c"); bg.addColorStop(1, "#0b0604");
		g.fillStyle = bg; g.fillRect(0, 0, w, h);
		g.save();
		g.shadowColor = amber; g.shadowBlur = h * 0.012;
		g.strokeStyle = amber; g.fillStyle = amber;
		// top + bottom status bars
		const fs = h * 0.048;
		g.font = `500 ${fs}px ui-monospace, Menlo, monospace`; g.textBaseline = "middle";
		g.textAlign = "left"; g.fillText("CLAUDE BUILDER CLUB", m * 1.2, m + fs * 0.6);
		g.textAlign = "right"; g.fillText("HACKATHON  04·04·2027", w - m * 1.2, m + fs * 0.6);
		g.lineWidth = h * 0.004; g.globalAlpha = 0.6;
		g.beginPath(); g.moveTo(m, m + fs * 1.5); g.lineTo(w - m, m + fs * 1.5); g.stroke();
		g.beginPath(); g.moveTo(m, h - m - fs * 1.5); g.lineTo(w - m, h - m - fs * 1.5); g.stroke();
		g.globalAlpha = 1;
		g.textAlign = "left"; g.fillText("> apply --mcgill", m * 1.2, h - m - fs * 0.55);
		uniforms.uCursor.value.set(m * 1.2 + g.measureText("> apply --mcgill ").width, h - m - fs * 1.05, fs * 0.55, fs);
		g.textAlign = "right"; g.fillText("ONE DAY · BUILD WITH CLAUDE", w - m * 1.2, h - m - fs * 0.55);
		// Keep the silhouette continuous and clip the near-side grid around the wordmark.
		const cx = w / 2, cy = h / 2, ry = h * 0.29, rx = Math.min(ry * 2.15, w * 0.36);
		const bandH = ry * 0.68, bandW = rx * 1.72;
		uniforms.uGlobe.value.set(cx, cy, rx, ry);
		uniforms.uBand.value = bandH / 2;
		const globe = new Path2D();
		globe.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
		g.save();
		g.clip(globe);
		const grid = new Path2D();
		grid.rect(0, 0, w, cy - bandH / 2);
		grid.rect(0, cy + bandH / 2, w, h - cy - bandH / 2);
		g.clip(grid);
		g.shadowBlur = h * 0.005;
		g.lineWidth = h * 0.005;
		g.globalAlpha = 0.82;
		g.beginPath();
		for (const s of [-0.76, -0.43, 0.43, 0.76]) {
			const halfWidth = rx * Math.sqrt(1 - s * s);
			g.moveTo(cx - halfWidth, cy + ry * s);
			g.lineTo(cx + halfWidth, cy + ry * s);
		}
		g.stroke();
		g.restore();
		g.lineWidth = h * 0.007;
		g.stroke(globe);
		g.shadowBlur = h * 0.012;
		g.fillStyle = amber;
		const fam = '"Avenir Next", Futura, "Helvetica Neue", Arial, sans-serif';
		let size = bandH * 0.62;
		g.font = `700 ${size}px ${fam}`;
		const total = g.measureText("CLAUDE").width + g.measureText("BUILDERS").width + size * 0.9;
		if (total > bandW * 0.92) { size *= (bandW * 0.92) / total; g.font = `700 ${size}px ${fam}`; }
		const lw = g.measureText("CLAUDE").width, rw = g.measureText("BUILDERS").width, gp = size * 0.9;
		const x0 = cx - (lw + rw + gp) / 2;
		g.textAlign = "left"; g.textBaseline = "middle";
		g.fillText("CLAUDE", x0, cy + size * 0.04);
		g.fillText("BUILDERS", x0 + lw + gp, cy + size * 0.04);
		spark(g, x0 + lw + gp / 2, cy, size * 0.62, amber);
		g.restore();
		// scanlines + soft vignette
		g.fillStyle = "rgba(0,0,0,0.16)";
		for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.6);
		const vg = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.6);
		vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.45)");
		g.fillStyle = vg; g.fillRect(0, 0, w, h);
		art.needsUpdate = true;
	}
	setAspect(2.9);
	return {
		texture: target.texture,
		setAspect,
		/** Draw the screen as it is `t` seconds in. */
		tick(renderer, t) {
			uniforms.uTime.value = t;
			renderer.setRenderTarget(target);
			renderer.render(flat, ortho);
			renderer.setRenderTarget(null);
		},
	};
}

// room sky: white at the top, warming to a pale cream towards the horizon
function roomSky() {
	// the sun sits low on the right: brightest there, falling off to a soft warm grey up and to the left
	const c = document.createElement("canvas"); c.width = 320; c.height = 180;
	const g = c.getContext("2d");
	const base = g.createLinearGradient(0, 0, 0, 180);
	base.addColorStop(0, "#f4efe6"); base.addColorStop(1, "#fbf6ec");
	g.fillStyle = base; g.fillRect(0, 0, 320, 180);
	const sun = g.createRadialGradient(236, 118, 0, 236, 118, 240);
	sun.addColorStop(0, "rgba(255,253,246,1)"); sun.addColorStop(0.45, "rgba(255,250,240,0.7)"); sun.addColorStop(1, "rgba(255,250,240,0)");
	g.fillStyle = sun; g.fillRect(0, 0, 320, 180);
	return tex(c, { flip: true });
}

/* ------------------------------------------------------------------ post: warm grade, glare, film grain */
function makePost() {
	const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: QUALITY.samples });
	const uniforms = {
		tScene: { value: target.texture },
		uRes: { value: new THREE.Vector2(2, 2) },
		uTime: { value: 0 },
		uView: { value: new THREE.Vector3(1, 1, 0) },   // the stage within the canvas: scale and shift (only differs for ?still)
		uRetro: { value: 1 },      // strength of the warm grade and haze (fades out on the dive)
		uWarm: { value: WARMTH },    // how much of the warm split-tone and orange veil
		// the colour the darks lean to
		uLift: { value: new THREE.Vector3(0.012, 0.008, 0.005) },
		uDarkTone: { value: new THREE.Vector3(1.06, 1.0, 0.93) },
		uBloom: { value: 0 },
		tBloom: { value: null },     // soft warm bloom off the bright window and the screen
	};
	const vertexShader = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
	const mat = new THREE.ShaderMaterial({
		uniforms,
		vertexShader,
		fragmentShader: `
			varying vec2 vUv;
			uniform sampler2D tScene; uniform vec2 uRes; uniform float uTime;
			float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
			float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
				return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
			uniform float uRetro; uniform float uWarm; uniform vec3 uView; uniform vec3 uLift; uniform vec3 uDarkTone;
			uniform float uBloom; uniform sampler2D tBloom;
			void main(){
				vec3 col = texture2D(tScene, vUv).rgb;
				// bloom: what is brighter than paper spills a warm haze round itself (the bright pass, read from its
				// blurred mip levels: smooth at any radius, no ghost copies)
				if (uBloom > 0.0) {
					vec3 bl = textureLod(tBloom, vUv, 0.5).rgb * 0.5 + textureLod(tBloom, vUv, 1.5).rgb * 0.35 + textureLod(tBloom, vUv, 2.5).rgb * 0.15;   // tight: no haze
					col += bl * uBloom * vec3(1.0, 0.84, 0.64) * 2.0;
				}

				vec2 st = (vUv - 0.5) * uView.xy + vec2(0.5, 0.5 - uView.z);      // where this is on the stage
				float air = 1.0 - 0.85 * smoothstep(0.52, 0.94, st.y);
				float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
				// split-tone (matches the Figma colour study): shadows lean plum/maroon, lit areas golden-orange
				vec3 tone = mix(vec3(0.97, 0.98, 1.18), vec3(1.08, 0.99, 0.6), smoothstep(0.012, 0.12, lum));
				col *= mix(vec3(1.0), tone, uRetro * uWarm);
				col = max(mix(vec3(lum), col, 1.0 + 0.2 * uRetro), 0.0);              // richer colour in the light
				col += uLift * air * uRetro * uWarm;                     // plum lift: shadows never go black or brown
				float dk = 1.0 - smoothstep(0.0, 0.07, lum);                         // the darks: muted, plum (not brown) like the colour study
				col = mix(col, vec3(lum) * uDarkTone, 0.12 * dk * uRetro * uWarm);   // light touch: the shadows keep their own hue
				col += uLift * vec3(0.35, 0.44, 0.68) * dk * uRetro;
				col = mix(col, vec3(0.46, 0.22, 0.07), 0.015 * air * uRetro * uWarm);          // the faintest warm air

				// a whisper of tooth + grain, warm vignette
				vec2 p = vUv * uRes;
				float tooth = noise(p / 2.2) * 0.6 + noise(p / 7.0) * 0.4;
				col *= 0.985 + 0.03 * tooth;
				col += (hash(floor(vUv * uRes) + fract(uTime)) - 0.5) * 0.016 * (0.4 + lum);   // fine film grain, strongest in the mid-tones
				float vig = smoothstep(1.15, 0.35, length((st - 0.5) * vec2(1.25, 1.0)));
				float vk = mix(0.8, 1.0, vig);
				col = col * vk + uLift * 0.85 * (1.0 - vk) * uRetro;   // edges fall off into deep plum, not black
				gl_FragColor = vec4(col, 1.0);
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
				// AgX "punchy": a gentle S-curve and a touch more saturation after the tone map
				{
					vec3 c = gl_FragColor.rgb;
					c = mix(c, c * c * (3.0 - 2.0 * c), 0.5);
					float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
					gl_FragColor.rgb = clamp(mix(vec3(l), c, 1.3), 0.0, 1.0);
				}
			}`,
		depthTest: false, depthWrite: false,
	});
	// the bright pass for the bloom, at a fixed small size with mipmaps: the final pass reads its blurred levels
	const bloomRT = new THREE.WebGLRenderTarget(512, 288, {
		type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true,
		minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
	});
	uniforms.tBloom.value = bloomRT.texture;
	const bright = new THREE.ShaderMaterial({
		uniforms,
		vertexShader,
		fragmentShader: `varying vec2 vUv; uniform sampler2D tScene;
			void main(){ vec3 c = texture2D(tScene, vUv).rgb; gl_FragColor = vec4(max(c - vec3(0.95), 0.0), 1.0); }`,
		depthTest: false, depthWrite: false,
	});
	const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
	const flat = new THREE.Scene();
	flat.add(quad);
	const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
	return {
		uniforms,
		target,
		/** Canvas size, in pixels. */
		setSize(w, h) { uniforms.uRes.value.set(w, h); target.setSize(w, h); },
		render(renderer, scene, camera) {
			renderer.setRenderTarget(target);
			renderer.render(scene, camera);
			if (uniforms.uBloom.value > 0) {
				quad.material = bright;
				renderer.setRenderTarget(bloomRT);
				renderer.render(flat, ortho);
				quad.material = mat;
			}
			renderer.setRenderTarget(null);
			renderer.render(flat, ortho);
		},
	};
}

/* ------------------------------------------------------------------ small helpers */
function contactShadow(w, d, tight = false) {
	const c = document.createElement("canvas"); c.width = c.height = 256;
	const g = c.getContext("2d");
	// tight: a smaller blur, for props, so the darkest part hugs the footprint (ambient occlusion rather than a halo)
	// drawn as the canvas shadow of a shape parked off the canvas: Safari has no canvas blur filter. shadowBlur is twice
	// the blur radius a filter would take.
	const off = 1000;
	g.shadowBlur = tight ? 20 : 32; g.shadowOffsetX = off; g.shadowColor = tight ? "rgba(16,8,4,0.95)" : "rgba(20,6,4,0.9)";
	g.fillStyle = "#000";
	g.beginPath(); g.roundRect(36 - off, 40, 184, 176, tight ? 60 : 24); g.fill();
	const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.35, d * 1.45),
		new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, opacity: tight ? 0.7 : 0.85 }));
	m.rotation.x = -Math.PI / 2;
	m.position.y = 0.0008;
	m.renderOrder = 1;
	return m;
}

function mulberry(a) {
	return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
