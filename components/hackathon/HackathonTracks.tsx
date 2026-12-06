import type { CSSProperties } from "react";

export function HackathonTracks() {
  return (
    <section className="inside tracks" id="tracks" aria-labelledby="tracks-title">
      <div className="wide">
        <div className="section-head">
          <h2 id="tracks-title">Tracks</h2>
          <p>Teams compete in one of four tracks. Pick a challenge, build a prototype with Claude, and share what you made.</p>
          <p className="notice"><strong>Not confirmed yet.</strong> The four below are last year’s tracks. The 2027 tracks will be announced closer to the event.</p>
        </div>
        <ul className="slots">
          <li className="cart" data-wire="under" style={{ "--shell": "#b9481f" } as CSSProperties}>
            <div className="stick">
              <canvas className="paint" aria-hidden="true"></canvas>
              <div className="stick-body">
                <div className="cart-art"><canvas className="sprite" data-sprite="health" aria-hidden="true"></canvas></div>
                <h3>Biology and Physical Health</h3>
                <p>Care is expensive, and medical knowledge hides behind jargon and paywalls.</p>
                <ul><li>Diagnostic aids for underserved clinics</li><li>Patient education tools</li><li>Health literacy for treatment decisions</li></ul>
              </div>
            </div>
            <div className="socket" aria-hidden="true"><canvas className="socket-back"></canvas><canvas className="socket-front"></canvas><i className="latch"></i><i className="latch"></i></div>
          </li>
          <li className="cart" data-wire="under" style={{ "--shell": "#7c3f6b" } as CSSProperties}>
            <div className="stick">
              <canvas className="paint" aria-hidden="true"></canvas>
              <div className="stick-body">
                <div className="cart-art"><canvas className="sprite" data-sprite="mind" aria-hidden="true"></canvas></div>
                <h3>Neuroscience and Mental Health</h3>
                <p>Too few therapists, plus stigma, cost and distance in the way of care.</p>
                <ul><li>Evidence-based therapeutic support tools</li><li>Mental health literacy platforms</li><li>Early recognition and triage tools</li></ul>
              </div>
            </div>
            <div className="socket" aria-hidden="true"><canvas className="socket-back"></canvas><canvas className="socket-front"></canvas><i className="latch"></i><i className="latch"></i></div>
          </li>
          <li className="cart" data-wire="under" style={{ "--shell": "#d29a2c" } as CSSProperties}>
            <div className="stick">
              <canvas className="paint" aria-hidden="true"></canvas>
              <div className="stick-body">
                <div className="cart-art"><canvas className="sprite" data-sprite="learning" aria-hidden="true"></canvas></div>
                <h3>Economic Empowerment and Education</h3>
                <p>Access to good education and opportunity is still unequal.</p>
                <ul><li>Adaptive tutoring</li><li>Career transition guidance</li><li>Financial literacy for underserved communities</li></ul>
              </div>
            </div>
            <div className="socket" aria-hidden="true"><canvas className="socket-back"></canvas><canvas className="socket-front"></canvas><i className="latch"></i><i className="latch"></i></div>
          </li>
          <li className="cart" data-wire="under" style={{ "--shell": "#2c6f66" } as CSSProperties}>
            <div className="stick">
              <canvas className="paint" aria-hidden="true"></canvas>
              <div className="stick-body">
                <div className="cart-art"><canvas className="sprite" data-sprite="creative" aria-hidden="true"></canvas></div>
                <h3>Creative Flourishing</h3>
                <p>As AI takes on routine work, questions of purpose and creativity get urgent.</p>
                <ul><li>Community storytelling platforms</li><li>Language and culture preservation tools</li><li>Purpose and meaning exploration guides</li></ul>
              </div>
            </div>
            <div className="socket" aria-hidden="true"><canvas className="socket-back"></canvas><canvas className="socket-front"></canvas><i className="latch"></i><i className="latch"></i></div>
          </li>
        </ul>
      </div>
    </section>
  );
}
