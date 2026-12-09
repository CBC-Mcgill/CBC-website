/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import Image from "next/image";
import Link from "next/link";

// Last year: the storage. The section's ground is a rusty drive cage wall (public/hackathon-3d/assets/drive/cage.svg);
// the counters are two displays in a screwed-down plate, the photo sits in a metal bezel, and each project is a
// hot-swap drive sled: a lever across the top (drive/handle.svg), a label on its face and the SATA plugs underneath
// (drive/sata.svg). The sleds and the plate are weathered with drive/grime.svg (hackathon.css, "Last year").
const ART = "/hackathon-3d/assets/drive";

const PROJECTS = [
  { name: "Claudio", line: "A visual assistant for people with dementia." },
  { name: "Lucid", line: "An expense analysis tool for small businesses." },
  { name: "StrainSense", line: "A camera-based coach that gives feedback on posture and movement." },
];

export function HackathonRecap() {
  return (
    <section className="inside recap" id="last-year" aria-labelledby="recap-title">
      <div className="wide">
        <div className="section-head">
          <h2 id="recap-title">Last year at CBC</h2>
          <p>On <time dateTime="2026-04-04">April 4, 2026</time>, students at McGill built AI projects for social impact across four tracks, from health and education to creative flourishing.</p>
        </div>
        <dl className="readouts">
          <div><dt>Participants</dt><dd>125</dd></div>
          <div><dt>Tracks</dt><dd>4</dd></div>
        </dl>
        <figure className="monitor">
          <canvas className="sprite perch" data-sprite="winner" aria-hidden="true"></canvas>
          <div className="monitor-frame">
            <Image src="/hackathon-3d/assets/club-photo.webp" alt="About a hundred students in a McGill lecture hall smiling and giving thumbs up at the 2026 hackathon." width="697" height="261" />
          </div>
          <figcaption>The 2026 hackathon at McGill</figcaption>
        </figure>
        <h3 className="sub">Projects from 2026</h3>
        <ul className="sleds">
          {PROJECTS.map((p) => (
            <li className="sled" key={p.name}>
              <img className="sled-handle" src={`${ART}/handle.svg`} alt="" aria-hidden="true" />
              <div className="sled-body">
                <div className="sled-label"><h4>{p.name}</h4><p>{p.line}</p></div>
              </div>
              <img className="sled-sata" src={`${ART}/sata.svg`} alt="" aria-hidden="true" />
            </li>
          ))}
        </ul>
        <div className="recap-links">
          <a className="port-link" href="https://cbc-mcgill.devpost.com/project-gallery">Explore the projects on Devpost</a>
          <Link className="port-link" href="/hackathon/2026">Read the club’s 2026 recap</Link>
        </div>
      </div>
    </section>
  );
}
