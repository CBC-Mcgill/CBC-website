/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import Link from "next/link";

// Team, the last section: on the way out of the case, and it follows straight on from the power supply above. The
// charcoal lightens to pale aluminium and everything sits in one desktop speaker housing in that light palette: the
// heading on the housing's top band, a driver column either side (a small tweeter over a woofer with a rubber
// surround, its frame bolted down, and a bass port slot), and between them a micro-perforated grill the four crew
// sprites stand in front of, side by side on one ledge. Along the bottom: the power button and volume knob, the yellow
// link, and the output ports (headphone and line jacks, USB-A, USB-C). The housing and every driver frame are bolted
// with the CPU's screw (cpu/mount.svg), and the About texture is laid over the housing (hackathon.css, "Team").
const CREW = ["organizer", "builder", "wizard", "hacker"];
const BOLTS = ["tl", "tr", "bl", "br"];

function Driver({ side }: { side: "left" | "right" }) {
  return (
    <div className={`driver ${side}`} aria-hidden="true">
      <span className="tweeter"><i></i></span>
      <span className="woofer">
        {BOLTS.map((b) => (
          <img key={b} className={`bolt ${b}`} src="/hackathon-3d/assets/cpu/mount.svg" alt="" />
        ))}
        <span className="cone"><i></i></span>
      </span>
      <span className="bass-port"></span>
    </div>
  );
}

export function HackathonTeam() {
  return (
    <section className="inside team" id="team" aria-labelledby="team-title">
      <div className="wide">
        <div className="speaker">
          {BOLTS.map((b) => (
            <img key={b} className={`bolt housing-bolt ${b}`} src="/hackathon-3d/assets/cpu/mount.svg" alt="" aria-hidden="true" />
          ))}
          <div className="speaker-head">
            <div>
              <h2 id="team-title">Crafted by builders</h2>
              <p>Claude Builder Club at McGill is run by students. See who’s behind the hackathon.</p>
            </div>
            <span className="speaker-silk" aria-hidden="true">CBC CREW-01 2.0 STEREO</span>
          </div>
          <Driver side="left" />
          <div className="speaker-stage">
            <ul className="crew" aria-hidden="true">
              {CREW.map((c) => (
                <li key={c}><canvas className="sprite" data-sprite={c}></canvas></li>
              ))}
            </ul>
          </div>
          <Driver side="right" />
          <div className="speaker-controls">
            <div className="speaker-dials" aria-hidden="true">
              <span className="power"><i></i></span>
              <span className="knob"></span>
            </div>
            <Link className="port-link" href="/people">Meet the team</Link>
            <ul className="io" aria-hidden="true">
              <li><span className="jack phones"></span><small>OUT</small></li>
              <li><span className="jack line"></span><small>AUX</small></li>
              <li><span className="usb-a"></span><small>USB</small></li>
              <li><span className="usb-c"></span><small>USB-C</small></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
