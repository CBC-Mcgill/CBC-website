/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
// About: the Claude processor on a dark logic board, with the text floating on the page below it. The processor is
// layers of SVG in public/hackathon-3d/assets/cpu, so each can be edited in any vector tool: the base (cpu-base.svg),
// the glow, the Claude die (die.svg) and the two halves of its cover (cpu-cover-left/right.svg). board-art.svg is the
// traces around it and bay-texture.svg the grime on the bay floor. The bay is framed by a top bar (top-edge.svg), a
// notched bottom bar (bottom-edge.svg) and side rails that are the top bar turned on its side (rail-left/right.svg),
// running under both bars so the corners join. The parts on the frame are deliberately lopsided: two different ports
// on the top bar (top-part-left.svg with a thumbwheel, top-part-right.svg with a latch), a screw inside each corner
// (mount.svg), brass header pins standing through the bottom bar on the left (pins.svg) and a clip standing on it
// on the right (clip.svg). The frame is laid out in the bars' own 1039-wide units, so it scales with the board.
// With the dive transition the cover opens on a timed trigger (public/hackathon-3d/js/inside-cpu.js).
const ART = "/hackathon-3d/assets/cpu";
// Behind it all, a plain grimy texture (public/hackathon-3d/assets/about/texture.webp) that drifts up a little faster
// than the page (hackathon.css, "About background"). Over it, the machine around the board (parts.webp: the fans,
// batteries, speaker grilles, logic boards, ribbons and connectors of the Figma About frame, "Container" 225:216,
// exported without its fill) placed as in Figma relative to the board, then faded by code into the charcoal at the
// section's top and bottom and at the art's own left and right edges (hackathon.css, "About art").
const SCENERY = "/hackathon-3d/assets/about";

export function HackathonAbout() {
  return (
    <section className="about inside logic" id="about" aria-labelledby="about-title">
      <div className="about-body">
        {/* a plain textured background behind the board and text (assets/about) */}
        <div className="about-scenery" aria-hidden="true">
          <img fetchPriority="low" className="scenery-texture" src={`${SCENERY}/texture.webp`} alt="" />
          <div className="scenery-fade" />
        </div>
        <div className="section-inner logic-core">
          {/* the machine around the board, 1900 × 2563 in Figma with the board's 1200-wide column at (350, 915) */}
          <div className="about-art" aria-hidden="true">
            <img fetchPriority="low" src={`${SCENERY}/parts.webp`} alt="" />
            {/* mirrored copies above and below, so the art fills the section at any width with no seam */}
            <img fetchPriority="low" className="mirror above" src={`${SCENERY}/parts.webp`} alt="" />
            <img fetchPriority="low" className="mirror below" src={`${SCENERY}/parts.webp`} alt="" />
          </div>
          <div className="board">
            {/* pipes behind the board on the right (cpu-behind-right.svg, Figma "cpu-behind-right"): the thin pipes
                come down into the top bar and the wide ones leave from under the bottom bar. One file, shown twice
                through two clipped windows, so the bay can grow between them. */}
            <div className="behind-pipes top" aria-hidden="true"><img fetchPriority="low" src={`${ART}/cpu-behind-right.webp`} alt="" /></div>
            <div className="behind-pipes bottom" aria-hidden="true"><img fetchPriority="low" src={`${ART}/cpu-behind-right.webp`} alt="" /></div>
            <div className="bay-frame">
              <div className="bay">
                <img fetchPriority="low" className="bay-texture" src={`${ART}/bay-texture.webp`} alt="" aria-hidden="true" />
                <div className="cpu">
                  <img fetchPriority="low" className="cpu-parts" src={`${ART}/board-art.webp`} alt="" aria-hidden="true" />
                  <img fetchPriority="low" className="cpu-housing" src={`${ART}/cpu-base.webp`} alt="" aria-hidden="true" />
                  <div className="cpu-glow" aria-hidden="true"></div>
                  <img fetchPriority="low" className="cpu-chip" src={`${ART}/die.webp`} alt="A dark processor with the pixel Claude mascot on its die" />
                  <img fetchPriority="low" className="cpu-door" src={`${ART}/cpu-cover-left.webp`} alt="" aria-hidden="true" />
                  <img fetchPriority="low" className="cpu-door right" src={`${ART}/cpu-cover-right.webp`} alt="" aria-hidden="true" />
                </div>
              </div>
              <div className="frame-bars" aria-hidden="true">
                <img fetchPriority="low" className="rail left" src={`${ART}/rail-left.webp`} alt="" />
                <img fetchPriority="low" className="rail right" src={`${ART}/rail-right.webp`} alt="" />
                <img fetchPriority="low" className="bar-top" src={`${ART}/top-edge.webp`} alt="" />
                <img fetchPriority="low" className="bar-bottom" src={`${ART}/bottom-edge.webp`} alt="" />
                <img fetchPriority="low" className="port left" src={`${ART}/top-part-left.webp`} alt="" />
                <img fetchPriority="low" className="port right" src={`${ART}/top-part-right.webp`} alt="" />
                {["tl", "tr", "bl", "br"].map((c) => (
                  <img key={c} fetchPriority="low" className={`mount ${c}`} src={`${ART}/mount.webp`} alt="" />
                ))}
                <img fetchPriority="low" className="bar-clip" src={`${ART}/clip.webp`} alt="" />
                <img fetchPriority="low" className="pins" src={`${ART}/pins.svg`} alt="" />
              </div>
            </div>
          </div>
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
        {/* grainy fade into the charcoal at the bottom, under the board and text */}
        <div className="about-fade" aria-hidden="true" />
      </div>
      {/* and at the section's top edge, over everything above the board */}
      <div className="about-fade-top" aria-hidden="true" />
    </section>
  );
}
