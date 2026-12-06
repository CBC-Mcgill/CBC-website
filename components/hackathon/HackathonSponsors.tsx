import Image from "next/image";

export function HackathonSponsors() {
  return (
    <section className="inside sponsors" id="sponsors" aria-labelledby="sponsors-title">
      <div className="wide">
        <div className="section-head">
          <h2 id="sponsors-title">Sponsors</h2>
          <p>These organizations backed the 2026 hackathon. Sponsors for 2027 haven’t been announced.</p>
        </div>
        <div className="chip-bank" data-wire="both">
          <h3>Track prizes</h3>
          <ul><li><a className="ic" href="https://rootly.com"><span className="logo"><Image src="/hackathon-3d/assets/sponsors/rootlyhq_logo.jpg" alt="" width="200" height="200" /></span><strong>Rootly</strong><span>Neuroscience and mental health</span></a></li><li><a className="ic" href="https://pcare.ca"><span className="logo"><Image src="/hackathon-3d/assets/sponsors/pcare+_logo.jpg" alt="" width="200" height="200" /></span><strong>PCare+</strong><span>Biology and physical health</span></a></li><li><a className="ic" href="https://brimfinancial.com"><span className="logo"><Image src="/hackathon-3d/assets/sponsors/brimfinancial_logo.jpg" alt="" width="200" height="200" /></span><strong>Brim Financial</strong><span>Economic empowerment and education</span></a></li></ul>
        </div>
        <div className="chip-bank" data-wire="both">
          <h3>Food and drink</h3>
          <ul><li><a className="ic" href="https://dominos.com"><span className="logo"><Image src="/hackathon-3d/assets/sponsors/dominos_pizza_logo.jpg" alt="" width="200" height="200" /></span><strong>Domino’s</strong><span>Pizza</span></a></li><li><a className="ic" href="https://drinkpoppi.com"><span className="logo"><Image src="/hackathon-3d/assets/sponsors/poppi_logo.jpg" alt="" width="200" height="200" /></span><strong>poppi</strong><span>Drinks</span></a></li><li><a className="ic" href="https://redbull.com"><span className="logo"><Image src="/hackathon-3d/assets/sponsors/red_bull_logo.jpg" alt="" width="200" height="200" /></span><strong>Red Bull</strong><span>Energy</span></a></li></ul>
        </div>
        <div className="chip-bank" data-wire="both">
          <h3>Partners</h3>
          <ul><li><a className="ic" href="https://anthropic.com"><span className="logo"><Image src="/hackathon-3d/assets/sponsors/anthropic_mark.png" alt="" width="172" height="122" /></span><strong>Anthropic</strong><span>Partner</span></a></li><li><a className="ic" href="https://mcgillvc.ca"><span className="logo"><Image className="wordmark-logo" src="/hackathon-3d/assets/sponsors/mcgill_ventures_logo.jpg" alt="" width="200" height="200" /></span><strong>McGill Ventures</strong><span>Partner</span></a></li><li><a className="ic empty" href="mailto:mcgillclaudebuilders@gmail.com?subject=Hackathon%202027%20sponsorship"><strong>Your company</strong><span>Sponsor the 2027 hackathon</span></a></li></ul>
        </div>
      </div>
    </section>
  );
}
