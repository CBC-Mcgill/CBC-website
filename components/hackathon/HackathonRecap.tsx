import Image from "next/image";
import Link from "next/link";

export function HackathonRecap() {
  return (
    <section className="inside recap" id="last-year" aria-labelledby="recap-title">
      <div className="wide">
        <div className="section-head">
          <h2 id="recap-title">Last year at CBC</h2>
          <p>On <time dateTime="2026-04-04">April 4, 2026</time>, students at McGill built AI projects for social impact across four tracks, from health and education to creative flourishing.</p>
        </div>
        <dl className="readouts" data-wire="both">
          <div><dt>Participants</dt><dd>125</dd></div>
          <div><dt>Tracks</dt><dd>4</dd></div>
        </dl>
        <figure className="monitor">
          <canvas className="sprite perch" data-sprite="winner" aria-hidden="true"></canvas>
          <div className="monitor-frame" data-wire="both">
            <Image src="/hackathon-3d/assets/club-photo.webp" alt="About a hundred students in a McGill lecture hall smiling and giving thumbs up at the 2026 hackathon." width="697" height="261" />
          </div>
          <figcaption>The 2026 hackathon at McGill</figcaption>
        </figure>
        <h3 className="sub">Projects from 2026</h3>
        <ul className="hatches" data-wire="both">
          <li className="hatch-box">
            <span className="lid" aria-hidden="true"></span>
            <div className="well">
              <svg className="loom" viewBox="0 0 240 46" preserveAspectRatio="none" aria-hidden="true">
                <path stroke="#e8671c" d="M34 0C34 30 92 12 92 46"/><path stroke="#ffb65e" d="M52 0C52 24 120 18 120 46"/><path stroke="#f9e2bb" d="M188 0C188 26 148 14 148 46"/><path stroke="#8b4a78" d="M206 0C206 34 176 16 176 46"/>
              </svg>
              <div className="plate"><h4>Claudio</h4><p>A visual assistant for people with dementia.</p></div>
            </div>
          </li>
          <li className="hatch-box">
            <span className="lid" aria-hidden="true"></span>
            <div className="well">
              <svg className="loom" viewBox="0 0 240 46" preserveAspectRatio="none" aria-hidden="true">
                <path stroke="#e8671c" d="M34 0C34 30 92 12 92 46"/><path stroke="#ffb65e" d="M52 0C52 24 120 18 120 46"/><path stroke="#f9e2bb" d="M188 0C188 26 148 14 148 46"/><path stroke="#8b4a78" d="M206 0C206 34 176 16 176 46"/>
              </svg>
              <div className="plate"><h4>Lucid</h4><p>An expense analysis tool for small businesses.</p></div>
            </div>
          </li>
          <li className="hatch-box">
            <span className="lid" aria-hidden="true"></span>
            <div className="well">
              <svg className="loom" viewBox="0 0 240 46" preserveAspectRatio="none" aria-hidden="true">
                <path stroke="#e8671c" d="M34 0C34 30 92 12 92 46"/><path stroke="#ffb65e" d="M52 0C52 24 120 18 120 46"/><path stroke="#f9e2bb" d="M188 0C188 26 148 14 148 46"/><path stroke="#8b4a78" d="M206 0C206 34 176 16 176 46"/>
              </svg>
              <div className="plate"><h4>StrainSense</h4><p>A camera-based coach that gives feedback on posture and movement.</p></div>
            </div>
          </li>
        </ul>
        <div className="recap-links">
          <a className="port-link" href="https://cbc-mcgill.devpost.com/project-gallery">Explore the projects on Devpost</a>
          <Link className="port-link" href="/hackathon/2026">Read the club’s 2026 recap</Link>
        </div>
      </div>
    </section>
  );
}
