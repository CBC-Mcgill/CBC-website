/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import Image from "next/image";

// Last year: the storage. The section's ground is a rusty drive cage wall (public/hackathon-3d/assets/drive/cage.svg);
// two counters sit beside the intro, the photos are the label on an M.2 SSD (gold edge fingers at one end, the screw
// notch at the other, previews of the other photos down its right end like chips), and each project is a
// hot-swap drive sled: a lever across the top (drive/handle.svg), a label on its face and the SATA plugs underneath
// (drive/sata.svg). The sleds and the plate are weathered with drive/grime.svg (hackathon.css, "Last year").
const ART = "/hackathon-3d/assets/drive";

// The 2026 photos on the SSD: the first is the label; the rest show as previews down its right end and swap in when
// pressed (inside.js). Alt text as on the 2026 recap page.
const PHOTO_DIR = "/assets/hackathon_26_photos";
const PHOTOS = [
  { src: "2U3A6039.jpg", width: 5878, height: 3919, alt: "About a hundred students in a McGill lecture hall smiling and giving thumbs up at the 2026 hackathon." },
  { src: "2U3A5820.jpg", width: 6000, height: 4000, alt: "Participants collaborating on laptops in the lecture hall" },
  { src: "2U3A5833.jpg", width: 6000, height: 4000, alt: "Students discussing their work around laptops" },
  { src: "thai_present.jpg", width: 2048, height: 1365, alt: "Presenters at the front of the lecture hall with slides projected behind them" },
  { src: "2U3A6008.jpg", width: 6000, height: 4000, alt: "Audience applauding during the hackathon presentations" },
];

// each sled links out to the project's Devpost page (from cbc-mcgill.devpost.com/project-gallery)
const PROJECTS = [
  { name: "Claudio", line: "A visual assistant for people with dementia.", href: "https://devpost.com/software/claudio-yac20h" },
  { name: "Lucid", line: "An expense analysis tool for small businesses.", href: "https://devpost.com/software/lucid-ai-powered-expense-intelligence" },
  { name: "StrainSense", line: "A camera-based coach that gives feedback on posture and movement.", href: "https://devpost.com/software/strainsense" },
];

export function HackathonRecap() {
  return (
    <section className="inside recap" id="last-year" aria-labelledby="recap-title">
      {/* a small easter egg on the rail along the top edge: a ruler from 2026 to 2027 (hackathon.css, "the year ruler") */}
      <div className="year-rule" aria-hidden="true">
        <span>2026</span>
        <span className="year-track"></span>
        <span>2027</span>
      </div>
      <div className="wide">
        <div className="section-head recap-head">
          <div>
            <h2 id="recap-title">Last year at CBC</h2>
            <p>On <time dateTime="2026-04-04">April 4, 2026</time>, students at McGill built AI projects for social impact across four tracks, from health and education to creative flourishing.</p>
          </div>
          {/* 2026 figures not shown anywhere else on the page: first place won 1,000 API credits and second 500
              (app/hackathon/2026/page.tsx), and eight organizations backed it (the Sponsors section) */}
          <dl className="readouts">
            <div><dt>API credits won</dt><dd>1,500</dd></div>
            <div><dt>Sponsors and partners</dt><dd>8</dd></div>
          </dl>
        </div>
        <figure className="ssd">
          {/* the strip of board the SSD sits on, run across the full width (hackathon.css, "the SSD's strip") */}
          <div className="ssd-strip" aria-hidden="true"></div>
          <div className="ssd-pocket" aria-hidden="true"></div>
          <canvas className="sprite perch" data-sprite="winner" aria-hidden="true"></canvas>
          <div className="ssd-board">
            <span className="ssd-fingers" aria-hidden="true"></span>
            <div className="ssd-label">
              {PHOTOS.map((p, i) => (
                <Image key={p.src} className="ssd-slide" data-active={i === 0 ? "" : undefined} aria-hidden={i === 0 ? undefined : true} src={`${PHOTO_DIR}/${p.src}`} alt={p.alt} width={p.width} height={p.height} sizes="(max-width: 1260px) 100vw, 1000px" />
              ))}
            </div>
            <div className="ssd-thumbs" role="group" aria-label="2026 hackathon photos">
              {PHOTOS.map((p, i) => (
                <button key={p.src} className="ssd-thumb" type="button" aria-pressed={i === 0} aria-label={`Photo ${i + 1} of ${PHOTOS.length}`}>
                  <Image src={`${PHOTO_DIR}/${p.src}`} alt="" width={p.width} height={p.height} sizes="120px" />
                </button>
              ))}
            </div>
          </div>
          <figcaption>The 2026 hackathon at McGill</figcaption>
        </figure>
        <h3 className="sub">Projects from 2026</h3>
        <ul className="sleds">
          {PROJECTS.map((p) => (
            <li className="sled" key={p.name}>
              <img className="sled-handle" src={`${ART}/handle.svg`} alt="" aria-hidden="true" />
              <div className="sled-body">
                <div className="sled-label">
                  <h4>{p.name}</h4><p>{p.line}</p>
                  <a className="sled-link" href={p.href} target="_blank" rel="noopener noreferrer">
                    View on Devpost<span className="sr-only"> (opens in a new tab)</span>
                    <svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12"><path d="M4 1.5h6.5V8M10.5 1.5 2 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" /></svg>
                  </a>
                </div>
              </div>
              <img className="sled-sata" src={`${ART}/sata.svg`} alt="" aria-hidden="true" />
            </li>
          ))}
        </ul>
        <div className="recap-links">
          <a className="port-link" href="https://cbc-mcgill.devpost.com/project-gallery">Explore the projects on Devpost</a>
        </div>
      </div>
    </section>
  );
}
