import { BuildTeamArt, ClubCardPaints, DemoDayArt, WorkshopArt } from "./ClubCardArt";
import { Button } from "@/components/ui/Button";
import { clubLinks } from "@/data/links";
import { gradClawd } from "./gradClawd";
import { PlayOnHover } from "./PlayOnHover";
import s from "./ClubCards.module.css";

const cards = [
  {
    title: "Workshops",
    text: "Hands-on sessions on Claude Code, the Claude API and agent patterns.",
    detail: "Bring a laptop, leave with something running.",
    tone: s.blue,
    Art: WorkshopArt,
  },
  {
    title: "Build teams",
    text: "Small teams ship a real tool for McGill students over the semester.",
    detail: "Weekly check-ins and a demo at the end.",
    tone: s.yellow,
    Art: BuildTeamArt,
  },
  {
    title: "Hackathon and demo days",
    text: "The Claude Builders Hackathon every spring, plus demo days through the year.",
    detail: "Members show what they made to the club and our partners.",
    tone: s.pale,
    Art: DemoDayArt,
  },
];

/** What the club does: three worn metal plates, each with a drawing that loops while it is pointed at. */
export function ClubCards() {
  return (
    <>
      <ClubCardPaints />
      <ul className={s.cards}>
        {cards.map(({ title, text, detail, tone, Art }) => (
          <PlayOnHover key={title} className={`${s.card} ${tone}`}>
            <span className={s.plate} aria-hidden="true" />
            <div className={s.copy}>
              <h3>{title}</h3>
              <p>
                {text} <span>{detail}</span>
              </p>
            </div>
            <Art />
          </PlayOnHover>
        ))}
      </ul>
    </>
  );
}

/** Two pixel stars beside the sprite: [centre x, top y, colour]. */
const sparkles: [number, number, string][] = [
  [5, 3, "#ffc928"],
  [37, 15, "#fff"],
];

/** The free credits row under the cards: the same worn plate in Claude orange, with pixel Clawd on the right. */
export function CreditsCard() {
  return (
    <div className={`${s.card} ${s.orange} ${s.credits}`}>
      <span className={s.plate} aria-hidden="true" />
      <div className={s.copy}>
        <h3>Free Claude Pro &amp; API Credits</h3>
        <p>
          McGill students get 3 months of Claude Pro and API credits by coming to one of our workshops.{" "}
          <span>Follow us on Instagram to stay informed!</span>
        </p>
        <Button className={s.creditsCta} size="small" href={clubLinks.instagram} target="_blank" rel="noopener noreferrer">
          Instagram
        </Button>
      </div>
      <svg className={s.creditsClawd} viewBox="1 -3 40 26" shapeRendering="crispEdges" aria-hidden="true">
        {gradClawd.map(([x, y, w, fill]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} fill={fill} />
        ))}
        {sparkles.map(([x, y, fill]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y - 1}h1v1h1v1h-1v1h-1v-1h-1v-1h1z`} fill={fill} />
        ))}
      </svg>
    </div>
  );
}
