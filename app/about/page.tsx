import Image from "next/image";
import Link from "next/link";
import { IdeaArt } from "@/components/home/ClubArt";
import { Button } from "@/components/ui/Button";
import { clubLinks } from "@/data/links";
import h from "../home.module.css";
import s from "./about.module.css";

export const metadata = {
  title: "About",
  description:
    "What Claude Builder Club is, what members get, and how a semester runs.",
};

const benefits = [
  { title: "Free Claude Pro access", text: "3 months, by coming to one of our workshops." },
  { title: "Anthropic API credits", text: "For your build team's project." },
  { title: "Claude Code workshops", text: "Hands-on, bi-weekly, laptop required." },
  { title: "Hackathons and demo days", text: "Build in a day, then show it to the room." },
  { title: "A build team", text: "Weekly check-ins that keep you shipping." },
];

const steps = [
  { title: "Kickoff and onboarding", text: "Meet the club, pick a track, get your Claude access." },
  { title: "Workshop cycles", text: "Bi-weekly sessions, each one ends with something running." },
  { title: "Build teams", text: "Weekly check-ins toward a shipped tool." },
  { title: "Demo day and hackathon", text: "Show it to the club and our partners." },
];

const external = { target: "_blank", rel: "noopener noreferrer" };

/** Shares the home page's text roles, section spacing and coloured panels (home.module.css). */
export default function AboutPage() {
  return (
    <div className={h.page}>
      <header className={`container page-head ${s.header}`}>
        <h1>
          A club for people who would rather{" "}
          <span className={s.build}>
            <span className={s.hammer} aria-hidden="true">
              🔨
            </span>
            build
          </span>{" "}
          it.
        </h1>
        <p className="lead">
          Claude Builder Club started at McGill as a place to learn AI by
          shipping with it. We are part of Anthropic&apos;s Claude Campus
          program, we are run by students, and everything we make is open
          source.
        </p>
      </header>

      <section className={`container ${s.split}`} aria-labelledby="what-we-do">
        <Image
          className={s.photo}
          src="/assets/hackathon_26_photos/ralph_table.jpg"
          alt="Students talking with organizers at the club table"
          width={2048}
          height={1365}
          sizes="(min-width: 1240px) 590px, (min-width: 860px) 48vw, 92vw"
        />
        <div className={s.prose}>
          <h2 id="what-we-do">What we do</h2>
          <p>
            We run hands-on workshops on Claude Code, the Claude API and agent
            patterns. Everyone leaves with something running.
          </p>
          <p>
            Members join small build teams that ship a real tool for McGill
            students over a semester, with weekly check-ins to keep it moving.
          </p>
          <p>
            Every spring we host the Claude Builders Hackathon, and through the
            year we hold demo days where members show their work to the club
            and our partners.
          </p>
          <Button as={Link} variant="muted" size="small" href="/projects">
            See the projects
          </Button>
        </div>
      </section>

      <section className={`container ${h.section}`} aria-labelledby="members-get">
        <h2 id="members-get" className={h.sectionTitle}>
          What members get
        </h2>
        <ul className={s.benefits}>
          {benefits.map((b) => (
            <li key={b.title}>
              <h3>{b.title}</h3>
              <p>{b.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`container ${h.section}`} aria-labelledby="semester">
        <div className={s.semester}>
          <h2 id="semester">How a semester runs</h2>
          <ol>
            {steps.map((step, i) => (
              <li key={step.title}>
                <span className={s.numeral} aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`container ${h.ideaSection}`} aria-labelledby="join">
        <div className={`${h.idea} ${h.blue}`}>
          <div>
            <h2 id="join">
              Bring an idea. <span>Or just yourself.</span>
            </h2>
            <p>
              Membership is free for McGill students. Fill in the form and say
              hi in Discord.
            </p>
            <div className={h.links}>
              <Button variant="yellow" href={clubLinks.signup} {...external}>
                Open the membership form
              </Button>
              <Button variant="muted" href={clubLinks.discord} {...external}>
                Join the Discord
              </Button>
            </div>
          </div>
          <IdeaArt />
        </div>
      </section>
    </div>
  );
}
