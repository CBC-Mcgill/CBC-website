/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import type { CSSProperties, ReactNode } from "react";

// The weathering on each stick, drawn like the CPU board's grime (public/hackathon-3d/assets/ram): a rusty outer board
// with a painted plate inset on it, moss on two corners and a corroded screw in each corner of the plate.
const ART = "/hackathon-3d/assets/ram";

// The art behind each track's Claw'd: one flat, bright scene per track, all built the same way so the four read as a
// set. A two-stop sky, a halo where the Claw'd stands (68% across, as .ram-art .sprite is placed), the same two rolling
// hills, three sparkles, the track's motif on the left in thick cream strokes, and one small mark on the right.
const CREAM = "#fff7e8";
type Track = "health" | "mind" | "learning" | "creative";
const SKY: Record<Track, [string, string, string, string, string]> = {
  // sky top, sky bottom, halo, back hill, front hill
  health: ["#ff4d6d", "#ffb07a", "#ffe3c2", "#e8336f", "#8c1f5c"],
  mind: ["#3b1f9e", "#e27ad0", "#ffd9f4", "#9b4fe0", "#3d1f7a"],
  learning: ["#25b2f0", "#ffe27a", "#fff6c4", "#3fbf72", "#1f7a5c"],
  creative: ["#10a89e", "#e6f27a", "#fbffd6", "#ff7a3d", "#b0306e"],
};
const SPARKLE = "M0-9L2.4-2.4L9 0L2.4 2.4L0 9L-2.4 2.4L-9 0L-2.4-2.4Z";
const MOTIF: Record<Track, ReactNode> = {
  health: (
    <>
      <path d="M22 98H78L94 66L114 128L132 80L146 98H212" fill="none" stroke={CREAM} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M70 62C50 50 40 40 40 29a14 14 0 0 1 30-5 14 14 0 0 1 30 5c0 11-10 21-30 33z" fill="#ff2d55" stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
      <path d="M422 30h12v-12h12v12h12v12h-12v12h-12v-12h-12z" fill={CREAM} />
    </>
  ),
  mind: (
    <>
      <path d="M36 100L92 72L150 102L208 70M92 72L124 34M150 102L168 140" fill="none" stroke="#7ef0e0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <g fill={CREAM} stroke="#7ef0e0" strokeWidth="4"><circle cx="36" cy="100" r="7" /><circle cx="92" cy="72" r="11" /><circle cx="150" cy="102" r="9" /><circle cx="208" cy="70" r="7" /><circle cx="124" cy="34" r="7" /></g>
      <path d="M444 18a28 28 0 1 0 22 46 23 23 0 0 1-22-46z" fill={CREAM} />
    </>
  ),
  learning: (
    <>
      <g><rect x="34" y="112" width="30" height="70" rx="6" fill="#ff6b4a" /><rect x="74" y="92" width="30" height="90" rx="6" fill="#ff3d7f" /><rect x="114" y="72" width="30" height="110" rx="6" fill="#8a5cff" /><rect x="154" y="50" width="30" height="132" rx="6" fill="#2f6bff" /></g>
      <path d="M30 90L84 66L128 50L196 18M172 16h26v26" fill="none" stroke={CREAM} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M412 50a15 15 0 0 1 28-8 12 12 0 0 1 21 11h-46a7 7 0 0 1-3-3z" fill={CREAM} />
    </>
  ),
  creative: (
    <>
      <path d="M8 104C62 40 116 150 196 88S272 34 238 14" fill="none" stroke={CREAM} strokeWidth="11" strokeLinecap="round" />
      <path d="M44 40c16-20 46-10 40 12s-24 12-34 22-28-12-6-34z" fill="#ff4f8b" />
      <circle cx="134" cy="112" r="20" fill="#ffb12e" />
      <circle cx="206" cy="40" r="12" fill="#3d7bff" />
      <path d="M436 24v34a10 8 0 1 1-6-7V18l24 6v10z" fill={CREAM} />
    </>
  ),
};

function Scene({ track }: { track: Track }) {
  const [top, bottom, halo, back, front] = SKY[track];
  return (
    <svg className="scene" viewBox="0 0 480 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id={`sky-${track}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient></defs>
      <rect width="480" height="180" fill={`url(#sky-${track})`} />
      <circle cx="326" cy="96" r="78" fill={halo} opacity=".28" />
      <circle cx="326" cy="96" r="54" fill={halo} opacity=".55" />
      <g fill={CREAM} opacity=".9">
        {[[262, 26], [402, 92], [460, 140]].map(([x, y], i) => <path key={i} d={SPARKLE} transform={`translate(${x} ${y}) scale(${i === 0 ? 1 : 0.7})`} />)}
      </g>
      {MOTIF[track]}
      <path d="M0 136C70 116 130 132 200 140S340 118 410 126S470 136 480 132V180H0Z" fill={back} />
      <path d="M0 160C80 146 160 168 250 158S400 148 480 158V180H0Z" fill={front} />
    </svg>
  );
}

function RamWear() {
  return (
    <div className="ram-wear" aria-hidden="true">
      <div className="ram-plate"></div>
      <img className="moss tl" src={`${ART}/moss-top-left.svg`} alt="" />
      <img className="moss br" src={`${ART}/moss-bottom-right.svg`} alt="" />
      {["tl", "tr", "bl", "br"].map((c) => (
        <img key={c} className={`screw ${c}`} src={`${ART}/screw.svg`} alt="" />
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
