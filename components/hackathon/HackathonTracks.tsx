/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import type { CSSProperties } from "react";

// The weathering on each stick, drawn like the CPU board's grime (public/hackathon-3d/assets/ram): a rusty outer board
// with a painted plate inset on it, moss on two corners, a corroded screw in each corner of the plate and three
// status lights.
const ART = "/hackathon-3d/assets/ram";

function RamWear() {
  return (
    <div className="ram-wear" aria-hidden="true">
      <div className="ram-plate"></div>
      <img className="moss tl" src={`${ART}/moss-top-left.svg`} alt="" />
      <img className="moss br" src={`${ART}/moss-bottom-right.svg`} alt="" />
      {["tl", "tr", "bl", "br"].map((c) => (
        <img key={c} className={`screw ${c}`} src={`${ART}/screw.svg`} alt="" />
      ))}
      <span className="dots"><i></i><i></i><i></i></span>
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
                <svg className="scene" viewBox="0 0 480 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky-health" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor="#ff5d73"/><stop offset=".55" stopColor="#ff8f6b"/><stop offset="1" stopColor="#ffd08a"/></linearGradient></defs><rect width="480" height="180" fill="url(#sky-health)"/><circle cx="330" cy="82" r="70" fill="#ffe3b0" opacity=".55"/><circle cx="330" cy="82" r="46" fill="#fff2d2" opacity=".7"/><g fill="none" stroke="#fff" opacity=".6" strokeWidth="3"><circle cx="90" cy="42" r="20"/><circle cx="428" cy="38" r="13"/><circle cx="160" cy="112" r="9"/></g><g fill="#fff" opacity=".6"><circle cx="96" cy="46" r="6"/><circle cx="424" cy="40" r="4"/></g><path d="M0 92H110L126 92L140 58L158 122L174 76L186 92H250" fill="none" stroke="#fff8ea" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path d="M400 74h12v-12h10v12h12v10h-12v12h-10v-12h-12z" fill="#fff8ea"/><path d="M0 142C70 108 140 160 230 138S390 106 480 134V180H0Z" fill="#e8437a"/><path d="M0 164C90 136 170 178 280 156S420 142 480 160V180H0Z" fill="#7a2a66"/></svg>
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
                <svg className="scene" viewBox="0 0 480 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky-mind" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor="#2b1b6b"/><stop offset=".55" stopColor="#6b3fc4"/><stop offset="1" stopColor="#f08ac0"/></linearGradient></defs><rect width="480" height="180" fill="url(#sky-mind)"/><path d="M392 22a34 34 0 1 0 34 52 28 28 0 0 1-34-52z" fill="#ffe9a8"/><g fill="#fff"><path d="M70 22l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/><path d="M214 40l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><circle cx="130" cy="58" r="2.5"/><circle cx="452" cy="110" r="2.5"/><circle cx="262" cy="20" r="2"/></g><g stroke="#7ef0e0" strokeWidth="2.5" fill="none" opacity=".85"><path d="M40 96L104 78L156 108L214 84M104 78L132 36M156 108L168 150"/></g><g fill="#7ef0e0"><circle cx="40" cy="96" r="6"/><circle cx="104" cy="78" r="9"/><circle cx="156" cy="108" r="7"/><circle cx="214" cy="84" r="5"/><circle cx="132" cy="36" r="5"/></g><path d="M0 146C60 116 110 136 150 140S240 112 300 136S420 118 480 132V180H0Z" fill="#b45fd0"/><path d="M0 166C80 142 150 172 240 160S400 146 480 164V180H0Z" fill="#46237a"/></svg>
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
                <svg className="scene" viewBox="0 0 480 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky-learning" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor="#3fb6e8"/><stop offset=".55" stopColor="#8fdbd2"/><stop offset="1" stopColor="#ffe27a"/></linearGradient></defs><rect width="480" height="180" fill="url(#sky-learning)"/><circle cx="334" cy="80" r="60" fill="#fff3a6" opacity=".75"/><g stroke="#fff3a6" strokeWidth="5" strokeLinecap="round"><path d="M334 6v-4M276 24l-8-8M392 24l8-8M262 80h-12M406 80h12"/></g><g fill="#fff" opacity=".85"><path d="M60 52a16 16 0 0 1 30-6 13 13 0 0 1 22 12H62a8 8 0 0 1-2-6z"/><path d="M404 46a12 12 0 0 1 23-4 10 10 0 0 1 17 9h-38a6 6 0 0 1-2-5z"/></g><g><rect x="40" y="116" width="30" height="64" rx="4" fill="#ff7a59"/><rect x="80" y="98" width="30" height="82" rx="4" fill="#f2557f"/><rect x="120" y="82" width="30" height="98" rx="4" fill="#8a5cd1"/><rect x="160" y="62" width="30" height="118" rx="4" fill="#3d6fd6"/></g><path d="M40 96L92 74L128 60L186 30M164 30h24v22" fill="none" stroke="#24305e" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path d="M0 152C100 132 190 166 290 148S420 138 480 150V180H0Z" fill="#4fae5c"/><path d="M0 168C100 154 200 180 320 166S440 164 480 170V180H0Z" fill="#256b52"/></svg>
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
                <svg className="scene" viewBox="0 0 480 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky-creative" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor="#0f9f9a"/><stop offset=".55" stopColor="#5fd0a0"/><stop offset="1" stopColor="#e9f27c"/></linearGradient></defs><rect width="480" height="180" fill="url(#sky-creative)"/><path d="M250 40c40-34 112-30 140 6s6 70-30 76-40 30-86 20-62-68-24-102z" fill="#fff4cf" opacity=".6"/><g><path d="M52 42c18-20 48-8 40 14s-24 10-34 22-30-14-6-36z" fill="#ff6f91"/><circle cx="138" cy="106" r="22" fill="#ffb13d"/><circle cx="168" cy="92" r="8" fill="#ffb13d"/><path d="M420 28c22-6 38 18 20 32s-8 24-26 18-18-44 6-50z" fill="#7b5bd6"/><circle cx="212" cy="38" r="12" fill="#3d7be0"/></g><path d="M0 96C70 36 120 150 210 84S300 36 262 12" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".9"/><g fill="#123f4a"><path d="M112 34v30a9 7 0 1 1-5-6V28l26-6v32a9 7 0 1 1-5-6V30z"/><path d="M420 102v28a8 6 0 1 1-4-5V96l14 8v8z"/></g><path d="M0 148C80 120 150 168 250 146S390 120 480 142V180H0Z" fill="#f4743b"/><path d="M0 168C100 146 190 182 300 164S430 156 480 166V180H0Z" fill="#a8326e"/></svg>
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
