/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import Link from "next/link";

// FAQ: a power supply. The card trays sit in its housing, under a top strip with the mains inlet and switch
// (psu/inlet.svg), a honeycomb of vents (psu/honeycomb.svg) and the fan behind its wire guard (psu/grille.svg); the
// modular cable sockets run along the bottom (psu/modular.svg). The housing is weathered with psu/grime.svg
// (hackathon.css, "FAQ"). Everything is in public/hackathon-3d/assets/psu.
const ART = "/hackathon-3d/assets/psu";

export function HackathonFaq() {
  return (
    <section className="inside faq" id="faq" aria-labelledby="faq-title">
      <div className="wide">
        <div className="section-head">
          <h2 id="faq-title">FAQ</h2>
          <p>Push a red switch down to release the answer.</p>
        </div>
        <div className="psu">
          <div className="psu-top" aria-hidden="true">
            <img className="psu-inlet" src={`${ART}/inlet.svg`} alt="" />
            <span className="psu-vents"></span>
            <img className="psu-fan" src={`${ART}/grille.svg`} alt="" />
          </div>
          <div className="bays">
            <ul>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="true" aria-controls="faq-when">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">When and where is it?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-when"><div><div className="bay-card"><p>Wednesday, April 7, 2027 at McGill University. The room hasn’t been announced yet.</p></div></div></div><i className="bay-lip" aria-hidden="true"></i></div>
              </li>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-apply">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">How do I apply?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-apply"><div><div className="bay-card"><p>Applications aren’t open yet. Join the <a href="https://discord.gg/BaEJnjnDdw">club’s Discord</a> to hear when they are.</p></div></div></div><i className="bay-lip" aria-hidden="true"></i></div>
              </li>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-team-size">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">How big can a team be?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-team-size"><div><div className="bay-card"><p>In 2026, teams had one to three people. The 2027 rules haven’t been confirmed.</p></div></div></div><i className="bay-lip" aria-hidden="true"></i></div>
              </li>
            </ul>
            <ul>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-cost">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">Does it cost anything?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-cost"><div><div className="bay-card"><p>The 2026 hackathon was free to enter. The 2027 details haven’t been confirmed.</p></div></div></div><i className="bay-lip" aria-hidden="true"></i></div>
              </li>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-judging">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">How were projects judged?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-judging"><div><div className="bay-card"><p>In 2026: technical execution 30%, impact potential 25%, ethical alignment 25%, and presentation 20%.</p></div></div></div><i className="bay-lip" aria-hidden="true"></i></div>
              </li>
              <li className="bay">
                <button className="bay-face" type="button" aria-expanded="false" aria-controls="faq-start">
                  <span className="switch" aria-hidden="true"><i></i></span><span className="bay-question">I’m new to this. Where do I start?</span>
                </button>
                <div className="bay-tray"><div className="bay-drawer" id="faq-start"><div><div className="bay-card"><p>The club runs hands-on Claude Code workshops every two weeks. Bring a laptop. <Link href="/about">See what the club does</Link>.</p></div></div></div><i className="bay-lip" aria-hidden="true"></i></div>
              </li>
            </ul>
          </div>
          <img className="psu-modular" src={`${ART}/modular.svg`} alt="" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
