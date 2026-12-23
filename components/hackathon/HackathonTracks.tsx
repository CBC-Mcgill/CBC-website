/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import type { CSSProperties, ReactNode } from "react";

// The weathering on each stick, drawn like the CPU board's grime (public/hackathon-3d/assets/ram): a rusty outer board
// with a painted plate inset on it, moss on two corners and a corroded screw in each corner of the plate.
const ART = "/hackathon-3d/assets/ram";

// The art behind each track's Claw'd: a window set into the stick's plate, painted in that stick's own colours so it
// reads as part of the board rather than a picture laid on it. Every scene is built the same way so the four read as
// a set: a three-stop sky that starts near the stick's paint at the top and warms towards the horizon, a soft glow
// where the Claw'd stands (68% across, as .ram-art .sprite is placed), a far ridge, a ground ledge with a lit rim for
// the Claw'd to stand on, the track's motif on the left in warm cream line art, and one small mark on the right.
// The weathering, glass and bezel are laid over it in CSS (.ram-art), with the same grime as the stick.
const CREAM = "#fbecd3";
type Track = "health" | "mind" | "learning" | "creative";
type Palette = { sky: [string, string, string]; glow: string; ridge: string; ground: string; rim: string; accent: string };
const PALETTE: Record<Track, Palette> = {
  health: { sky: ["#4a1622", "#b8344d", "#ff9a6b"], glow: "#ffd9b0", ridge: "#8e2546", ground: "#3a1020", rim: "#ff8a74", accent: "#ff4d6d" },
  mind: { sky: ["#1f1446", "#5a30a6", "#d877c6"], glow: "#ffd6f2", ridge: "#5f36ad", ground: "#22133d", rim: "#c48cff", accent: "#7ef0e0" },
  learning: { sky: ["#1b4e70", "#2d9bcc", "#ffd873"], glow: "#fff2bd", ridge: "#3a9460", ground: "#1d4a37", rim: "#9be08a", accent: "#ffb13d" },
  creative: { sky: ["#0d4544", "#169a8d", "#dcea7a"], glow: "#f7ffd2", ridge: "#c8643a", ground: "#5a1f45", rim: "#ff9a62", accent: "#ff4f8b" },
};
const line = { fill: "none", stroke: CREAM, strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const MOTIF: Record<Track, ReactNode> = {
  health: (
    <>
      <path d="M24 104H74L90 74L110 132L128 86L142 104H214" {...line} />
      <path d="M70 66C52 55 43 46 43 36a13 13 0 0 1 27-5 13 13 0 0 1 27 5c0 10-9 19-27 30z" fill="#ff4d6d" stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
      <path d="M426 30h10v-10h10v10h10v10h-10v10h-10v-10h-10z" fill={CREAM} opacity=".85" />
    </>
  ),
  mind: (
    <>
      <path d="M36 104L92 76L150 106L206 74M92 76L122 38M150 106L166 138" {...line} stroke="#7ef0e0" strokeWidth="5" />
      <g fill={CREAM} stroke="#7ef0e0" strokeWidth="4"><circle cx="36" cy="104" r="7" /><circle cx="92" cy="76" r="11" /><circle cx="150" cy="106" r="9" /><circle cx="206" cy="74" r="7" /><circle cx="122" cy="38" r="7" /></g>
      <path d="M446 18a26 26 0 1 0 20 43 21 21 0 0 1-20-43z" fill={CREAM} opacity=".9" />
    </>
  ),
  learning: (
    <>
      <g stroke={CREAM} strokeWidth="4" strokeLinejoin="round">
        <rect x="36" y="112" width="28" height="44" rx="4" fill="#ff6b4a" /><rect x="74" y="94" width="28" height="62" rx="4" fill="#ff3d7f" />
        <rect x="112" y="76" width="28" height="80" rx="4" fill="#8a5cff" /><rect x="150" y="56" width="28" height="100" rx="4" fill="#2f6bff" />
      </g>
      <path d="M30 90L84 66L128 50L194 22M170 20h26v26" {...line} />
      <path d="M414 50a14 14 0 0 1 26-8 11 11 0 0 1 20 10h-43a6 6 0 0 1-3-2z" fill={CREAM} opacity=".85" />
    </>
  ),
  creative: (
    <>
      <path d="M14 112C62 50 112 150 188 94S262 42 232 20" {...line} strokeWidth="9" />
      <path d="M46 46c15-18 43-9 37 11s-22 11-31 20-26-11-6-31z" fill="#ff4f8b" stroke={CREAM} strokeWidth="4" />
      <circle cx="132" cy="114" r="17" fill="#ffb12e" stroke={CREAM} strokeWidth="4" />
      <circle cx="204" cy="44" r="10" fill="#3d7bff" stroke={CREAM} strokeWidth="4" />
      <path d="M438 24v32a9 7 0 1 1-6-6V18l22 6v9z" fill={CREAM} opacity=".85" />
    </>
  ),
};

function Scene({ track }: { track: Track }) {
  const { sky, glow, ridge, ground, rim } = PALETTE[track];
  return (
    <svg className="scene" viewBox="0 0 480 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${track}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} /><stop offset=".55" stopColor={sky[1]} /><stop offset=".9" stopColor={sky[2]} />
        </linearGradient>
        <radialGradient id={`glow-${track}`} cx="326" cy="122" r="120" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={glow} stopOpacity=".75" /><stop offset=".45" stopColor={glow} stopOpacity=".25" /><stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="480" height="180" fill={`url(#sky-${track})`} />
      <rect width="480" height="180" fill={`url(#glow-${track})`} />
      <g fill={CREAM} opacity=".6">
        {[[258, 30, 2.2], [300, 18, 1.4], [392, 70, 1.8], [470, 44, 1.4], [236, 64, 1.2]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
      </g>
      <g opacity=".92">{MOTIF[track]}</g>
      <path d="M0 140C60 126 110 134 170 142S300 124 380 130S450 140 480 136V180H0Z" fill={ridge} opacity=".85" />
      <path d="M0 158C90 150 180 162 270 156S410 150 480 156V180H0Z" fill={ground} />
      <path d="M0 158C90 150 180 162 270 156S410 150 480 156" fill="none" stroke={rim} strokeWidth="2.5" opacity=".7" />
    </svg>
  );
}

function RamWear() {
  return (
    <div className="ram-wear" aria-hidden="true">
      <div className="ram-plate"></div>
      <img fetchPriority="low" className="moss tl" src={`${ART}/moss-top-left.svg?v=2`} alt="" />
      <img fetchPriority="low" className="moss br" src={`${ART}/moss-bottom-right.svg?v=2`} alt="" />
      {["tl", "tr", "bl", "br"].map((c) => (
        <img key={c} fetchPriority="low" className={`screw ${c}`} src={`${ART}/screw.svg`} alt="" />
      ))}
    </div>
  );
}

export function HackathonTracks() {
  return (
    <section className="inside tracks" id="tracks" aria-labelledby="tracks-title">
      <div className="wide">
        <div className="section-head chip-head">
          <span className="silk" aria-hidden="true">CBC TRK-04 2027</span>
          <h2 id="tracks-title">Tracks</h2>
          <p>Teams compete in one of four tracks. Pick a challenge, build a prototype with Claude, and share what you made.</p>
          <p className="notice"><strong>Not confirmed yet.</strong> The four below are last year’s tracks. The 2027 tracks will be announced closer to the event.</p>
        </div>
        <ul className="bank">
          <li className="ram ram-health" style={{ "--shell": "#6e2a22" } as CSSProperties}>
            <div className="rgb" aria-hidden="true"><i></i></div>
            <div className="ram-body">
              <RamWear />
              <div className="ram-text">
                <h3>Biology and Physical Health</h3>
                <p>Care is expensive, and medical knowledge hides behind jargon and paywalls.</p>
                <ul><li>Diagnostic aids for underserved clinics</li><li>Patient education tools</li><li>Health literacy for treatment decisions</li></ul>
              </div>
              <div className="ram-art">
                <Scene track="health" />
                <div className="art-glass" aria-hidden="true"></div>
                <canvas className="sprite" data-sprite="health" aria-hidden="true"></canvas>
              </div>
            </div>
            <div className="contacts" aria-hidden="true"><i></i><i></i></div>
          </li>
          <li className="ram ram-mind" style={{ "--shell": "#4b2f60" } as CSSProperties}>
            <div className="rgb" aria-hidden="true"><i></i></div>
            <div className="ram-body">
              <RamWear />
              <div className="ram-text">
                <h3>Neuroscience and Mental Health</h3>
                <p>Too few therapists, plus stigma, cost and distance in the way of care.</p>
                <ul><li>Evidence-based therapeutic support tools</li><li>Mental health literacy platforms</li><li>Early recognition and triage tools</li></ul>
              </div>
              <div className="ram-art">
                <Scene track="mind" />
                <div className="art-glass" aria-hidden="true"></div>
                <canvas className="sprite" data-sprite="mind" aria-hidden="true"></canvas>
              </div>
            </div>
            <div className="contacts" aria-hidden="true"><i></i><i></i></div>
          </li>
          <li className="ram ram-learning" style={{ "--shell": "#7c5a1a" } as CSSProperties}>
            <div className="rgb" aria-hidden="true"><i></i></div>
            <div className="ram-body">
              <RamWear />
              <div className="ram-text">
                <h3>Economic Empowerment and Education</h3>
                <p>Access to good education and opportunity is still unequal.</p>
                <ul><li>Adaptive tutoring</li><li>Career transition guidance</li><li>Financial literacy for underserved communities</li></ul>
              </div>
              <div className="ram-art">
                <Scene track="learning" />
                <div className="art-glass" aria-hidden="true"></div>
                <canvas className="sprite" data-sprite="learning" aria-hidden="true"></canvas>
              </div>
            </div>
            <div className="contacts" aria-hidden="true"><i></i><i></i></div>
          </li>
          <li className="ram ram-creative" style={{ "--shell": "#1f5550" } as CSSProperties}>
            <div className="rgb" aria-hidden="true"><i></i></div>
            <div className="ram-body">
              <RamWear />
              <div className="ram-text">
                <h3>Creative Flourishing</h3>
                <p>As AI takes on routine work, questions of purpose and creativity get urgent.</p>
                <ul><li>Community storytelling platforms</li><li>Language and culture preservation tools</li><li>Purpose and meaning exploration guides</li></ul>
              </div>
              <div className="ram-art">
                <Scene track="creative" />
                <div className="art-glass" aria-hidden="true"></div>
                <canvas className="sprite" data-sprite="creative" aria-hidden="true"></canvas>
              </div>
            </div>
            <div className="contacts" aria-hidden="true"><i></i><i></i></div>
          </li>
        </ul>
      </div>
    </section>
  );
}
