/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import Link from "next/link";
import { clubLinks } from "@/data/links";

// FAQ: a power supply. The card trays sit in its housing, under a top strip with the mains inlet and switch
// (psu/inlet.webp), a honeycomb of vents (psu/honeycomb.svg) and the fan behind its wire guard (psu/grille.webp); the
// modular cable sockets run along the bottom (psu/modular.webp). The housing is weathered with psu/grime.webp
// (hackathon.css, "FAQ"). Everything is in public/hackathon-3d/assets/psu. The section's title is spray-painted
// in brand yellow across the vent grill (psu/spray.webp: a roughened edge, overspray mist and a few drips).
const ART = "/hackathon-3d/assets/psu";

export function HackathonFaq() {
  return (
    <section className="inside faq" id="faq" aria-labelledby="faq-title">
      <div className="wide">
        <div className="psu">
          <div className="psu-top">
            <img fetchPriority="low" className="psu-inlet" src={`${ART}/inlet.webp`} alt="" aria-hidden="true" />
            <div className="psu-vents">
              {/* the section title, spray-painted across the grill */}
              <h2 id="faq-title" className="spray">
                <img fetchPriority="low" src={`${ART}/spray.webp`} alt="FAQ" />
              </h2>
            </div>
            <img fetchPriority="low" className="psu-fan" src={`${ART}/grille.webp`} alt="" aria-hidden="true" />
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
          <img fetchPriority="low" className="psu-modular" src={`${ART}/modular.webp`} alt="" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
