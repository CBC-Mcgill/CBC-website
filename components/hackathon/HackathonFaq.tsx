/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import Link from "next/link";
import { clubLinks } from "@/data/links";

// FAQ: a power supply. The card trays sit in its housing, under a top strip with the mains inlet and switch
// (psu/inlet.svg), a honeycomb of vents (psu/honeycomb.svg) and the fan behind its wire guard (psu/grille.svg); the
// modular cable sockets run along the bottom (psu/modular.svg). The housing is weathered with psu/grime.svg
// (hackathon.css, "FAQ"). Everything is in public/hackathon-3d/assets/psu. The section's title is spray-painted
// in brand yellow across the vent grill (an SVG with a roughened edge, overspray mist and a few drips).
const ART = "/hackathon-3d/assets/psu";

export function HackathonFaq() {
  return (
    <section className="inside faq" id="faq" aria-labelledby="faq-title">
      <div className="wide">
        <div className="psu">
          <div className="psu-top">
            <img fetchPriority="low" className="psu-inlet" src={`${ART}/inlet.svg`} alt="" aria-hidden="true" />
            <div className="psu-vents">
              {/* the section title, spray-painted across the grill */}
              <h2 id="faq-title" className="spray">
                <svg viewBox="0 10 320 110" role="img" aria-label="FAQ">
                  <defs>
                    <filter id="spray-edge" x="-10%" y="-10%" width="120%" height="130%">
                      <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="4" result="noise" />
                      <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
                    </filter>
                    <filter id="spray-mist" x="-20%" y="-30%" width="140%" height="160%">
                      <feMorphology in="SourceAlpha" operator="dilate" radius="7" result="wide" />
                      <feGaussianBlur in="wide" stdDeviation="4" result="halo" />
                      <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="9" result="grain" />
                      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 1  0 0 0 0 .79  0 0 0 0 .16  0 0 0 9 -5.6" result="dots" />
                      <feComposite in="dots" in2="halo" operator="in" />
                    </filter>
                  </defs>
                  <g transform="rotate(-4 160 70)">
                    <text className="spray-mist" x="160" y="96" textAnchor="middle" filter="url(#spray-mist)">FAQ</text>
                    <g className="spray-drips">
                      <path d="M86 88h4v17a2 2 0 0 1-4 0z" />
                      <circle cx="88" cy="105.5" r="2.6" />
                      <path d="M181 90h3v9a1.5 1.5 0 0 1-3 0z" />
                      <path d="M226 86h4.5v24a2.25 2.25 0 0 1-4.5 0z" />
                      <circle cx="228.25" cy="110.5" r="3" />
                    </g>
                    <text className="spray-paint" x="160" y="96" textAnchor="middle" filter="url(#spray-edge)">FAQ</text>
                  </g>
                </svg>
              </h2>
            </div>
            <img fetchPriority="low" className="psu-fan" src={`${ART}/grille.svg`} alt="" aria-hidden="true" />
          </div>
          <div className="bays">
            <ul>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="true" aria-controls="faq-when">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">When and where is it?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-when"><div><div className="bay-card"><p>Sunday, April 4, 2027 at McGill University. The room hasn’t been announced yet.</p></div><i className="bay-lip" aria-hidden="true"></i></div></div></div>
              </li>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-apply">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">How do I apply?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-apply"><div><div className="bay-card"><p>Applications aren’t open yet. Join the <a href={clubLinks.discord}>club’s Discord</a> to hear when they are.</p></div><i className="bay-lip" aria-hidden="true"></i></div></div></div>
              </li>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-team-size">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">How big can a team be?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-team-size"><div><div className="bay-card"><p>In 2026, teams had one to three people. The 2027 rules haven’t been confirmed.</p></div><i className="bay-lip" aria-hidden="true"></i></div></div></div>
              </li>
            </ul>
            <ul>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-cost">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">Does it cost anything?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-cost"><div><div className="bay-card"><p>The 2026 hackathon was free to enter. The 2027 details haven’t been confirmed.</p></div><i className="bay-lip" aria-hidden="true"></i></div></div></div>
              </li>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-judging">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">How were projects judged?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-judging"><div><div className="bay-card"><p>In 2026: technical execution 30%, impact potential 25%, ethical alignment 25%, and presentation 20%.</p></div><i className="bay-lip" aria-hidden="true"></i></div></div></div>
              </li>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-start">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">I’m new to this. Where do I start?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-start"><div><div className="bay-card"><p>The club runs hands-on Claude Code workshops every two weeks. Bring a laptop. <Link href="/about">See what the club does</Link>.</p></div><i className="bay-lip" aria-hidden="true"></i></div></div></div>
              </li>
            </ul>
          </div>
          <img fetchPriority="low" className="psu-modular" src={`${ART}/modular.svg`} alt="" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
