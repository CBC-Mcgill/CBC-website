import { BuildTeamArt, ClubCardPaints, DemoDayArt, WorkshopArt } from "./ClubCardArt";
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
