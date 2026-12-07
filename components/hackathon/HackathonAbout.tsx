// About: the Claude processor (a housing and the die on it, two layers) on a dark logic board, with the text on the board below it. The chip, the two halves of
// its cover and the board trim are SVG files in public/hackathon-3d/assets/cpu, so they can be edited in any vector
// tool. With the dive transition the cover opens on a timed trigger (public/hackathon-3d/js/inside-cpu.js).
const ART = "/hackathon-3d/assets/cpu";

export function HackathonAbout() {
  return (
    <section className="about inside logic" id="about" aria-labelledby="about-title">
      <div className="about-body">
        <div className="section-inner logic-core">
          <div className="board">
            <div className="bay">
              {["tl", "tr", "bl", "br"].map((c) => (
                <img key={c} className={`mount ${c}`} src={`${ART}/mount.svg`} alt="" aria-hidden="true" />
              ))}
              <div className="cpu">
                <img className="cpu-traces" src={`${ART}/traces.svg`} alt="" aria-hidden="true" />
                <img className="cpu-housing" src={`${ART}/housing.svg`} alt="" aria-hidden="true" />
                <div className="cpu-glow" aria-hidden="true"></div>
                <img className="cpu-chip" src={`${ART}/die.svg`} alt="A dark processor with the pixel Claude mascot on its die" />
                <img className="cpu-door" src={`${ART}/door-left.svg`} alt="" aria-hidden="true" />
                <img className="cpu-door right" src={`${ART}/door-right.svg`} alt="" aria-hidden="true" />
              </div>
            </div>
            <img className="board-bus" src={`${ART}/bus.svg`} alt="" aria-hidden="true" />
            <div className="about-text">
              <h2 id="about-title">One day to build with Claude</h2>
              <div className="logic-copy">
                <p>
                  Claude Builders AI Hackathon is the McGill community&apos;s premier AI hackathon. The top <strong>150 selected
                  hackers</strong> form teams to build and ship real-world projects in just <strong>10 hours</strong>. Hackers get support from
                  mentors and exclusive workshops, and the best projects <strong>win prizes</strong>. If you&apos;re excited or curious
                  about building with frontier AI, we&apos;d love for you to apply.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
