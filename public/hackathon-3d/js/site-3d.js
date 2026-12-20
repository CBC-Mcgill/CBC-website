// CBC hero: a painterly 3D desk scene.
// Wall = scanned CC0 brick, lit by the lamp (static). Desk, terminal and props = assets/cbc-desk-scene.glb
// (the pond hero loads assets/cbc-terminal.glb, the Terminal node alone pruned out of it).
// Load: the scene fills the screen under the site header from the first frame.
// Scroll: the camera then orbits round until it is square to the terminal (the scene stays put), dives into the screen,
// then the "Dither fade" transition (dive.js) hands off to About. Without it, .screen-fill fades across instead.
// Painterly look = brush-stroke albedo breakup + soft rim light on every material, then a Kuwahara filter + paper grain.
// (The earlier terminal-only version lives in site-3d-terminal.js.)
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createDive } from "./dive.js?v=9";
import { makeRoom, REF as ROOM_REF } from "./hero-room.js?v=30";

// Everything that outlives a mount registers a cleanup here; HackathonRuntime.tsx runs them on unmount.
const cleanups = (window.__hackathonCleanups ??= []);
const root = document.querySelector(".hk");      // page wrapper: scoped CSS plus the scroll-ready / dive classes
const journey = document.querySelector(".journey");
const stage = document.querySelector(".stage");
const canvas = document.querySelector(".terminal-3d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => v * v * (3 - 2 * v);
const smoothRange = (v, a, b) => ease(clamp((v - a) / (b - a)));
const RAD = Math.PI / 180;
const ASSET_V = "24";
const HERO_ART = "/hackathon-3d/assets/hero/";   // the backdrop art (?hero=2|3)
const imgCache = new Map();                      // url -> Promise<Image>, so shared art loads once                    // bump after re-exporting the .glb (busts the browser cache)
// weathering (?hero=2|3): declared up here because the plinth is weathered too, and it is built before the model loads
const DECAL_RECT = [-0.15, 0.05, -0.03, 0.152];     // world z0, y0, z1, y1 on the right flank (x > 0)
const STRIPE_RECT = [-0.15, 0.007, 0.15, 0.026];      // world x0, y0, x1, y1 on the front lip under the keys (z > 0.08)
let weatherTex = null;
const TERM_FRAME = new THREE.Matrix4();          // world -> the terminal's original pose (see the room's Terminal_Anchor)
const DEBUG_NOPOST = new URLSearchParams(location.search).has("nopost");   // ?nopost = skip the paint filter (perf check)
// Which hero: "pond" = the terminal alone on clean still water, lit from above; "desk" = the full desk scene.
// ?hero=desk / ?hero=pond overrides it for a side-by-side check.
const HERO_PARAM = new URLSearchParams(location.search).get("hero");
const HERO = HERO_PARAM === "desk" ? "desk" : "pond";
// The hero is the room (hero-room.js: desk, round window, distant city). ?hero=1|2|3|pond|desk keep the earlier
// heroes for reference.
const ROOM = !HERO_PARAM || HERO_PARAM === "room";
// ?pose=ref (with ?hero=room) holds the camera at the painting's own viewpoint, to compare the model against it
const REF_POSE = ROOM && new URLSearchParams(location.search).get("pose") === "ref";
const POND = HERO === "pond";
// Render budget. The picture is low-res by design (2 px blocks), so it needs far fewer pixels than a retina screen has.
const QUALITY = {
	output: 1.5,       // most canvas pixels per CSS px
	scene: 1.25,       // most 3D pixels per CSS px, before the paint filter
	samples: 4,        // antialiasing on the 3D pass
	idleMs: 48,        // while nobody scrolls, redraw about 20 times a second (the screen's own pace)
};

/* ------------------------------------------------------------------ tuning */
const POSE = {
	fov: 24,
	startYaw: 22 * RAD,         // camera starts off to the right (shows the terminal's right flank), orbits to 0
	startElev: 10 * RAD,         // camera height at the start
	startWidth: 1.0,           // metres of desk across the viewport at the start (desktop)
	startWidthMobile: 0.5,
	startHeight: 0.52,         // and at least this much of the scene top to bottom, so the short opening frame holds it
	mobileDrop: [-0.05, 0.08], // portrait: the desk's offset down, as a share of the frame height: framed, then full screen
	startTarget: [0, 0.15, -0.03],
	fillOverscan: 0.9,
	diveMinScreenShare: 0.5,    // with the dive: never end closer than this share of the glass width (keeps the wordmark on phones)
	paint: 1.6,                 // Kuwahara spread in px at the start (0 = off); fades to 0 as we dive into the screen
	pixel: 2,                   // retro pixel block in CSS px for the hero (1 = off); drops back to native as we dive
};
// The room opens on the painting's own viewpoint (hero-room.js REF): square to the window, 5.5° down, 1.44 m back
// on a 16:9 screen (wider or narrower screens pull back just enough to keep the same picture in frame). The scroll
// then runs the same aim and dolly into the screen; with no starting yaw there is no orbit.
if (ROOM) Object.assign(POSE, {
	startYaw: 0,
	startElev: 5.5 * RAD,
	startTarget: [0.01, 0.2, -0.03],
	startWidth: 2 * 1.44 * Math.tan(12 * RAD) * 16 / 9,
	startHeight: 2 * 1.44 * Math.tan(12 * RAD),
});
// Scroll positions. "plain" is the fallback, in shares of the journey (0..1). "dive" is in svh scrolled
// (100 = one screen), so each stretch can be retimed without moving the others.
const PATH = {
	plain: { glow: [0, 0.02, 0.05, 0.1], fade: [0.015, 0.055], center: [0.02, 0.11], turn: [0.12, 0.5], aim: [0.15, 0.74], dolly: (p) => smoothRange(p, 0.32, 0.92), labels: [0.015, 0.22] },
	dive: {
		length: 258,                  // total scroll; dive.css takes the journey height from this
		// first the room fades to white round the terminal (fade), then the camera moves in
		// first a warm glow pops round the terminal (glow: in, hold, out), the room fades out fast and smooth (fade)
		// while the terminal glides to the middle of the frame (center), then the camera turns and moves in
		glow: [0, 5, 12, 26], fade: [4, 14], center: [6, 30], turn: [33, 105], aim: [40, 125], labels: [1.5, 22],
		// [scroll, zoom]: move in, ease to a slow creep as the first dots show (about 127), then accelerate
		// through the break up. The last stop must come before the shader reaches 0.5 (about 187), where it
		// holds the final frame.
		dolly: (s) => glide(s, [[58, 0], [105, 0.2], [160, 0.27], [190, 0.62], [215, 1]]),
		// [scroll, shader time]: tease and break up up to the red beam (0.535), then resolve all the way. About opens
		// still (the processor's cover is closed and nothing on it moves), so the shader's last frame, a copy of the
		// section, matches the live section and the hand-off at the end of the journey is seamless.
		// The last stretch is kept short: the frame is pinned while About resolves, so a long one reads as the scroll
		// stalling before the section starts to move.
		transition: [[145, 0], [222.5, 0.535], [258, 0.98]],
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
// wall light falloff by height (metres): full below `from`, down to `left` (share of the light) above `to`
const DUSK = { from: 0.1, to: 0.46, left: 0.08 };
// Terminal skins: ?hero=1 = the original orange terminal on the orange pond, kept for reference;
// ?hero=2 (the default) = "Overgrown": aged cream shell, olive-brown trim, moss on the tops, light rust, a peeling inventory label;
// ?hero=3 = "Oxidised": faded sage-putty shell, rusted iron trim, heavy rust and blue-green oxide, a sprayed stencil.
// Weathering is 2D only (textures in the shader and canvases), no new geometry. The grime is the sections' own
// ram/grime.svg, laid hard-light over the paint as it is on the RAM sticks; the label carries the sections' moss.
const SKIN_ID = { 1: 1, 3: 3 }[new URLSearchParams(location.search).get("hero")] || 2;   // 2 is the chosen look
const SKINS = {
	2: {
		colors: {
			orange: "#cdbd98", orangeEdge: "#e4d6b4", plum: "#3a3122", lid: "#3b3223", bezel: "#2a251d",
			cream: "#e3d8bd", keyOrange: "#b5543a", keyPlum: "#3e3a2b", knob: "#1b1a17",
		},
		rim: "#e8d9b0",                 // the shell's rim light: pale straw instead of orange
		water: "#4b5431", warmth: 0.12, // a still olive pond, and a light warm grade (kept low so the air reads cool, not yellow)
		weather: { grime: 0.85, moss: 0.95, mossBase: 0.9, rust: 0.35, mossA: "#4a5420", mossB: "#7d7838", rustColor: "#7a3d1c" },
		decal: "label", badge: ["#d8c592", "#8a7346"], keyDirt: 0.6,
	},
	3: {
		colors: {
			orange: "#94987c", orangeEdge: "#aeb197", plum: "#4a2c1d", lid: "#5b3824", bezel: "#262320",
			cream: "#d9d0b6", keyOrange: "#9c3f29", keyPlum: "#3d554e", knob: "#1a1816",
		},
		rim: "#d6dccb",
		water: "#34494a", warmth: 0.12,
		weather: { grime: 0.8, moss: 0.35, mossBase: 0.45, rust: 0.75, mossA: "#3f4a22", mossB: "#6b6f34", rustColor: "#6e3317", oxide: "#4f7f78" },
		decal: "stencil", badge: ["#a89878", "#5e4a32"], keyDirt: 0.9,
	},
};
const SKIN = SKINS[SKIN_ID] || null;
// the room hero: the terminal keeps its own paint and weathering; only its light changes. A strong warm rim stands in
// for the sun glowing through the shell's thin edges.
if (SKIN && (!new URLSearchParams(location.search).get("hero") || new URLSearchParams(location.search).get("hero") === "room")) {
	SKIN.rim = "#ffc888";
	SKIN.rimAmt = 0.42;
}
const COLORS = {
	orange: "#dc571b", orangeEdge: "#ffb47c", plum: "#4e222d", lid: "#45202a", bezel: "#4a2330",
	cream: "#eedfcb", keyOrange: "#ef6f22", keyPlum: "#5f2a3e", knob: "#1d1a1c",
	amber: "#ffb347", amberHot: "#ffd08a",
	...(SKIN ? SKIN.colors : {}),
};

/* ------------------------------------------------------------------ stage */
// The stage is pinned under the sticky site header and fills the rest of the screen from the first frame.
// `stuck` is the distance from the top of the screen where it pins (the header height).
const frame = { stuck: 0 };
const moving = () => root.classList.contains("scroll-ready");

// layout reads, only when the layout changes
function measureFrame() {
	frame.stuck = parseFloat(getComputedStyle(stage).top) || 0;
}

// The whole stage is always uncovered: the camera and the paint filter compose the picture inside it.
function openFrame(W, H) {
	return { open: 1, x: 0, y: 0, w: W, h: H };
}

/* ------------------------------------------------------------------ renderer */
let renderer;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
} catch (e) {
	console.warn("WebGL unavailable, keeping the painted scene.", e);
}
if (renderer) init();

function init() {
	const OUT = Math.min(devicePixelRatio, QUALITY.output);
	const SCENE = Math.min(OUT, QUALITY.scene);
	const GRAIN = OUT / Math.min(devicePixelRatio, 2);     // keeps the brush the same size on screen at a lower resolution
	renderer.setPixelRatio(OUT);
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.NeutralToneMapping;
	renderer.toneMappingExposure = 1.3;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;        // filtered PCF at 2K: soft, stable edges (VSM blurred into blotchy bands)
	renderer.shadowMap.autoUpdate = false;               // nothing in the scene moves: shadows are drawn once
	canvas.addEventListener("webglcontextrestored", () => { renderer.shadowMap.needsUpdate = true; });

	const scene = new THREE.Scene();
	scene.background = ROOM ? roomSky() : POND ? skyGradient() : new THREE.Color("#241018");
	if (POND && !ROOM) scene.fog = new THREE.Fog(SKIN ? "#0e100a" : "#161314", 1.0, 3.2);     // the water runs off into the dark gray at the top
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environmentIntensity = 0.1;              // just enough for a rim on curved things; the lamp does the lighting

	const camera = new THREE.PerspectiveCamera(POSE.fov, 1, 0.005, ROOM ? 60 : 20);
	const brush = brushTexture();
	const screen = makeScreen();
	const post = makePost();
	const maskRT = new THREE.WebGLRenderTarget(2, 2);
	post.uniforms.tMask.value = maskRT.texture;
	const state = { ready: false };
	root.style.setProperty("--dive-length", `${PATH.dive.length}svh`);
	const dive = createDive({ stage, source: canvas, about: document.getElementById("about") });

	let pond = null;
	if (POND) {
		const lights = ROOM ? roomLights() : pondLights();
		scene.add(...lights);
		// with a skin: a mossy stone plinth and a 2D backdrop (planes with SVG art); without: the orange pond
		pond = ROOM ? makeRoom((url) => new THREE.TextureLoader().loadAsync(url)) : SKIN ? makeStage() : makePond(scene.environment);
		scene.add(pond.group);
		pond.light = lights[0];
	}
	// lights: warm hemisphere, the desk lamp as a shadow-casting spot, a red-orange fill from the right, soft front fill
	if (!POND) scene.add(new THREE.HemisphereLight(0xffb98a, 0x3c1626, 0.46));
	const lamp = new THREE.SpotLight(0xffc670, 14, 3.2, 0.95, 1.0, 1.2);
	lamp.castShadow = true;
	lamp.shadow.mapSize.set(2048, 2048);
	lamp.shadow.bias = -0.00025;
	lamp.shadow.normalBias = 0.0015;
	lamp.shadow.radius = 3.5;
	lamp.shadow.camera.near = 0.05;
	lamp.shadow.camera.far = 2.5;
	if (!POND) {
		scene.add(lamp, lamp.target);
		const fill = new THREE.DirectionalLight(0xa86a78, 0.42);
		fill.position.set(1.2, 0.6, 0.8);
		scene.add(fill);
		const front = new THREE.DirectionalLight(0xffc48e, 0.36);
		front.position.set(-0.2, 0.5, 1.5);
		scene.add(front);
	}

	// the pond hero shows only the terminal, so it loads cbc-terminal.glb: the same Terminal node cut out of the desk
	// scene (every other node and its textures pruned), 0.9 MB instead of 6.4 MB
	const MODEL = POND ? "cbc-terminal.glb" : "cbc-desk-scene.glb";
	// the room hero waits for room.glb too: it says where the terminal stands (Terminal_Anchor in cbc-hero-room.blend)
	new GLTFLoader().load(`/hackathon-3d/assets/${MODEL}?v=${ASSET_V}`, (gltf) => (ROOM ? pond.ready : Promise.resolve(null)).then((pose) => {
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
		if (ROOM) {
			dressRoom(pond.group, brush);
			// everything in the room can fade to white on scroll, leaving the terminal alone on the page
			pond.group.traverse((o) => {
				if (!o.isMesh) return;
				fadeToWhite(o.material);
				// the city and the window glow are transparent: they fade out early as well, so no cut-outs show mid-fade
				if (o.name === "Buildings" || o.name === "Window_Glow") (state.fadeOut ||= []).push(o.material);
			});
		}
		const mats = makeMaterials(brush, screen, model);
		// pond: keep only the terminal (the desk, wall and props stay out of the scene)
		if (POND) for (const o of [...model.children]) if (o !== term) model.remove(o);
		model.traverse((o) => {
			if (!o.isMesh) return;
			o.castShadow = true;
			o.receiveShadow = true;
			const owner = ownerName(o);
			o.material = mats.byObject[owner] || mats.byMaterial[o.material.name] || mats.generic(o.material);
			if (owner === "Blueprint" || owner.startsWith("Tape")) o.castShadow = false;
			o.layers.enable(1);                                 // layer 1: the terminal alone, for the outline's mask
		});
		scene.add(model);
		model.updateMatrixWorld(true);
		renderer.shadowMap.needsUpdate = true;

		if (!POND) addDesk();
		function addDesk() {
		// the wall: painted brick plane at the desk's back edge
		const bulbPos = model.getObjectByName("Lamp_Bulb").getWorldPosition(new THREE.Vector3());
		const wall = makeWall(model.getObjectByName("Wall_Anchor").getWorldPosition(new THREE.Vector3()).z, brush);
		scene.add(wall.mesh);
		state.wall = wall;

		// lamp: spot from the bulb aimed at the keyboard, plus a soft glow sprite on the bulb
		lamp.position.copy(bulbPos);
		lamp.target.position.set(0.16, 0.0, 0.14);             // pool across the keyboard and out over the front-right of the desk
		const bounce = new THREE.PointLight(0xffbf5a, 0.9, 2.4, 1.0);   // warm spill off the shade + desk: broad, no hotspot
		bounce.position.copy(bulbPos).add(new THREE.Vector3(0.1, 0.12, 0.25));
		scene.add(bounce);
		// soft contact shadows under everything that stands on the desk (grounds the props in one light)
		const blobs = ["Mug", "Calathea_Pot", "Plant_Pot", "Book_0", "Boombox", "Headphones", "Succulent_Pot", "stationery_supplies_pencilcup", "Lamp_Base", "Solder_Base"];
		model.updateMatrixWorld(true);
		model.traverse((o) => {
			if (!o.isMesh || !blobs.some((b) => o.name === b || (o.name.startsWith(b) && !/[a-z]/i.test(o.name.slice(b.length, b.length + 1))))) return;
			const bb = new THREE.Box3().setFromObject(o);
			if (bb.min.y > 0.03 && !o.name.startsWith("Plant_Pot")) return;
			const blob = blobShadow(bb.max.x - bb.min.x, bb.max.z - bb.min.z, o.name.startsWith("Book") ? 0.55 : 0.75);
			blob.position.set((bb.min.x + bb.max.x) / 2, bb.min.y + 0.0009, (bb.min.z + bb.max.z) / 2);
			scene.add(blob);
		});
		}

		// terminal contact shadow rides with the terminal
		const tb = new THREE.Box3().setFromObject(term);
		state.termCentre = tb.getCenter(new THREE.Vector3());
		state.contact = contactShadow(tb.max.x - tb.min.x, tb.max.z - tb.min.z);
		term.add(state.contact);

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
		state.ready = true;
		stage.classList.add("has-3d");
		resize();
	}), undefined, (err) => { dive?.disable(); console.warn("Could not load the 3D scene; keeping the painted one.", err); });

	/* ---------------- layout + scroll */
	let W = 1, H = 1;
	function resize() {
		measureFrame();
		W = stage.clientWidth; H = stage.clientHeight;
		renderer.setSize(W, H, false);
		post.setSize(canvas.width, canvas.height, W * SCENE, H * SCENE);
		maskRT.setSize(Math.round(W * SCENE / 2), Math.round(H * SCENE / 2));
		dive?.resize();
		draw();
	}
	function progress() {
		if (reducedMotion.matches) return 0;
		const distance = Math.max(1, journey.offsetHeight - H);
		return clamp((frame.stuck - journey.getBoundingClientRect().top) / distance);
	}
	const dir = (yaw, elev) => new THREE.Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev));

	function draw() {
		const view = openFrame(W, H);
		if (!state.ready) return;
		const p = progress();
		const diving = Boolean(dive?.active);
		const path = diving ? PATH.dive : PATH.plain;
		const at = diving ? p * path.length : p;                      // in the units of the path
		const turn = smoothRange(at, ...path.turn);
		const aim = smoothRange(at, ...path.aim);
		const dolly = path.dolly(at);
		const fade = ROOM ? smoothRange(at, ...path.fade) : 0;
		ROOM_FADE.value = fade;
		ROOM_FADE_H.value = Math.round(H * SCENE);                     // the scene target's height, for the wipe
		post.uniforms.uClean.value = smoothRange(fade, 0, 0.12);
		for (const m of state.fadeOut || []) if (m.map) m.opacity = 1 - smoothRange(fade, 0, 0.5);
		if (state.contact) state.contact.material.opacity = 0.7 * (1 - 0.75 * smoothRange(fade, 0, 0.3));
		// the subject-lift outline (like holding a subject in Apple Photos): pops in, a shimmer runs round it, fades
		const [g0, g1, g2, g3] = ROOM ? path.glow : [0, 1, 1, 1];
		const glow = ROOM ? smoothRange(at, g0, g1) * (1 - smoothRange(at, g2, g3)) : 0;
		post.uniforms.uOutline.value = glow;
		post.uniforms.uOutlineT.value = smoothRange(at, g0, g3);   // a faint shadow stays to ground it
		const transition = diving ? along(at, path.transition) : 0;

		camera.aspect = view.w / view.h;
		const vfov = camera.fov * RAD, hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
		const width = W < 700 ? POSE.startWidthMobile : POSE.startWidth;
		const d0 = Math.max(width / 2 / Math.tan(hfov / 2), POSE.startHeight / 2 / Math.tan(vfov / 2));
		const fillDistance = Math.min(state.screenW / 2 / Math.tan(hfov / 2), state.screenH / 2 / Math.tan(vfov / 2)) * POSE.fillOverscan;
		const d1 = diving ? Math.max(fillDistance, state.screenW * POSE.diveMinScreenShare / 2 / Math.tan(hfov / 2)) : fillDistance;
		// the terminal glides to the middle of the frame first: the camera keeps its angle and re-centres on it
		const center = ROOM ? smoothRange(at, ...path.center) : 0;
		const target = new THREE.Vector3(...POSE.startTarget).lerp(state.termCentre, center).lerp(state.screenCentre, aim);
		const look = dir(POSE.startYaw * (1 - turn), POSE.startElev).lerp(state.normal, aim).normalize();
		camera.position.copy(target).addScaledVector(look, d0 * Math.pow(d1 / d0, dolly));
		camera.lookAt(target);
		if (REF_POSE) { camera.position.copy(ROOM_REF.position); camera.quaternion.copy(ROOM_REF.quaternion); }
		// portrait: keep the desk clear of the frame's bottom edge, then let it settle lower on the full screen; gone by the dive
		const full = POSE.mobileDrop[1];
		const shift = W < 700 ? full * (1 - aim) : 0;
		camera.setViewOffset(view.w, view.h, -view.x, -view.y - shift * view.h, W, H);
		post.uniforms.uFrame.value.set(view.x / W, 1 - (view.y + view.h) / H, view.w / W, view.h / H);
		camera.updateProjectionMatrix();
		if (POND) {
			// fog starts just past the terminal however far back the camera sits (it sits further back on narrow
			// screens), so the terminal and the bright water round it look the same at every width
			const toTarget = camera.position.distanceTo(target);
			if (scene.fog) {
				scene.fog.near = toTarget + (SKIN ? 0.6 : 0.25);
				scene.fog.far = toTarget + (SKIN ? 3.2 : 2.0);
			}
			// live values from the DialKit panel in development (components/hackathon/HackathonDials.tsx), else the defaults
			const dials = pondDials();
			pond.water?.color.set(dials.scene.water);
			if (!ROOM) pond.light.intensity = dials.scene.light;
			post.uniforms.uWarm.value = dials.scene.warmth;
		}

		const labels = 1 - smoothRange(at, ...path.labels);
		stage.style.setProperty("--scene-labels", labels);
		stage.style.setProperty("--screen-opacity", diving ? 0 : smoothRange(p, 0.88, 0.98));
		stage.toggleAttribute("data-copy-hidden", labels === 0 && !stage.contains(document.activeElement));

		// once the camera has landed the dive reuses its last copy of the frame, so the 3D scene can rest
		const frameKey = `${W}x${H}:${fade.toFixed(4)}:${at.toFixed(2)}:${view.y.toFixed(1)}:${view.w.toFixed(1)}x${view.h.toFixed(1)}:${turn.toFixed(4)}:${aim.toFixed(4)}:${dolly.toFixed(4)}`;
		if (!diving || transition < 0.5 || dive.needsFrame(frameKey)) {
			post.uniforms.uSpread.value = POSE.paint * GRAIN * (1 - Math.pow(dolly, 0.6));
			// no bloom on the room hero: the screen's glow read too strong on the terminal (set ROOM_BLOOM above 0 to bring
			// it back; it eases off as the camera closes in)
			if (ROOM) post.uniforms.uBloom.value = ROOM_BLOOM * (1 - 0.75 * smoothRange(dolly, 0.15, 0.6));
			const retro = 1 - smoothRange(dolly, 0.35, 0.8);
			post.uniforms.uRetro.value = retro;
			// the pond hero is drawn clean: no pixel grid, no reduced palette
			const pixelArt = !POND && retro > 0.5;
			post.uniforms.uPix.value = pixelArt ? Math.max(1, Math.round(POSE.pixel * OUT)) : 1;
			// a canvas smaller than the screen is scaled up hard-edged while it is pixel art, smoothly once it is not
			const scaling = pixelArt ? "pixelated" : "auto";
			if (canvas.style.imageRendering !== scaling) canvas.style.imageRendering = scaling;
			// keep the terminal glass crisp: its on-screen bounds (uv space) skip the pixel grid
			const b = state.screenBox, r = post.uniforms.uSharp.value.set(1, 1, 0, 0), v = new THREE.Vector3();
			for (let i = 0; i < 8; i++) {
				v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera);
				const u = v.x * 0.5 + 0.5, w = v.y * 0.5 + 0.5;
				r.set(Math.min(r.x, u), Math.min(r.y, w), Math.max(r.z, u), Math.max(r.w, w));
			}
			if (DEBUG_NOPOST) renderer.render(scene, camera);
			else {
				if (post.uniforms.uOutline.value > 0.001) {
					// the terminal's silhouette, white on black, for the outline in the post pass
					const bg = scene.background;
					scene.background = MASK_BLACK; scene.overrideMaterial = MASK_WHITE; camera.layers.set(1);
					renderer.setRenderTarget(maskRT); renderer.clear(); renderer.render(scene, camera);
					scene.background = bg; scene.overrideMaterial = null; camera.layers.set(0);
					renderer.setRenderTarget(null);
				}
				post.render(renderer, scene, camera);
			}
			if (diving && transition > 0) dive.capture(frameKey);      // same task as the render, so the pixels are still there
		}
		dive?.draw(transition, post.uniforms.uTime.value);
	}

	let frameId = 0, visible = true, drawnAt = -Infinity, drawnScroll = -1;
	const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
	seen.observe(stage);
	function loop(t) {
		frameId = requestAnimationFrame(loop);
		if (!visible || !state.ready) return;
		// redraw on every scrolled frame, otherwise only as often as something on the desk changes
		const idle = t - drawnAt >= QUALITY.idleMs;
		if (!idle && window.scrollY === drawnScroll) return;
		if (idle) {
			drawnAt = t;
			post.uniforms.uTime.value = t / 1000;
			if (!reducedMotion.matches) screen.tick(t / 1000);

		}
		drawnScroll = window.scrollY;
		draw();
	}
	frameId = requestAnimationFrame(loop);
	cleanups.push(() => { cancelAnimationFrame(frameId); seen.disconnect(); dive?.dispose?.(); renderer.dispose(); });

	const syncMotion = () => { root.classList.toggle("scroll-ready", !reducedMotion.matches); resize(); };
	root.classList.toggle("scroll-ready", !reducedMotion.matches);
	reducedMotion.addEventListener("change", syncMotion);
	window.addEventListener("resize", resize);
	cleanups.push(() => {
		reducedMotion.removeEventListener("change", syncMotion);
		window.removeEventListener("resize", resize);
		root.classList.remove("scroll-ready");
	});
	resize();
}

function ownerName(o) {
	for (let n = o; n; n = n.parent) {
		if (["Keycaps", "Badge", "Mug", "Mug_Handle", "Blueprint", "Screen_Main"].includes(n.name) || n.name.startsWith("Tape")) return n.name;
	}
	return "";
}

/* ------------------------------------------------------------------ painterly materials */
function tex(c, { srgb = true, repeat = false, flip = false } = {}) {
	const t = new THREE.CanvasTexture(c);
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
	t.flipY = flip;
	t.anisotropy = 8;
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
	mat.customProgramCacheKey = () => `paint-${amt}-${scale}-${rim}-${ground}`;
	return mat;
}

/* ------------------------------------------------------------------ weathering (?hero=2|3) */
// Layered on top of paintify, all in world space so it needs no UVs: the sections' grime (hard-light, triplanar),
// low rust blooms that gather towards the base, blue-green oxide, moss on the surfaces that face up and creeping up
// from the foot, and an optional decal projected onto the terminal's right flank (the side the camera opens on).
function weatherTextures() {
	if (weatherTex) return weatherTex;
	// grime: ram/grime.svg rasterised over neutral grey, so the hard-light blend leaves bare paint alone
	const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
	const g = c.getContext("2d");
	g.fillStyle = "#808080"; g.fillRect(0, 0, c.width, c.height);
	const grime = tex(c, { srgb: false });
	grime.wrapS = grime.wrapT = THREE.MirroredRepeatWrapping;    // the sheet is not a tile: mirrored, it repeats without seams
	const img = new Image();
	img.onload = () => { g.drawImage(img, 0, 0, c.width, c.height); grime.needsUpdate = true; };
	img.src = "/hackathon-3d/assets/ram/grime.svg";
	weatherTex = { grime, decal: SKIN.decal === "label" ? labelDecal() : stencilDecal(), stripe: stripeDecal() };
	return weatherTex;
}

function weather(mat, { grime = 1, moss = 1, rust = 1, decal = false, key = "" } = {}) {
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
	const inner = mat.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey ? null : mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => `weather-${SKIN_ID}-${grime}-${moss}-${rust}-${decal}-${key}${inner ? "|" + inner() : ""}`;
	return mat;
}

/* ------------------------------------------------------------------ the room hero: materials and light */
// The painting's room: weathered concrete round the window, a dark worn desk. Same paint and weathering as the
// terminal (paintify + weather), so the room and the computer read as one made thing, plus a tiling surface texture
// (concrete pores, drips and pour lines; wood planks and grain) projected in world space, so no UVs are needed.
function dressRoom(group, brush) {
	const concrete = concreteTexture(), wood = woodTexture();
	const prop = (color, roughness, metalness = 0) => paintify(new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide }), brush, { amt: 0.12, scale: 9, rim: 0.1, ground: 0 });
	// the props carry the same hard-light grime as the sections below the hero (weather), lighter than the terminal's
	const worn = (m, grime = 0.55, rust = 0) => weather(m, { grime, moss: 0, rust, key: "prop" });
	const make = (Mat, o, { paint, surface: [map, scale, depth], wx }) =>
		weather(surface(paintify(new Mat(o), brush, paint), map, scale, depth), wx);
	const mats = {
		Wall: make(THREE.MeshStandardMaterial, { color: "#917e74", roughness: 0.95 },
			{ paint: { amt: 0.2, scale: 3, rim: 0.06, ground: 0 }, surface: [concrete, 0.9, 1], wx: { grime: 0.7, moss: 0.12, rust: 0, key: "room-wall" } }),
		Window_Surround: make(THREE.MeshStandardMaterial, { color: "#ab9787", roughness: 0.92 },
			{ paint: { amt: 0.2, scale: 5, rim: 0.12, ground: 0 }, surface: [concrete, 1.6, 0.8], wx: { grime: 0.6, moss: 0.35, rust: 0, key: "room-ring" } }),
		Window_Frame: make(THREE.MeshStandardMaterial, { color: "#b6a283", roughness: 0.7, metalness: 0.2 },
			{ paint: { amt: 0.15, scale: 8, rim: 0.15, ground: 0 }, surface: [concrete, 2.5, 0.5], wx: { grime: 0.6, moss: 0.1, rust: 0.5, key: "room-frame" } }),
		// oiled, worn planks: a soft sheen that catches the window's light, never a varnished mirror
		Desk_Top: make(THREE.MeshPhysicalMaterial, { color: "#4c3528", roughness: 0.58, clearcoat: 0.4, clearcoatRoughness: 0.45, specularIntensity: 0.6 },
			{ paint: { amt: 0.1, scale: 4, rim: 0.05, ground: 0 }, surface: [wood, 1.6, 1], wx: { grime: 0.15, moss: 0, rust: 0, key: "room-desk" } }),
		// the desk's base: the same worn wood, darker, falling off to a dark grey towards the floor
		Desk_Apron: fadeDown(make(THREE.MeshStandardMaterial, { color: "#2a1d15", roughness: 0.85 },
			{ paint: { amt: 0.12, scale: 4, rim: 0.04, ground: 0 }, surface: [wood, 1.6, 1], wx: { grime: 0.2, moss: 0, rust: 0, key: "room-apron" } }), 0.02, 0.22, "#121212"),
		// desk props, matched by material name: a matte charcoal stoneware mug with a raw clay foot
		Mug_Glaze: worn(paintify(new THREE.MeshStandardMaterial({ color: "#2b2826", roughness: 0.8 }), brush, { amt: 0.12, scale: 9, rim: 0.12, ground: 0 })),
		Mug_Clay: worn(paintify(new THREE.MeshStandardMaterial({ color: "#c2a582", roughness: 0.9 }), brush, { amt: 0.12, scale: 9, rim: 0.08, ground: 0 })),
		// a cloth desk mat, a little darker than the desk, with a soft sheen where the window light grazes it
		Desk_Mat: worn(paintify(new THREE.MeshPhysicalMaterial({ color: "#2f231c", roughness: 0.95, sheen: 0.6, sheenColor: "#6b5444", sheenRoughness: 0.8 }), brush, { amt: 0.12, scale: 6, rim: 0.05, ground: 0 })),
		Paper: worn(prop("#b9ad98", 0.92)),
		Sticky_Yellow: worn(prop("#b5a46f", 0.9)),
		Sticky_Pink: worn(prop("#b09484", 0.9)),
		Lip_Balm: worn(prop("#8f9c93", 0.5)),
		Lip_Balm_Cap: worn(prop("#b8b0a2", 0.5)),
		Key_Brass: worn(prop("#a88a5c", 0.42, 0.9), 0.45, 0.25),
		Key_Steel: worn(prop("#9a968e", 0.38, 0.9), 0.45, 0.25),
		// the books: plain crisp boards with a little dust, thickest on top
		Book_Cover_Dark: worn(dusty(prop("#4a4642", 0.8), 0.2, 0.06, 0.4)),
		Book_Cover_Light: worn(dusty(prop("#8c8274", 0.8), 0.2, 0.06, 0.4)),
		Book_Pages: worn(dusty(prop("#d6cbb4", 0.9), 0.2, 0.08, 0.3)),
		Book_Band: worn(dusty(prop("#9a8660", 0.6), 0.2, 0.06, 0.3)),
		Clip_Box: worn(prop("#7a5a40", 0.85)),
		Clip_Box_Lid: worn(prop("#6a4c36", 0.85)),
		// pen, pencil and camera: plain shapes in flat colours, so the terminal stays the one detailed thing
		Pen_Barrel: worn(prop("#2f3b33", 0.45)),
		Pen_Cap: worn(prop("#2a332d", 0.45)),
		Pen_Trim: worn(prop("#a88a5c", 0.4, 0.8), 0.45, 0.2),
		Pencil_Paint: worn(prop("#8a5a44", 0.7)),
		Pencil_Wood: worn(prop("#c9a882", 0.8)),
		Pencil_Ferrule: worn(prop("#9a968e", 0.5, 0.6)),
		Pencil_Eraser: worn(prop("#b98c84", 0.9)),
		Cam_Body: worn(dusty(prop("#cfc5b2", 0.85), 0.1, 0.03, 0.2)),
		Cam_Top: worn(prop("#8f8a82", 0.45, 0.6), 0.45, 0.15),
		Cam_Lens: worn(prop("#2c2a28", 0.6)),
		Cam_Glass: worn(prop("#3c4247", 0.25)),
	};
	group.traverse((o) => {
		if (!o.isMesh || o.name === "Buildings" || o.name === "Window_Glow") return;
		const matName = (o.material?.name || "").replace(/\.\d+$/, "");
		const m = mats[o.name] || mats[o.name.replace(/_\d+$/, "")] || mats[matName];
		if (m) o.material = m;
		// the cable: a worn warm grey that sits in the light, not a black line
		else if (matName === "Material" || /^B.?zierCurve/.test(o.name))     // the cable (Blender's default material name)
			o.material = worn(paintify(new THREE.MeshStandardMaterial({ color: "#6a6058", roughness: 0.75 }), brush, { amt: 0.12, scale: 9, rim: 0.12, ground: 0 }));
		// the plant and its pot keep their textures, muted and dusted to sit in the room: the pot loses its orange
		else if (matName === "WOODEN_LEGS_POT") o.material = worn(dusty(paintify(o.material, brush, { amt: 0.12, scale: 9, rim: 0.1, ground: 0 }), 0.85, 0.3));
		else if (matName === "POTHOS_Mat") o.material = worn(dusty(paintify(o.material, brush, { amt: 0.12, scale: 9, rim: 0.1, ground: 0 }), 0.4, 0.12));
	});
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
	mat.customProgramCacheKey = () => `dusty${sat}${dust}${top}`;
	return mat;
}

const MASK_BLACK = new THREE.Color("#000"), MASK_WHITE = new THREE.MeshBasicMaterial({ color: "#fff" });

// the room's fade to white (0..1), shared by every room material; set per frame from the scroll in draw(). It is a
// plain fade: the whole room goes to white together, the terminal untouched in front
const ROOM_BLOOM = 0;
const ROOM_FADE = { value: 0 }, ROOM_FADE_H = { value: 1 };
function fadeToWhite(mat) {
	if (mat.userData.fadeToWhite) return;
	mat.userData.fadeToWhite = true;
	const prev = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		prev?.(sh, r);
		sh.uniforms.uRoomFade = ROOM_FADE;
		sh.uniforms.uRoomH = ROOM_FADE_H;
		sh.fragmentShader = sh.fragmentShader
			.replace("void main() {", "uniform float uRoomFade; uniform float uRoomH;\nvoid main() {")
			.replace("#include <dithering_fragment>", `{
	float w = uRoomFade;                                           // a plain, smooth fade (no dither)
	gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), w * step(0.0001, uRoomFade));
}
#include <dithering_fragment>`);
	};
	const inner = mat.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey ? null : mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => `white|${inner ? inner() : prev?.toString() || ""}`;
	mat.needsUpdate = true;
}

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

// recolour the dark leatherette of a textured material to a light cream leather, keeping its grain; the bright
// chrome stays as it is
function lightLeather(mat) {
	const prev = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		prev?.(sh, r);
		sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
{
	float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
	vec3 cream = vec3(0.74, 0.68, 0.58) * (0.8 + 2.0 * lum);
	diffuseColor.rgb = mix(cream, diffuseColor.rgb, smoothstep(0.12, 0.3, lum));
}`);
	};
	const key = mat.customProgramCacheKey?.bind(mat);
	mat.customProgramCacheKey = () => `leather${key ? key() : ""}`;
	return mat;
}

// a tiling colour texture multiplied over a material's colour, projected triplanar in world space (after paintify,
// which declares the world position and normal)
function surface(mat, map, scale, depth = 1) {
	const prev = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh) => {
		prev(sh);
		sh.uniforms.uSurf = { value: map };
		sh.uniforms.uSurfScale = { value: scale };
		sh.uniforms.uSurfDepth = { value: depth };
		sh.fragmentShader = sh.fragmentShader
			.replace("#include <common>", "#include <common>\nuniform sampler2D uSurf; uniform float uSurfScale; uniform float uSurfDepth;")
			.replace("float cbcB = cbcBrush();", `{
	vec3 sw = pow(abs(normalize(vWN)), vec3(4.0)); sw /= (sw.x + sw.y + sw.z);
	vec3 sp = vWP * uSurfScale;
	vec3 st = texture2D(uSurf, sp.zy).rgb * sw.x + texture2D(uSurf, sp.xz).rgb * sw.y + texture2D(uSurf, sp.xy).rgb * sw.z;
	diffuseColor.rgb *= mix(vec3(1.0), st * 1.35, uSurfDepth);
}
float cbcB = cbcBrush();`);
	};
	return mat;
}

// draw `fn` at the 9 offsets of a tile so anything crossing an edge wraps round
function tiled(g, S, fn) {
	for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.save(); g.translate(ox, oy); fn(); g.restore(); }
}

// cast concrete, warm grey: soft mottling, pores, rain drips running down, pour lines and a few hairline cracks
function concreteTexture() {
	const S = 1024, c = document.createElement("canvas"); c.width = c.height = S;
	const g = c.getContext("2d"), rnd = mulberry(23);
	g.fillStyle = "rgb(186,182,176)"; g.fillRect(0, 0, S, S);
	for (let i = 0; i < 260; i++) {
		const x = rnd() * S, y = rnd() * S, r = 40 + rnd() * 190, dark = rnd() < 0.55;
		const col = dark ? "62,52,42" : "240,234,222", a = 0.08 + rnd() * 0.16;
		tiled(g, S, () => {
			const grd = g.createRadialGradient(x, y, 0, x, y, r);
			grd.addColorStop(0, `rgba(${col},${a})`); grd.addColorStop(1, `rgba(${col},0)`);
			g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
		});
	}
	// drips: dark streaks that start at a stain and fade as they run down
	for (let i = 0; i < 90; i++) {
		const x = rnd() * S, y = rnd() * S, l = 120 + rnd() * 420, w = 2 + rnd() * 9, a = 0.1 + rnd() * 0.2;
		tiled(g, S, () => {
			const grd = g.createLinearGradient(0, y, 0, y + l);
			grd.addColorStop(0, `rgba(58,44,32,${a})`); grd.addColorStop(1, "rgba(58,44,32,0)");
			g.fillStyle = grd; g.fillRect(x, y, w, l);
		});
	}
	// pour lines between lifts of the formwork
	for (const y of [0, S / 2]) {
		g.fillStyle = "rgba(50,40,30,0.28)"; g.fillRect(0, y, S, 3);
		g.fillStyle = "rgba(240,232,220,0.18)"; g.fillRect(0, y + 3, S, 2);
	}
	// pores and pits
	for (let i = 0; i < 9000; i++) {
		const x = rnd() * S, y = rnd() * S, r = 0.5 + rnd() * rnd() * 3;
		g.fillStyle = rnd() < 0.8 ? `rgba(40,32,24,${0.25 + rnd() * 0.35})` : `rgba(250,244,232,${0.2 + rnd() * 0.3})`;
		g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
	}
	// hairline cracks
	g.lineWidth = 1.2;
	for (let i = 0; i < 7; i++) {
		let x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI * 2;
		g.strokeStyle = `rgba(36,28,20,${0.3 + rnd() * 0.25})`;
		g.beginPath(); g.moveTo(x, y);
		for (let k = 0; k < 40; k++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 6; y += Math.sin(a) * 6; g.lineTo(x, y); }
		g.stroke();
	}
	return tex(c, { repeat: true });
}

// worn desk planks running left to right: grain, a dark seam between planks, scratches and paler worn patches
function woodTexture() {
	const S = 1024, P = S / 4, c = document.createElement("canvas"); c.width = c.height = S;
	const g = c.getContext("2d"), rnd = mulberry(41);
	for (let p = 0; p < 4; p++) {
		const y0 = p * P, v = 0.85 + rnd() * 0.3;
		g.fillStyle = `rgb(${Math.round(176 * v)},${Math.round(150 * v)},${Math.round(128 * v)})`;
		g.fillRect(0, y0, S, P);
		// grain: long wavy lines, whole waves across the tile so it wraps
		for (let k = 0; k < 46; k++) {
			const y = y0 + rnd() * P, amp = 2 + rnd() * 6, f = 1 + Math.floor(rnd() * 3), ph = rnd() * 6.28;
			g.strokeStyle = rnd() < 0.7 ? `rgba(60,40,26,${0.08 + rnd() * 0.16})` : `rgba(235,214,190,${0.06 + rnd() * 0.1})`;
			g.lineWidth = 0.6 + rnd() * 2.2;
			g.beginPath();
			for (let x = 0; x <= S; x += 8) g.lineTo(x, y + Math.sin((x / S) * 6.283 * f + ph) * amp);
			g.stroke();
		}
		// a knot or two
		for (let k = 0; k < (rnd() < 0.6 ? 1 : 2); k++) {
			const x = rnd() * S, y = y0 + P * (0.25 + rnd() * 0.5);
			for (let r = 3; r < 22; r += 3) {
				g.strokeStyle = `rgba(50,32,20,${0.25 - r * 0.008})`; g.lineWidth = 1.4;
				g.beginPath(); g.ellipse(x, y, r * 2.4, r, 0, 0, Math.PI * 2); g.stroke();
			}
		}
		g.fillStyle = "rgba(24,14,8,0.75)"; g.fillRect(0, y0, S, 3);        // the seam
		g.fillStyle = "rgba(240,220,196,0.12)"; g.fillRect(0, y0 + 3, S, 2);
	}
	// worn patches and scratches
	for (let i = 0; i < 40; i++) {
		const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 120;
		tiled(g, S, () => {
			const grd = g.createRadialGradient(x, y, 0, x, y, r);
			grd.addColorStop(0, "rgba(236,214,186,0.1)"); grd.addColorStop(1, "rgba(236,214,186,0)");
			g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
		});
	}
	g.lineWidth = 0.8;
	for (let i = 0; i < 160; i++) {
		const x = rnd() * S, y = rnd() * S, l = 10 + rnd() * 60, a = (rnd() - 0.5) * 0.6;
		g.strokeStyle = `rgba(200,176,150,${0.04 + rnd() * 0.06})`;
		g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
	}
	return tex(c, { repeat: true });
}

// the painting's light: the sun comes in through the round window, behind and above the terminal, so the terminal
// throws its shadow towards the camera and the wall round the window stays in its own shade. A warm low fill keeps
// the shade readable, a soft front light picks out the keys, and a glow just in front of the opening lights its rim.
function roomLights() {
	const sun = new THREE.DirectionalLight(0xffdcae, 1.6);
	sun.position.set(0.3, 1.35, -2.3);
	sun.target.position.set(0, 0.05, 0);
	sun.castShadow = true;
	// a tight frustum and a big map, so the terminal's shadow edge is smooth rather than stair-stepped
	sun.shadow.mapSize.set(4096, 4096);
	Object.assign(sun.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 1.2, far: 4.2 });
	sun.shadow.bias = -0.0002;
	sun.shadow.normalBias = 0.004;
	sun.shadow.radius = 6;
	const sky = new THREE.HemisphereLight(0xfbe8d0, 0x22180f, 0.42);
	const front = new THREE.DirectionalLight(0xffd8ae, 0.22);
	front.position.set(-0.3, 0.6, 1.5);
	const rim = new THREE.PointLight(0xffd49a, 2.4, 2.2, 1.4);
	rim.position.set(0.01, 0.62, -0.26);
	return [sun, sun.target, sky, front, rim];
}

function makeMaterials(brush, screen, model) {
	const plain = (o, p) => paintify(new THREE.MeshStandardMaterial(o), brush, { ...p, frame: TERM_FRAME });
	// with a skin, the terminal's own parts are weathered (props elsewhere stay as they are)
	const std = SKIN ? (o, p, wx) => (wx ? weather(plain(o, p), wx) : plain(o, p)) : plain;
	const keys = model.getObjectByName("Keycaps");
	const shell = { amt: 0.2, scale: 9, rim: SKIN?.rimAmt ?? 0.22, ...(SKIN ? { rimColor: SKIN.rim } : {}) };
	const tape = () => std({ color: "#e8c77c", roughness: 0.8, transparent: true, opacity: 0.85 }, { amt: 0.1, ground: 0 });
	const byMaterial = {
		Shell_Orange: std({ color: COLORS.orange, roughness: SKIN ? 0.82 : 0.72 }, shell, { decal: true, key: "shell" }),
		Shell_Orange_Edge: std({ color: COLORS.orangeEdge, roughness: SKIN ? 0.8 : 0.7 }, shell, { key: "edge" }),
		Trim_Plum: std({ color: COLORS.plum, roughness: 0.7 }, { amt: 0.25, rim: 0.12 }, { rust: 1.3, moss: 0.6, key: "trim" }),
		Lid_Plum: std({ color: COLORS.lid, roughness: 0.62 }, { amt: 0.25, rim: 0.12 }, { rust: 1.2, key: "lid" }),
		Bezel_Plum: std({ color: COLORS.bezel, roughness: 0.5 }, { amt: 0.18, rim: 0.16 }, { rust: 0.5, moss: 0.4, key: "bezel" }),
		Knob_Black: std({ color: COLORS.knob, roughness: 0.4 }, { amt: 0.1, rim: 0.2 }, { rust: 0.6, moss: 0, key: "knob" }),
		Side_Bar: std({ color: COLORS.knob, roughness: 0.5 }, { amt: 0.1, rim: 0.2 }, { rust: 0.6, moss: 0, key: "bar" }),
		// the dark plate the keycaps sit on (the key well, cut out of the shell in export_terminal_from_room.py)
		Key_Well: std({ color: "#2a2623", roughness: 0.78 }, { amt: 0.14, rim: 0.06, ground: 0 }, { grime: 0.6, rust: 0.25, moss: 0.15, key: "well" }),
		// the side vents' slats, frame and fans: dark iron, rustier than the knob
		Vent_Steel: std({ color: SKIN ? "#37322a" : "#3a3638", roughness: 0.6 }, { amt: 0.18, rim: 0.12 }, { rust: 1.2, moss: 0.3, key: "vent" }),
		Knob_Pointer: std({ color: COLORS.cream, roughness: 0.5 }, { amt: 0.05 }),
		LED_Orange: new THREE.MeshBasicMaterial({ color: COLORS.amberHot, toneMapped: false }),
		Coffee: std({ color: "#25120a", roughness: 0.12 }, { amt: 0.05, ground: 0 }),
		Solder_Coil: std({ color: "#c9c2b8", roughness: 0.3, metalness: 0.9 }, { amt: 0.1, rim: 0.3 }),
		Solder_Iron: std({ color: "#e0611f", roughness: 0.5 }, { amt: 0.18 }),
		Solder_Sponge: std({ color: "#d9a74a", roughness: 0.95 }, { amt: 0.4, scale: 20 }),
		Plant_Soil: std({ color: "#3a2416", roughness: 1 }, { amt: 0.5, scale: 20 }),
	};
	const tinted = (m, tint, p, extra = {}) => std({ map: m.map, color: tint, roughness: 0.7, ...extra }, p);
	return {
		byMaterial,
		byObject: {
			Keycaps: std({ map: tex(keycapAtlas(keys)), roughness: SKIN ? 0.78 : 0.68 }, { amt: 0.1, scale: 14, rim: 0.14, ground: 0 }, { grime: 0.5, moss: 0.08, rust: 0, key: "keys" }),
			Badge: std({ map: tex(badgeCanvas()), roughness: SKIN ? 0.6 : 0.35, metalness: SKIN ? 0.45 : 0.6 }, { amt: 0.05, rim: 0.2, ground: 0 }),
			Blueprint: std({ map: blueprintTexture(), roughness: 0.9, side: THREE.DoubleSide }, { amt: 0.12, ground: 0 }),
			Tape_0: tape(), Tape_1: tape(),
			Screen_Main: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: screen.texture, emissiveIntensity: ROOM ? 1.7 : 1, roughness: 0.55, envMapIntensity: 0.015 }),   // room: hot enough that the amber art blooms
		},
		// everything else carries a hand-painted colour map from the .glb (model/paint_textures.py):
		// only a light brush, the lamp's warm rim and the material's own roughness/metalness on top
		generic(m) {
			const n = m.name || "";
			if (n.includes("lamp_arm_01_light")) return new THREE.MeshBasicMaterial({ color: "#fff1cf", toneMapped: false });
			if (n.includes("lamp_arm") || n === "Lamp_Base") return tinted(m, "#ffffff", { amt: 0.08, rim: 0.3 }, { roughness: 0.42, metalness: 0.35 });
			// leaves carry hand-painted textures (model/paint_leaves.py): only a warm lamp tint and a light touch of brush here
			if (n.includes("leaves")) return tinted(m, "#ffe27c", { amt: 0.06, scale: 18, rim: 0.22, ground: 0 }, { alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78 });
			if (n.includes("calathea")) return tinted(m, "#ffe9a0", { amt: 0.06, scale: 18, rim: 0.2, ground: 0 }, { alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78 });
			if (n.includes("book")) return tinted(m, "#fff0e0", { amt: 0.08, scale: 20 });
			// matte, oiled wood: no hot specular streaks (it read as varnished plastic)
			if (n === "Desk_Wood") return paintify(new THREE.MeshPhysicalMaterial({ map: m.map, color: "#fff0e4", roughness: 0.86, specularIntensity: 0.35 }), brush, { amt: 0.06, scale: 4, rim: 0.06, ground: 0 });
			if (n === "Desk_Wood_Edge") return tinted(m, "#a8705a", { amt: 0.06, scale: 4, rim: 0.05, ground: 0 }, { roughness: 0.88 });
			// clean glazed ceramic: smooth, one soft highlight, no grime
			if (n.startsWith("Mug_")) return tinted(m, "#fffaf2", { amt: 0.02, scale: 10, rim: 0.18, ground: 0.08 }, { roughness: 0.42 });
			if (n === "Mousepad") return paintify(new THREE.MeshPhysicalMaterial({ map: m.map, color: "#8a7e84", roughness: 1, specularIntensity: 0.08 }), brush, { amt: 0.05, rim: 0.04, ground: 0 });
			if (n.startsWith("Paper_") || n.startsWith("Sticky_")) return tinted(m, "#ffffff", { amt: 0.04, rim: 0, ground: 0 }, { roughness: 0.92, side: THREE.DoubleSide });
			// one family of surfaces: nothing mirror-glossy, nothing chalk-dead (metals keep a little sheen)
			const metal = m.metalness ?? 0;
			const rough = metal > 0.5 ? Math.max(0.4, m.roughness ?? 0.5) : Math.min(0.86, Math.max(0.55, m.roughness ?? 0.7));
			return tinted(m, "#ffffff", { amt: 0.07, scale: 12, rim: 0.14 }, { roughness: rough, metalness: Math.min(metal, 0.6) });
		},
	};
}

/* ------------------------------------------------------------------ canvases: keycaps, badge, blueprint */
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
			if (SKIN) keyDirt(g, rnd, x0, y0, ww, cell, SKIN.keyDirt);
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

// the peeling inventory label on the right flank (?hero=2): yellowed paper, a faded rust-red band, a barcode,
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
		g.fillText("SER  04-07-2027", L + 22, T + 130);
		g.fillText("PROPERTY OF MCGILL", L + 22, T + 162);
		g.fillRect(L + 22, T + 182, R - L - 44, 3);
		for (let x = L + 22; x < R - 30; x += 3 + Math.floor(rnd() * 3) * 2) {   // barcode
			const bw = 2 + Math.floor(rnd() * 3) * 2;
			g.fillRect(x, T + 198, bw, 74); x += bw;
		}
		g.font = '500 16px ui-monospace, Menlo, monospace'; g.fillText("0 4 0 7 2 0 2 7 1 3", L + 26, T + 290);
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
	const img = new Image();
	img.onload = () => draw(img);
	img.src = "/hackathon-3d/assets/ram/moss-bottom-right.svg";
	return t;
}

// the printed stripe on the front lip: a few colour bands and a model number, scuffed through to the shell
function stripeDecal() {
	const W = 1024, H = 64, c = document.createElement("canvas"); c.width = W; c.height = H;
	const g = c.getContext("2d"), rnd = mulberry(5);
	const bands = SKIN_ID === 3 ? ["#9c3f29", "#c08a3a", "#4f7f78"] : ["#8e3b24", "#c0822f", "#6b7232"];
	const x0 = W * 0.56, bw = W * 0.3;
	bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(x0, 10 + i * 15, bw, 11); });
	g.fillStyle = SKIN_ID === 3 ? "#2a1c14" : "#3a3022";
	g.font = '700 26px "Helvetica Neue", Arial, sans-serif'; g.textBaseline = "middle";
	g.fillText("MODEL 27", x0 + bw + 18, H / 2 + 1);
	g.globalCompositeOperation = "destination-out";
	for (let i = 0; i < 180; i++) { g.globalAlpha = 0.3 + rnd() * 0.7; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 2 + rnd() * 14, 1 + rnd() * 4, rnd() * 0.6 - 0.3, 0, Math.PI * 2); g.fill(); }
	return tex(c);
}

// a sprayed stencil on the right flank (?hero=3): "CBC 27" through a stencil, overspray, a worn hazard band, rust runs
function stencilDecal() {
	const W = 512, H = 470, c = document.createElement("canvas"); c.width = W; c.height = H;
	const g = c.getContext("2d"), rnd = mulberry(77);
	// hazard band along the bottom, mostly worn away
	g.save();
	g.beginPath(); g.rect(30, H - 120, W - 60, 56); g.clip();
	for (let x = -60; x < W; x += 56) {
		g.fillStyle = "#c9a43c"; g.beginPath(); g.moveTo(x, H - 64); g.lineTo(x + 28, H - 64); g.lineTo(x + 84, H - 120); g.lineTo(x + 56, H - 120); g.fill();
	}
	g.globalCompositeOperation = "destination-out";
	for (let i = 0; i < 260; i++) { g.globalAlpha = 0.3 + rnd() * 0.6; g.beginPath(); g.ellipse(rnd() * W, H - 120 + rnd() * 56, 3 + rnd() * 18, 2 + rnd() * 8, rnd() * 3, 0, Math.PI * 2); g.fill(); }
	g.restore();
	// the stencil: overspray haze first, then the letters with stencil bridges cut through them
	const ink = "#2a1c14";
	g.save();
	g.font = '900 150px "Arial Black", "Helvetica Neue", Arial, sans-serif';
	g.textAlign = "center"; g.textBaseline = "middle";
	g.filter = "blur(9px)"; g.globalAlpha = 0.35; g.fillStyle = ink; g.fillText("CBC", W / 2, 150);
	g.filter = "none"; g.globalAlpha = 0.86; g.fillText("CBC", W / 2, 150);
	g.font = '900 96px "Arial Black", "Helvetica Neue", Arial, sans-serif';
	g.filter = "blur(7px)"; g.globalAlpha = 0.3; g.fillText("27", W / 2, 278);
	g.filter = "none"; g.globalAlpha = 0.82; g.fillText("27", W / 2, 278);
	g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1;
	for (const y of [150, 278]) for (let x = 60; x < W - 40; x += 62) g.fillRect(x, y - 3, 9, 6);
	g.fillRect(0, 148, W, 5);
	// wear: chips and scratches back to bare metal
	for (let i = 0; i < 340; i++) { g.globalAlpha = 0.2 + rnd() * 0.7; g.beginPath(); g.ellipse(rnd() * W, 60 + rnd() * 280, 1 + rnd() * 9, 1 + rnd() * 4, rnd() * 3, 0, Math.PI * 2); g.fill(); }
	g.restore();
	// rust runs down from the letters
	g.save(); g.lineCap = "round";
	for (let i = 0; i < 16; i++) {
		const x = 70 + rnd() * (W - 140), y = 190 + rnd() * 120, l = 40 + rnd() * 90;
		const run = g.createLinearGradient(0, y, 0, y + l);
		run.addColorStop(0, "rgba(110,51,23,0.55)"); run.addColorStop(1, "rgba(110,51,23,0)");
		g.strokeStyle = run; g.lineWidth = 2 + rnd() * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y + l); g.stroke();
	}
	g.restore();
	return tex(c);
}

function badgeCanvas() {
	const c = document.createElement("canvas"); c.width = 1024; c.height = 84;
	const g = c.getContext("2d");
	const [hi, lo] = SKIN ? SKIN.badge : ["#e7d3a6", "#a88655"];   // a plain plate, no lettering
	const grd = g.createLinearGradient(0, 0, 0, 84);
	grd.addColorStop(0, hi); grd.addColorStop(1, lo);
	g.fillStyle = grd; g.fillRect(0, 0, 1024, 84);
	if (SKIN) {                                     // tarnish: dark pits, green verdigris in the low spots, rubbed edges
		const rnd = mulberry(9);
		for (let i = 0; i < 160; i++) {
			g.globalAlpha = 0.1 + rnd() * 0.3;
			g.fillStyle = rnd() < 0.7 ? "#3a2614" : SKIN_ID === 3 ? "#4f7f78" : "#5d6a3a";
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

function blueprintTexture() {
	const c = document.createElement("canvas"); c.width = 1024; c.height = 760;
	const g = c.getContext("2d"), rnd = mulberry(21);
	g.fillStyle = "#efd9b8"; g.fillRect(0, 0, c.width, c.height);
	for (let i = 0; i < 300; i++) { g.globalAlpha = 0.05; g.fillStyle = rnd() < 0.5 ? "#fff3df" : "#b8875a"; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 760, 40, 8, -0.3, 0, 7); g.fill(); }
	g.globalAlpha = 1;
	const t = tex(c);
	const img = new Image();
	img.onload = () => {                                    // the real terminal drawing, inked in sepia
		g.save(); g.globalAlpha = 0.85; g.globalCompositeOperation = "multiply";
		g.filter = "sepia(1) saturate(0.8) contrast(1.1)";
		g.drawImage(img, 30, 24, 964, 964 * img.height / img.width);
		g.restore(); t.needsUpdate = true;
	};
	img.src = "/hackathon-3d/assets/blueprint.svg";
	return t;
}

/* ------------------------------------------------------------------ the terminal screen: globe idle UI */
function makeScreen() {
	const c = document.createElement("canvas");
	const g = c.getContext("2d");
	const texture = tex(c);
	let time = 0;
	function setAspect(a) { c.height = 720; c.width = Math.round(720 * a); render(); }
	function render() {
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
		g.textAlign = "right"; g.fillText("HACKATHON  04·07·2027", w - m * 1.2, m + fs * 0.6);
		g.lineWidth = h * 0.004; g.globalAlpha = 0.6;
		g.beginPath(); g.moveTo(m, m + fs * 1.5); g.lineTo(w - m, m + fs * 1.5); g.stroke();
		g.beginPath(); g.moveTo(m, h - m - fs * 1.5); g.lineTo(w - m, h - m - fs * 1.5); g.stroke();
		g.globalAlpha = 1;
		g.textAlign = "left"; g.fillText("> apply --mcgill", m * 1.2, h - m - fs * 0.55);
		if (Math.floor(time * 1.6) % 2 === 0) g.fillRect(m * 1.2 + g.measureText("> apply --mcgill ").width, h - m - fs * 1.05, fs * 0.55, fs);
		g.textAlign = "right"; g.fillText("ONE DAY · BUILD WITH CLAUDE", w - m * 1.2, h - m - fs * 0.55);
		// Keep the silhouette continuous and clip the near-side grid around the wordmark.
		const cx = w / 2, cy = h / 2, ry = h * 0.29, rx = Math.min(ry * 2.15, w * 0.36);
		const bandH = ry * 0.68, bandW = rx * 1.72;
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
		for (let k = 0; k < 10; k++) {
			const longitude = time * 0.35 + (k * Math.PI) / 5;
			const depth = Math.cos(longitude);
			if (depth <= 0) continue;
			const x = rx * Math.sin(longitude);
			g.moveTo(cx, cy - ry);
			for (let i = 1; i <= 32; i++) {
				const latitude = Math.PI * i / 32;
				g.lineTo(cx + x * Math.sin(latitude), cy - ry * Math.cos(latitude));
			}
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
		texture.needsUpdate = true;
	}
	setAspect(2.9);
	return { texture, setAspect, tick(t) { time = t; render(); } };
}

/* ------------------------------------------------------------------ wall: scanned brick (CC0 Poly Haven castle_brick_02_red) */
// a lit plane with the real colour + normal maps, so the lamp rakes across the bricks and mortar; a light brush pass
// keeps it in the painted world. The texture tile is 1.5 x 1.5 m.
function makeWall(z, brush) {
	const WW = 3.6, WH = 2.0, y0 = -0.12, TILE = 1.5;
	const load = (url, srgb) => {
		const t = new THREE.TextureLoader().load(url);
		if (srgb) t.colorSpace = THREE.SRGBColorSpace;
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(WW / TILE, WH / TILE);
		t.anisotropy = 16;
		return t;
	};
	const mat = paintify(new THREE.MeshStandardMaterial({
		map: load(`/hackathon-3d/assets/brick_painted.webp?v=${ASSET_V}`, true),
		normalMap: load(`/hackathon-3d/assets/brick_nor.webp?v=${ASSET_V}`, false),
		normalScale: new THREE.Vector2(1.4, 1.4),
		color: "#f2b48a",                 // pulls the painted brick towards the scene's orange
		roughness: 0.93,
	}), brush, { amt: 0.08, scale: 3, rim: 0, ground: 0 });
	// the lamp's light runs out up the wall, so the top of the room is dark in the scene itself (behind the headline)
	const paint = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh) => {
		paint(sh);
		sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>",
			`outgoingLight *= mix(1.0, ${DUSK.left.toFixed(3)}, smoothstep(${DUSK.from.toFixed(3)}, ${DUSK.to.toFixed(3)}, vWP.y));
#include <opaque_fragment>`);
	};
	mat.customProgramCacheKey = () => "paint-wall";
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(WW, WH), mat);
	mesh.position.set(0, y0 + WH / 2, z);
	mesh.receiveShadow = true;
	return { mesh };
}

// the DialKit panel's values, section by section over the shipped defaults
const POND_DIALS = {
	scene: {
		water: SKIN ? SKIN.water : "#e8330c",
		light: 7.5,           // the spot above the terminal
		warmth: SKIN ? SKIN.warmth : 0.45,   // how much of the warm colour grade reaches the picture
	},
};
function pondDials() {
	const live = window.__pondDials;
	if (!live) return POND_DIALS;
	const out = {};
	for (const k of Object.keys(POND_DIALS)) out[k] = { ...POND_DIALS[k], ...(live[k] || {}) };
	return out;
}

/* ------------------------------------------------------------------ pond: the terminal alone on a still, green pond */
// One shadow-casting spot above the terminal, a soft warm sky fill and a dim front fill so the keys read.
function pondLights() {
	// a little behind and to the left, so the terminal throws its shadow forward-right across the water, towards the camera
	const top = new THREE.SpotLight(SKIN ? 0xf8ecd2 : 0xfff1dc, 7.5, 3, 0.75, 0.9, 1.1);
	top.position.set(-0.4, 1.15, -0.35);
	top.target.position.set(0.05, 0, 0.08);
	top.castShadow = true;
	top.shadow.mapSize.set(2048, 2048);
	top.shadow.bias = -0.0002;
	top.shadow.normalBias = 0.0015;
	top.shadow.radius = 4;
	top.shadow.camera.near = 0.4;
	top.shadow.camera.far = 2.4;
	const sky = SKIN ? new THREE.HemisphereLight(0xd6dccc, 0x142024, 0.36) : new THREE.HemisphereLight(0xffd2b8, 0x3a1410, 0.32);
	const front = new THREE.DirectionalLight(SKIN ? 0xf0d2b4 : 0xffc48e, 0.32);
	front.position.set(-0.2, 0.5, 1.5);
	return [top, top.target, sky, front];
}

// Clean, still water: one wide glossy plane, nothing else in the scene but the terminal.
function makePond(envMap) {
	const group = new THREE.Group();

	// water: a bright orange-red, glossy, brighter in the lamp's pool and fading into the fog
	const water = new THREE.MeshStandardMaterial({ color: "#e8330c", roughness: 0.3, metalness: 0, envMap, envMapIntensity: 0.35 });
	water.onBeforeCompile = (sh) => {
		sh.vertexShader = sh.vertexShader
			.replace("#include <common>", "#include <common>\nvarying vec3 vPondP;")
			.replace("#include <begin_vertex>", "#include <begin_vertex>\nvPondP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
		sh.fragmentShader = sh.fragmentShader
			.replace("#include <common>", "#include <common>\nvarying vec3 vPondP;")
			.replace("#include <opaque_fragment>", `{
	float r = length(vPondP.xz - vec2(0.0, 0.02));
	outgoingLight *= mix(1.0, 0.85, smoothstep(0.3, 1.5, r));
	// a soft sheen of the sky behind, so the surface reads as water and not as floor
	vec3 V = normalize(cameraPosition - vPondP);
	vec3 R = reflect(-V, vec3(0.0, 1.0, 0.0));
	outgoingLight += vec3(1.0, 0.72, 0.5) * pow(max(dot(R, normalize(vec3(0.0, 0.25, -1.0))), 0.0), 3.0) * 0.05;
}
#include <opaque_fragment>`);
	};
	water.customProgramCacheKey = () => "pond-water";
	const surface = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), water);
	surface.rotation.x = -Math.PI / 2;
	surface.receiveShadow = true;
	group.add(surface);

	return { group, water };
}

/* ------------------------------------------------------------------ stage (?hero=2|3): plinth + 2D backdrop */
// The terminal stands on a round mossy stone plinth. Everything behind it is flat: planes carrying SVG art in the
// sections' style (dark riveted panels with screens, paper notes, the About back wall, moss and leaves), set at
// different depths so they slide past each other as the camera turns. Plants are three planes each (back, mid,
// front leaves) a few cm apart and gently curved, so the camera's move reads them as a clump rather than a card.
// Art lives in assets/hero/ (generated SVGs); grime and moss are the sections' own ram/*.svg.
function loadImg(url) {
	if (!imgCache.has(url)) imgCache.set(url, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; }));
	return imgCache.get(url);
}

// a canvas texture drawn once its images arrive (blank, i.e. transparent, until then)
function drawnTexture(w, h, draw, { srgb = true } = {}) {
	const c = document.createElement("canvas"); c.width = w; c.height = h;
	const t = tex(c, { srgb, flip: true });          // canvas top = the top of the plane
	draw(c.getContext("2d"), w, h).then(() => { t.needsUpdate = true; });
	return t;
}

// the sections' grime over whatever is already on the canvas, hard-light like the RAM sticks, only where there is paint
async function grimeOver(g, w, h, amount = 0.9) {
	const grime = await loadImg("/hackathon-3d/assets/ram/grime.svg");
	if (!grime) return;
	g.save(); g.globalCompositeOperation = "source-atop"; g.globalAlpha = amount;
	const tmp = document.createElement("canvas"); tmp.width = w; tmp.height = h;
	const tg = tmp.getContext("2d");
	tg.drawImage(g.canvas, 0, 0);
	tg.globalCompositeOperation = "hard-light"; tg.drawImage(grime, 0, 0, w, h);
	g.drawImage(tmp, 0, 0);
	g.restore();
}

// a CPU-style panel: gunmetal frame with a lit top lip, four screws, the art in a recessed window, grime, maybe moss
function panelTexture(art, { moss = false, seed = 1 } = {}) {
	const W = 768, H = 600, B = 44;
	return drawnTexture(W, H, async (g) => {
		const rnd = mulberry(seed);
		const body = g.createLinearGradient(0, 0, 0, H);
		body.addColorStop(0, "#3d3e38"); body.addColorStop(1, "#22231f");
		g.fillStyle = body; g.beginPath(); g.roundRect(0, 0, W, H, 34); g.fill();
		g.strokeStyle = "rgba(255,240,200,.16)"; g.lineWidth = 3; g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 32); g.stroke();
		g.fillStyle = "#0c0d0a"; g.beginPath(); g.roundRect(B - 8, B - 8, W - 2 * B + 16, H - 2 * B + 16, 18); g.fill();
		const img = await loadImg(HERO_ART + art);
		g.save(); g.beginPath(); g.roundRect(B, B, W - 2 * B, H - 2 * B, 12); g.clip();
		if (img) g.drawImage(img, B, B, W - 2 * B, H - 2 * B);
		const glow = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.6);
		glow.addColorStop(0, "rgba(255,200,110,.06)"); glow.addColorStop(1, "rgba(0,0,0,.45)");
		g.fillStyle = glow; g.fillRect(0, 0, W, H);
		g.restore();
		for (const [x, y] of [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]]) {     // screws
			g.fillStyle = "#18190f"; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill();
			g.fillStyle = "#5b5a50"; g.beginPath(); g.arc(x - 1, y - 1, 8, 0, 7); g.fill();
			g.strokeStyle = "#1a1a14"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 6, y - 6 + rnd() * 3); g.lineTo(x + 6, y + 6 - rnd() * 3); g.stroke();
		}
		await grimeOver(g, W, H, 0.95);
		if (moss) {
			const m = await loadImg("/hackathon-3d/assets/ram/moss-top-left.svg");
			if (m) { const s = W * 0.42; if (moss === "right") { g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(m, 0, 0, s, s * 150 / 280); g.restore(); } else g.drawImage(m, 0, 0, s, s * 150 / 280); }
		}
	});
}

// a flat image (paper notes, leaves): the SVG as it is, on a transparent canvas
function svgTexture(file, w, h, { grime = 0 } = {}) {
	return drawnTexture(w, h, async (g) => {
		const img = await loadImg(file.startsWith("/") ? file : HERO_ART + file);
		if (img) g.drawImage(img, 0, 0, w, h);
		if (grime) await grimeOver(g, w, h, grime);
	});
}

// a plane bent towards the camera along its width (curve = how far the middle bows out, in metres)
function bentPlane(w, h, curve = 0) {
	const geo = new THREE.PlaneGeometry(w, h, curve ? 12 : 1, 1);
	if (curve) {
		const p = geo.attributes.position;
		for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w / 2); p.setZ(i, curve * (1 - u * u)); }
		geo.computeVertexNormals();
	}
	return geo;
}

// unlit, so the backdrop keeps the brightness it is given (shade: 0 = black, 1 = as drawn)
function flatMat(map, shade, { transparent = true } = {}) {
	return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(shade * 0.96, shade * 0.98, shade), transparent, alphaTest: transparent ? 0.04 : 0, fog: false });
}

// place a plane on the arc round the terminal: angle in degrees (0 = straight behind, + = to the right), radius,
// height of its centre; it faces the middle of the plinth
function onArc(mesh, deg, r, y, tilt = 0) {
	const a = deg * RAD;
	mesh.position.set(Math.sin(a) * r, y, -Math.cos(a) * r);
	mesh.rotation.set(tilt * RAD, -a, 0, "YXZ");
	return mesh;
}

// draws a height map (grey = flat, dark = cut in, light = raised) and returns it as a tangent-space normal map
function normalFromHeight(w, h, draw, strength = 2) {
	const c = document.createElement("canvas"); c.width = w; c.height = h;
	const g = c.getContext("2d");
	draw(g, w, h);
	const src = g.getImageData(0, 0, w, h).data, out = g.createImageData(w, h), d = out.data;
	const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
		const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
		const len = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
		d[i] = (-dx / len * 0.5 + 0.5) * 255; d[i + 1] = (dy / len * 0.5 + 0.5) * 255; d[i + 2] = (1 / len * 0.5 + 0.5) * 255; d[i + 3] = 255;
	}
	g.putImageData(out, 0, 0);
	return tex(c, { srgb: false, flip: true });
}

function makeStage() {
	const group = new THREE.Group();

	// the plinth: a cast-concrete drum in the terminal's own finish. Its colour, grime, rust and moss come from the
	// same paint + weather shaders as the terminal shell; the canvases only add the concrete and its divisions: an
	// inner ring and radial joints that cut the top into slabs, matching seams and a groove round the side, bolt
	// heads, chipped edges. The same joints are drawn again as a height map and turned into a normal map, so the
	// grooves catch the lamp and read as cut into the surface.
	const R = 0.25, HGT = 0.065, WIDE = 1.32, SLABS = 8, RING = 0.62;
	const topJoints = (g, w, ink, lip) => {
		const c = w / 2;
		g.lineCap = "round";
		for (const [col, dx, dy, lw] of [[lip, 2, 2, 7], [ink, 0, 0, 9]]) {
			g.strokeStyle = col; g.lineWidth = lw;
			g.beginPath(); g.arc(c + dx, c + dy, c * RING, 0, Math.PI * 2); g.stroke();
			g.beginPath(); g.arc(c + dx, c + dy, c * 0.965, 0, Math.PI * 2); g.stroke();      // the bevel round the rim
			for (let k = 0; k < SLABS; k++) {
				const a = (k / SLABS) * Math.PI * 2 + 0.2;
				g.beginPath(); g.moveTo(c + dx + Math.cos(a) * c * RING, c + dy + Math.sin(a) * c * RING);
				g.lineTo(c + dx + Math.cos(a) * c * 0.965, c + dy + Math.sin(a) * c * 0.965); g.stroke();
			}
			g.beginPath(); g.moveTo(c + dx - c * RING, c + dy); g.lineTo(c + dx + c * RING, c + dy); g.stroke();   // the centre slab, cast in two halves
		}
	};
	const topBolts = (g, w, fill, rim) => {
		const c = w / 2;
		for (let k = 0; k < SLABS; k++) {
			const a = ((k + 0.5) / SLABS) * Math.PI * 2 + 0.2, r = c * (RING + 0.965) / 2;
			const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
			g.fillStyle = rim; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill();
			g.fillStyle = fill; g.beginPath(); g.arc(x - 1.5, y - 1.5, 10, 0, 7); g.fill();
		}
	};
	const top = drawnTexture(1024, 1024, async (g, w) => {
		const rnd = mulberry(61), c = w / 2;
		g.fillStyle = "#8e8e8a"; g.fillRect(0, 0, w, w);
		for (let i = 0; i < 2400; i++) {                         // concrete: aggregate flecks and soft blotches
			g.globalAlpha = 0.04 + rnd() * 0.1; g.fillStyle = rnd() < 0.5 ? "#b4b4b0" : "#62625e";
			const big = rnd() < 0.25;
			g.beginPath(); g.ellipse(rnd() * w, rnd() * w, big ? 20 + rnd() * 60 : 1 + rnd() * 3, big ? 12 + rnd() * 30 : 1 + rnd() * 3, rnd() * 3, 0, 7); g.fill();
		}
		for (let k = 0; k < SLABS; k++) {                         // each slab poured a shade apart
			const a0 = (k / SLABS) * Math.PI * 2 + 0.2;
			g.globalAlpha = 0.05 + rnd() * 0.08; g.fillStyle = rnd() < 0.5 ? "#fff3d6" : "#3c3a30";
			g.beginPath(); g.arc(c, c, c, a0, a0 + Math.PI * 2 / SLABS); g.arc(c, c, c * RING, a0 + Math.PI * 2 / SLABS, a0, true); g.fill();
		}
		g.globalAlpha = 0.75; topJoints(g, w, "#2f2c24", "rgba(255,240,205,.35)");
		g.globalAlpha = 1; topBolts(g, w, "#6d6a5c", "#24221c");
		g.globalAlpha = 0.6; g.fillStyle = "#4e4a3e";                // chips knocked out of the slab edges
		for (let i = 0; i < 40; i++) {
			const a = rnd() * Math.PI * 2, r = c * (rnd() < 0.5 ? RING : 0.965) + (rnd() - 0.5) * 10;
			g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, 4 + rnd() * 12, 3 + rnd() * 7, a, 0, 7); g.fill();
		}
		g.globalAlpha = 1;
		await grimeOver(g, w, w, 0.7);
	});
	const topNormal = normalFromHeight(1024, 1024, (g, w) => {
		g.fillStyle = "#808080"; g.fillRect(0, 0, w, w);
		g.filter = "blur(2px)"; g.globalAlpha = 1; topJoints(g, w, "#101010", "#808080");
		g.filter = "none"; topBolts(g, w, "#e0e0e0", "#9a9a9a");
	}, 3.2);
	const sideJoints = (g, w, h, ink, lip) => {
		for (const [col, dy, lw] of [[lip, 2, 5], [ink, 0, 7]]) {
			g.strokeStyle = col; g.lineWidth = lw;
			g.beginPath(); g.moveTo(0, h * 0.2 + dy); g.lineTo(w, h * 0.2 + dy); g.stroke();       // the groove under the lip
			g.beginPath(); g.moveTo(0, h * 0.84 + dy); g.lineTo(w, h * 0.84 + dy); g.stroke();      // the foot
			for (let k = 0; k < SLABS; k++) {                                                         // seams, in line with the joints on top
				const x = ((k + 0.5) / SLABS) * w;
				g.beginPath(); g.moveTo(x, h * 0.2 + dy); g.lineTo(x, h * 0.84 + dy); g.stroke();
			}
		}
	};
	const side = drawnTexture(2048, 256, async (g, w, h) => {
		const rnd = mulberry(62);
		const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, "#929290"); grad.addColorStop(1, "#5e5e5c");
		g.fillStyle = grad; g.fillRect(0, 0, w, h);
		for (let i = 0; i < 1600; i++) {
			g.globalAlpha = 0.05 + rnd() * 0.1; g.fillStyle = rnd() < 0.5 ? "#b4b4b0" : "#52524e";
			g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3, 0, 0, 7); g.fill();
		}
		g.globalAlpha = 0.75; sideJoints(g, w, h, "#2f2c24", "rgba(255,240,205,.3)");
		g.globalAlpha = 1;
		for (let k = 0; k < SLABS; k++) for (const x of [((k + 0.5) / SLABS) * w - 24, ((k + 0.5) / SLABS) * w + 24]) {   // bolts either side of each seam
			g.fillStyle = "#24221c"; g.beginPath(); g.arc(x, h * 0.52, 9, 0, 7); g.fill();
			g.fillStyle = "#6d6a5c"; g.beginPath(); g.arc(x - 1, h * 0.52 - 1, 6, 0, 7); g.fill();
		}
		for (let i = 0; i < 26; i++) {                           // rust weeping from the bolts and the groove
			const x = rnd() * w, y = h * (rnd() < 0.5 ? 0.2 : 0.52), l = 30 + rnd() * 90;
			const run = g.createLinearGradient(0, y, 0, y + l);
			run.addColorStop(0, "rgba(122,61,28,.5)"); run.addColorStop(1, "rgba(122,61,28,0)");
			g.strokeStyle = run; g.lineWidth = 2 + rnd() * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y + l); g.stroke();
		}
		await grimeOver(g, w, h, 0.8);
	});
	const sideNormal = normalFromHeight(2048, 256, (g, w, h) => {
		g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
		g.filter = "blur(2px)"; sideJoints(g, w, h, "#101010", "#808080"); g.filter = "none";
		for (let k = 0; k < SLABS; k++) for (const x of [((k + 0.5) / SLABS) * w - 24, ((k + 0.5) / SLABS) * w + 24]) { g.fillStyle = "#e0e0e0"; g.beginPath(); g.arc(x, h * 0.52, 7, 0, 7); g.fill(); }
	}, 3.2);
	side.wrapS = sideNormal.wrapS = THREE.RepeatWrapping;
	// the terminal's own surface: paintify's brush breakup + rim light, then the weather pass (grime, rust, some moss)
	const brush = brushTexture();
	const concrete = (map, normalMap, key) => weather(paintify(new THREE.MeshStandardMaterial({
		map, normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.9, color: "#4a5058",   // a darker (tinted cool against the warm lamp), greyer drum so the cream terminal stands out
	}), brush, { amt: 0.18, scale: 8, rim: 0.16, rimColor: SKIN.rim, ground: 0.1 }), { grime: 0.6, moss: 0.06, rust: 0.7, key });
	const plinth = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.04, HGT, 96, 1),
		[concrete(side, sideNormal, "plinth-side"), concrete(top, topNormal, "plinth-top"), concrete(side, sideNormal, "plinth-side")]);
	plinth.position.set(0, -HGT / 2, -0.03);
	plinth.scale.x = WIDE;
	plinth.receiveShadow = true;
	group.add(plinth);

	// the drum stands on a column that runs straight down to the floor, so it no longer hangs in the dark. The column
	// is flush with the drum's foot (one continuous side, no step in or out) and carries the drum's seams on down, in
	// the same concrete, paint and weather, getting darker towards the floor.
	const FLOOR = -0.7, COL_TOP = -HGT, COL_H = COL_TOP - FLOOR;
	const colSeams = (g, w, h, ink) => {
		g.strokeStyle = ink; g.lineWidth = 5;
		for (let k = 0; k < SLABS; k++) {
			const x = ((k + 0.5) / SLABS) * w;
			g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
		}
	};
	const colSide = drawnTexture(2048, 1024, async (g, w, h) => {
		const rnd = mulberry(63);
		const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, "#5e5e5c"); grad.addColorStop(0.5, "#4a4a47"); grad.addColorStop(1, "#262722");
		g.fillStyle = grad; g.fillRect(0, 0, w, h);
		for (let i = 0; i < 4000; i++) {
			g.globalAlpha = 0.05 + rnd() * 0.1; g.fillStyle = rnd() < 0.5 ? "#a8a8a4" : "#4a4a46";
			g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3, 0, 0, 7); g.fill();
		}
		g.globalAlpha = 0.45; colSeams(g, w, h, "#2a2820");
		g.globalAlpha = 1;
		for (let i = 0; i < 30; i++) {                           // rust weeping down from the drum
			const x = rnd() * w, l = 60 + rnd() * 260;
			const run = g.createLinearGradient(0, 0, 0, l);
			run.addColorStop(0, "rgba(122,61,28,.4)"); run.addColorStop(1, "rgba(122,61,28,0)");
			g.strokeStyle = run; g.lineWidth = 2 + rnd() * 6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd() - 0.5) * 5, l); g.stroke();
		}
		await grimeOver(g, w, h, 0.85);
	});
	const colNormal = normalFromHeight(1024, 512, (g, w, h) => {
		g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
		g.filter = "blur(1.5px)"; colSeams(g, w, h, "#303030"); g.filter = "none";
	}, 3.2);
	colSide.wrapS = colNormal.wrapS = THREE.RepeatWrapping;
	const column = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.04, COL_H, 96, 1, true), concrete(colSide, colNormal, "plinth-column"));
	column.position.set(0, COL_TOP - COL_H / 2, -0.03);
	column.scale.x = WIDE;
	column.receiveShadow = column.castShadow = true;
	group.add(column);

	// the floor: the back wall's art (the About section's wall) laid flat and tiled, unlit like the wall, and very dark,
	// falling off to black away from the plinth, so it is only just there
	const FLOOR_R = 2.7;
	const floorTex = drawnTexture(2048, 2048, async (g, w) => {
		const img = await loadImg("/hackathon-3d/assets/about/wall.svg");
		const tw = w / 3, th = tw * 1000 / 1600;
		if (img) for (let y = 0; y < w; y += th) for (let x = 0; x < w; x += tw) g.drawImage(img, x, y, tw, th);
		const fall = g.createRadialGradient(w / 2, w / 2, w * 0.06, w / 2, w / 2, w / 2);
		fall.addColorStop(0, "rgba(0,0,0,0)"); fall.addColorStop(0.35, "rgba(0,0,0,.35)"); fall.addColorStop(0.7, "rgba(0,0,0,.85)"); fall.addColorStop(1, "rgba(0,0,0,1)");
		g.fillStyle = fall; g.fillRect(0, 0, w, w);
	});
	const floor = new THREE.Mesh(new THREE.CircleGeometry(FLOOR_R, 96), flatMat(floorTex, 0.4, { transparent: false }));
	floor.rotation.x = -Math.PI / 2;
	floor.position.set(0, FLOOR, 0);
	group.add(floor);
	// a soft dark ring where the column meets the floor
	const ao = blobShadow(R * WIDE * 2.3, R * 2.3, 0.7);
	ao.position.set(0, FLOOR + 0.001, -0.03);
	group.add(ao);

	// the back wall: the About section's wall art on a wide curved sheet, far back and dim
	const wallTex = svgTexture("/hackathon-3d/assets/about/wall.svg", 1600, 1000);
	wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(-2, 1);           // inside of the curve: flip so it reads the right way
	const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.4, 48, 1, true, Math.PI - 1.35, 2.7), flatMat(wallTex, 0.5, { transparent: false }));
	wall.material.side = THREE.BackSide;
	wall.position.set(0, 0.2, 0.35);
	group.add(wall);

	// panels and notes, back to front. [art, angle, radius, height, width, shade, moss]
	const panels = [
		["bars.svg", -6, 2.0, 0.5, 0.46, 0.3, false],
		["diagram.svg", 20, 1.95, 0.38, 0.5, 0.32, "right"],
		["code.svg", -50, 1.5, 0.18, 0.5, 0.32, true],     // well left of the headline
		["planet.svg", 38, 1.6, 0.14, 0.54, 0.4, "right"],
		["chip.svg", -62, 1.15, -0.16, 0.34, 0.42, false],
		["line.svg", 60, 1.25, -0.08, 0.38, 0.4, true],
		["listing.svg", -16, 1.75, -0.3, 0.42, 0.34, false],
		["bars.svg", 78, 1.0, 0.36, 0.3, 0.36, false],
	];
	panels.forEach(([art, deg, r, y, w, shade, moss], i) => {
		const m = new THREE.Mesh(bentPlane(w, w * 600 / 768), flatMat(panelTexture(art, { moss, seed: i + 3 }), shade));
		group.add(onArc(m, deg, r, y));
	});
	const notes = [
		["note-list.svg", 49, 1.42, 0.38, 0.1, 0.4, -5],
		["note-doubling.svg", 6, 1.85, -0.08, 0.13, 0.34, 3],
		["note-growth.svg", 68, 1.15, 0.1, 0.09, 0.4, -8],
	];
	notes.forEach(([art, deg, r, y, w, shade, roll]) => {
		const m = new THREE.Mesh(bentPlane(w, w * 1.1), flatMat(svgTexture(art, 320, 352, { grime: 0.5 }), shade));
		onArc(m, deg, r, y).rotation.z = roll * RAD;
		group.add(m);
	});

	// vines hanging over the top, two layers
	const vb = svgTexture("vines-back.svg", 1200, 840, { grime: 0.35 }), vf = svgTexture("vines-front.svg", 1200, 840, { grime: 0.35 });
	for (const [deg, r, w, shade, t] of [[-26, 1.6, 1.0, 0.26, vb], [30, 1.55, 0.9, 0.26, vb], [-52, 1.2, 0.7, 0.36, vf], [54, 1.15, 0.65, 0.36, vf]]) {
		group.add(onArc(new THREE.Mesh(bentPlane(w, w * 0.7, 0.04), flatMat(t, shade)), deg, r, 0.8 - w * 0.35));
	}

	// plants: three stacked layers each. [art, angle, radius, base height, width, height, shade]
	const plants = [
		["plant-a", -58, 0.42, -0.17, 0.26, 0.24, 0.42],
		["plant-a", 62, 0.44, -0.17, 0.24, 0.22, 0.42],
		["plant-b", -80, 0.8, -0.36, 0.3, 0.42, 0.34],
		["plant-b", 80, 0.75, -0.36, 0.28, 0.4, 0.34],
		["plant-a", -26, 1.1, -0.38, 0.36, 0.32, 0.26],
		["plant-b", 30, 1.2, -0.42, 0.3, 0.42, 0.24],
	];
	const layerTex = {};
	const plantTex = (name, layer) => (layerTex[name + layer] ??= svgTexture(`${name}-${layer}.svg`, 640, name === "plant-a" ? 600 : 886, { grime: 0.35 }));
	for (const [name, deg, r, base, w, h, shade] of plants) {
		const clump = onArc(new THREE.Group(), deg, r, base + h / 2);
		[["back", -0.035, 0.75, 1.04], ["mid", 0, 1, 1], ["front", 0.035, 1.2, 0.94]].forEach(([layer, dz, lift, scale]) => {
			const m = new THREE.Mesh(bentPlane(w * scale, h * scale, w * 0.12), flatMat(plantTex(name, layer), shade * lift));
			m.position.set(dz * 1.2 * (deg > 0 ? -1 : 1), 0, dz);
			clump.add(m);
		});
		group.add(clump);
	}
	return { group, water: null };
}

// pond backdrop: very dark gray; the water fades into it with distance (the fog), so there is no hard horizon.
// (The audience photo over the top of the hero is a page layer, .hero-photo in HackathonStage, not part of the scene.)
function skyGradient() {
	const c = document.createElement("canvas"); c.width = 4; c.height = 256;
	const g = c.getContext("2d"), grd = g.createLinearGradient(0, 0, 0, 256);
	grd.addColorStop(0, SKIN ? "#0b0c08" : "#121112"); grd.addColorStop(1, SKIN ? "#13150e" : "#1a1615");
	g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
	return tex(c, { flip: true });
}

// room sky: white at the top, warming to a pale cream towards the horizon
function roomSky() {
	const c = document.createElement("canvas"); c.width = 4; c.height = 256;
	const g = c.getContext("2d"), grd = g.createLinearGradient(0, 0, 0, 256);
	grd.addColorStop(0, "#ffffff"); grd.addColorStop(0.7, "#ffffff"); grd.addColorStop(1, "#fdfaf4");
	g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
	return tex(c, { flip: true });
}

/* ------------------------------------------------------------------ post: Kuwahara paint filter + paper grain */
function makePost() {
	const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: QUALITY.samples });
	// one texel per retro block: the paint filter's result, which every screen pixel in the block then shares
	const blocks = new THREE.WebGLRenderTarget(2, 2, {
		type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false,
	});
	const uniforms = {
		tScene: { value: target.texture },
		tBlocks: { value: blocks.texture },
		uBlocks: { value: new THREE.Vector2(2, 2) },
		uRes: { value: new THREE.Vector2(2, 2) },
		uSpread: { value: 3 },
		uFrame: { value: new THREE.Vector4(0, 0, 1, 1) },   // uv rect of the visible window (see openFrame)
		uTime: { value: 0 },
		uPix: { value: 1 },        // retro pixel block, in canvas px (1 = off)
		uRetro: { value: 1 },      // strength of the warm grade / haze / dither (fades out on the dive)
		uWarm: { value: POND ? 0.45 : 1 },   // how much of the warm split-tone and orange veil (the pond is already orange)
		uDither: { value: POND ? 0 : 1 },   // the retro ordered dither into a reduced palette (off for the pond)
		uSharp: { value: new THREE.Vector4(1, 1, 0, 0) },
		// the colour the darks lean to: plum for the original, a dark olive for the skins
		uLift: { value: ROOM ? new THREE.Vector3(0.012, 0.008, 0.005) : SKIN ? new THREE.Vector3(0.009, 0.010, 0.005) : new THREE.Vector3(0.013, 0.008, 0.011) },
		uDarkTone: { value: ROOM ? new THREE.Vector3(1.06, 1.0, 0.93) : SKIN ? new THREE.Vector3(0.98, 1.04, 1.04) : new THREE.Vector3(1.12, 0.96, 1.04) },
		uBloom: { value: 0 },
		uClean: { value: 0 },        // the room's fade to white (room hero), see ROOM_FADE
		uOutline: { value: 0 },      // the terminal's subject-lift outline (0..1) and its shimmer's travel (0..1)
		uOutlineT: { value: 0 },
		tMask: { value: null },      // the terminal's silhouette, white on black
		tBloom: { value: null },     // soft warm bloom off the bright window and the screen (room hero only)   // uv rect of the terminal glass, rendered without the retro grid
	};
	const vertexShader = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
	const kuwahara = new THREE.ShaderMaterial({
		uniforms,
		vertexShader,
		fragmentShader: `
			uniform sampler2D tScene; uniform vec2 uRes; uniform float uSpread; uniform float uPix; uniform float uRetro;
			void main(){
				vec2 uv = (floor(gl_FragCoord.xy) + 0.5) * uPix / uRes;      // the centre of this block
				// smoothed 4-sector Kuwahara: flattens detail into brush-like patches, keeps edges
				vec2 px = uSpread / uRes / 3.0;
				vec3 m0 = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), m3 = vec3(0.0);
				vec3 s0 = vec3(0.0), s1 = vec3(0.0), s2 = vec3(0.0), s3 = vec3(0.0);
				for (int j = 0; j <= 3; j++) for (int i = 0; i <= 3; i++) {
					vec2 o = vec2(float(i), float(j)) * px;
					vec3 a = texture2D(tScene, uv + vec2(-o.x, -o.y)).rgb; m0 += a; s0 += a * a;
					vec3 b = texture2D(tScene, uv + vec2( o.x, -o.y)).rgb; m1 += b; s1 += b * b;
					vec3 c = texture2D(tScene, uv + vec2(-o.x,  o.y)).rgb; m2 += c; s2 += c * c;
					vec3 d = texture2D(tScene, uv + vec2( o.x,  o.y)).rgb; m3 += d; s3 += d * d;
				}
				m0 /= 16.0; m1 /= 16.0; m2 /= 16.0; m3 /= 16.0;
				vec3 v0 = abs(s0 / 16.0 - m0 * m0), v1 = abs(s1 / 16.0 - m1 * m1), v2 = abs(s2 / 16.0 - m2 * m2), v3 = abs(s3 / 16.0 - m3 * m3);
				float w0 = 1.0 / (1.0 + pow((v0.r + v0.g + v0.b) * 400.0, 2.0));
				float w1 = 1.0 / (1.0 + pow((v1.r + v1.g + v1.b) * 400.0, 2.0));
				float w2 = 1.0 / (1.0 + pow((v2.r + v2.g + v2.b) * 400.0, 2.0));
				float w3 = 1.0 / (1.0 + pow((v3.r + v3.g + v3.b) * 400.0, 2.0));
				vec3 col = (m0 * w0 + m1 * w1 + m2 * w2 + m3 * w3) / (w0 + w1 + w2 + w3);
				vec3 c0 = texture2D(tScene, uv).rgb;
				col += (c0 - (m0 + m1 + m2 + m3) * 0.25) * 0.2 * (1.0 - uRetro * 0.6);   // gentle sharpen (less in retro mode)
				gl_FragColor = vec4(col, 1.0);
			}`,
		depthTest: false, depthWrite: false,
	});
	const mat = new THREE.ShaderMaterial({
		uniforms,
		vertexShader,
		fragmentShader: `
			varying vec2 vUv;
			uniform sampler2D tScene; uniform sampler2D tBlocks; uniform vec2 uBlocks; uniform vec2 uRes; uniform float uTime; uniform vec4 uFrame;
			float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
			float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
				return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
			uniform float uPix; uniform float uRetro; uniform vec4 uSharp; uniform float uWarm; uniform float uDither; uniform vec3 uLift; uniform vec3 uDarkTone;
			uniform float uBloom; uniform sampler2D tBloom; uniform float uClean;
			uniform float uOutline; uniform float uOutlineT; uniform sampler2D tMask;
			float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
			float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
			void main(){
				// retro pixel grid: sample once per block (block centre) so the frame reads low-res but stays crisp
				vec2 inR = step(uSharp.xy, vUv) * step(vUv, uSharp.zw);
				float sharp = inR.x * inR.y;
				float pix = mix(uPix, 1.0, sharp);
				vec2 cell = floor(vUv * uRes / pix);
				// pixel art takes the painted block; the crisp glass, and the whole picture once the grid is off, read the scene
				vec3 col = (uPix > 1.5 && sharp < 0.5) ? texture2D(tBlocks, (cell + 0.5) / uBlocks).rgb : texture2D(tScene, vUv).rgb;
				// bloom: what is brighter than paper spills a warm haze round itself (the bright pass, read from its
				// blurred mip levels: smooth at any radius, no ghost copies)
				if (uBloom > 0.0) {
					vec3 bl = textureLod(tBloom, vUv, 2.0).rgb * 0.35 + textureLod(tBloom, vUv, 4.0).rgb * 0.4 + textureLod(tBloom, vUv, 5.5).rgb * 0.25;
					col += bl * uBloom * vec3(1.0, 0.84, 0.64) * 2.0;
				}

				vec3 cbcRaw = col;                                     // before the grade: the faded room is pure white here
				vec2 inFrame = (vUv - uFrame.xy) / uFrame.zw;
				float air = 1.0 - 0.85 * smoothstep(0.52, 0.94, inFrame.y);
				float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
				// split-tone (matches the Figma colour study): shadows lean plum/maroon, lit areas golden-orange
				vec3 tone = mix(vec3(0.97, 0.98, 1.18), vec3(1.08, 0.99, 0.6), smoothstep(0.012, 0.12, lum));
				col *= mix(vec3(1.0), tone, uRetro * uWarm);
				col = max(mix(vec3(lum), col, 1.0 + 0.26 * uRetro), 0.0);             // richer colour in the light
				col += uLift * air * uRetro * uWarm;                     // plum lift: shadows never go black or brown
				float dk = 1.0 - smoothstep(0.0, 0.07, lum);                         // the darks: muted, plum (not brown) like the colour study
				col = mix(col, vec3(lum) * uDarkTone, 0.4 * dk * uRetro * uWarm);
				col += uLift * vec3(0.35, 0.44, 0.68) * dk * uRetro;
				col = mix(col, vec3(0.46, 0.22, 0.07), 0.05 * air * uRetro * uWarm);           // orange air: a thin warm veil over everything

				// a whisper of tooth + grain, warm vignette
				vec2 p = vUv * uRes;
				float tooth = noise(p / 2.2) * 0.6 + noise(p / 7.0) * 0.4;
				col *= 0.985 + 0.03 * tooth;
				col += (hash(cell + fract(uTime)) - 0.5) * 0.012;
				float vig = smoothstep(1.15, 0.35, length((inFrame - 0.5) * vec2(1.25, 1.0)));
				float vk = mix(0.66, 1.0, vig);
				col = col * vk + uLift * 0.85 * (1.0 - vk) * uRetro;   // edges fall off into deep plum, not black
				gl_FragColor = vec4(col, 1.0);
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
				// display-space retro finish: ordered dither into a reduced palette, faint pixel seams
				float levels = mix(255.0, mix(28.0, 96.0, sharp), uRetro * uDither);
				float th = bayer4(cell) - 0.5;
				gl_FragColor.rgb = floor(gl_FragColor.rgb * levels + 0.5 + th * 0.9 * uDither) / levels;
				vec2 f = fract(vUv * uRes / pix);
				float seam = (pix > 1.5) ? step(pix - 1.0, f.x * pix) + step(pix - 1.0, f.y * pix) : 0.0;
				gl_FragColor.rgb *= 1.0 - 0.045 * min(seam, 1.0) * uRetro;
				// the room's fade to white: what the room drew as pure white leaves here as pure white (after the grade, the
				// vignette and the tone map), so the page and the scene meet without a seam and only the terminal is left
				gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), uClean * smoothstep(0.955, 0.99, min(min(cbcRaw.r, cbcRaw.g), cbcRaw.b)));
				// subject-lift outline: a bright rim that hugs the terminal's silhouette with a soft warm glow outside it,
				// and a band of light that sweeps across it once
				if (uOutline > 0.001) {
					float m0 = texture2D(tMask, vUv).r;
					vec2 px = 1.0 / uRes * (uRes.y / 900.0);
					float rim = 0.0, halo = 0.0;
					for (int k = 0; k < 16; k++) {
						float a = float(k) * 0.3927;
						vec2 d = vec2(cos(a), sin(a));
						rim = max(rim, texture2D(tMask, vUv + d * px * 5.0).r);
						halo += texture2D(tMask, vUv + d * px * 14.0).r + texture2D(tMask, vUv + d * px * 26.0).r * 0.6;
					}
					rim = clamp(rim - m0, 0.0, 1.0);
					halo = clamp(halo / 25.6 * 1.6, 0.0, 1.0) * (1.0 - m0);
					float sweep = exp(-pow((vUv.x * 0.8 + vUv.y * 0.6 - mix(-0.2, 1.6, uOutlineT)) * 7.0, 2.0));
					vec3 glowC = mix(vec3(1.0, 0.66, 0.32), vec3(1.0, 0.86, 0.6), sweep);
					gl_FragColor.rgb = mix(gl_FragColor.rgb, glowC, halo * 0.55 * uOutline);
					gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.97, 0.9), rim * (0.75 + 0.25 * sweep) * uOutline);
					gl_FragColor.rgb += vec3(1.0, 0.9, 0.7) * rim * sweep * 0.35 * uOutline;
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
			void main(){ vec3 c = texture2D(tScene, vUv).rgb; gl_FragColor = vec4(max(c - vec3(0.72), 0.0), 1.0); }`,
		depthTest: false, depthWrite: false,
	});
	const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
	const flat = new THREE.Scene();
	flat.add(quad);
	const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
	return {
		uniforms,
		/** Canvas size and 3D pass size, in pixels. */
		setSize(w, h, sceneW, sceneH) { uniforms.uRes.value.set(w, h); target.setSize(Math.round(sceneW), Math.round(sceneH)); },
		render(renderer, scene, camera) {
			renderer.setRenderTarget(target);
			renderer.render(scene, camera);
			const pix = uniforms.uPix.value;
			if (uniforms.uBloom.value > 0) {
				quad.material = bright;
				renderer.setRenderTarget(bloomRT);
				renderer.render(flat, ortho);
				quad.material = mat;
			}
			if (pix > 1.5) {
				const w = Math.ceil(uniforms.uRes.value.x / pix), h = Math.ceil(uniforms.uRes.value.y / pix);
				if (blocks.width !== w || blocks.height !== h) { blocks.setSize(w, h); uniforms.uBlocks.value.set(w, h); }
				quad.material = kuwahara;
				renderer.setRenderTarget(blocks);
				renderer.render(flat, ortho);
				quad.material = mat;
			}
			renderer.setRenderTarget(null);
			renderer.render(flat, ortho);
		},
	};
}

/* ------------------------------------------------------------------ small helpers */
function blobShadow(w, d, opacity = 0.7) {
	const c = document.createElement("canvas"); c.width = c.height = 128;
	const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 6, 64, 64, 62);
	r.addColorStop(0, "rgba(28,8,4,0.95)"); r.addColorStop(0.55, "rgba(28,8,4,0.45)"); r.addColorStop(1, "rgba(28,8,4,0)");
	g.fillStyle = r; g.fillRect(0, 0, 128, 128);
	const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, d * 1.5),
		new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, opacity }));
	m.rotation.x = -Math.PI / 2;
	m.renderOrder = 1;
	return m;
}

function contactShadow(w, d) {
	const c = document.createElement("canvas"); c.width = c.height = 256;
	const g = c.getContext("2d");
	g.filter = "blur(16px)"; g.fillStyle = "rgba(20,6,4,0.9)";
	g.beginPath(); g.roundRect(36, 40, 184, 176, 24); g.fill();
	const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.35, d * 1.45),
		new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, opacity: 0.7 }));
	m.rotation.x = -Math.PI / 2;
	m.position.y = 0.0008;
	m.renderOrder = 1;
	return m;
}

function mulberry(a) {
	return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
