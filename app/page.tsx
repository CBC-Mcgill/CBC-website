import Image from "next/image";
import Link from "next/link";
import { BuildTeamArt, DemoDayArt, IdeaArt, WorkshopArt } from "@/components/home/ClubArt";
import { clubLinks } from "@/data/links";
import { leadership } from "@/data/people";
import { projects } from "@/data/projects";
import s from "./home.module.css";

const formats = [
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

const stats = [
  { value: "250+", label: "students hosted" },
  { value: "7+", label: "schools represented" },
  { value: "$5,000+", label: "in sponsorship for student projects" },
];

const external = { target: "_blank", rel: "noopener noreferrer" };

/** Bare web addresses are too long for a card, so those links read "Open it". */
const linkText = (label?: string) => (label && !label.includes(".") ? label : "Open it");

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

export default function HomePage() {
  const featured = projects.find((p) => p.featured);
  const more = projects.filter((p) => !p.featured).slice(0, 3);

  return (
    <div className={s.page}>
      <section>
        <Image
          className={s.heroPhoto}
          src="/assets/hackathon_26_photos/2U3A6039.jpg"
          alt="The full room at the 2026 Claude Builders Hackathon"
          width={5878}
          height={3919}
          sizes="100vw"
          preload
        />
        <div className={`container ${s.hero}`}>
          <h1>
            Build things <span>people actually use.</span>
          </h1>
          <p className={s.heroText}>
            Claude Builder Club is where McGill students learn to build with AI,
            together.{" "}
            <span className={s.muted}>
              Free to join. Members get Claude Pro and API credits.
            </span>
          </p>
          <a className="btn" href={clubLinks.signup} {...external}>
            Join the club
          </a>
        </div>
      </section>

      <section className={`container ${s.section}`}>
        <h2 className={s.sectionTitle}>What the club does</h2>
        <ul className={s.panels}>
          {formats.map(({ title, text, detail, tone, Art }) => (
            <li key={title} className={`${s.panel} ${tone}`}>
              <div>
                <h3>{title}</h3>
                <p>
                  {text} <span className={s.muted}>{detail}</span>
                </p>
              </div>
              <Art />
            </li>
          ))}
        </ul>
      </section>

      <section className={`container ${s.section}`}>
        <div className={s.head}>
          <h2>Built by members</h2>
          <Link className={s.textLink} href="/projects">
            All projects
          </Link>
        </div>

        {featured && (
          <article className={`${s.feature} ${s.pale}`}>
            <div>
              <h3>{featured.name}</h3>
              <p>
                {featured.summary}{" "}
                <span className={s.muted}>Led by {featured.leads}.</span>
              </p>
              {featured.url && (
                <a className={s.textLink} href={featured.url} {...external}>
                  Try it
                </a>
              )}
            </div>
            {featured.image && (
              <Image
                src={featured.image.src}
                alt={featured.image.alt}
                width={featured.image.width}
                height={featured.image.height}
                sizes="(min-width: 720px) 900px, 130vw"
              />
            )}
          </article>
        )}

        <ul className={s.cards}>
          {more.map((project) => (
            <li key={project.slug}>
              <div className={s.cardMedia}>
                {project.image ? (
                  <Image
                    src={project.image.src}
                    alt={project.image.alt}
                    width={project.image.width}
                    height={project.image.height}
                    sizes="(min-width: 1240px) 390px, (min-width: 720px) 31vw, 92vw"
                  />
                ) : (
                  <span aria-hidden="true">{project.name}</span>
                )}
              </div>
              <h3>{project.name}</h3>
              <p>
                {project.summary}{" "}
                <span className={s.muted}>Led by {project.leads}.</span>
              </p>
              {project.url && (
                <a className={s.textLink} href={project.url} {...external}>
                  {linkText(project.urlLabel)}
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="container">
        <div className={s.hackathon}>
          <div>
            <h2>Claude Builders Hackathon</h2>
            <p>
              Our flagship event. Students from McGill and beyond spend a day
              building social-impact projects with Claude.{" "}
              <span className={s.muted}>Last held April 4, 2026.</span>
            </p>
            <div className={s.links}>
              <Link className={s.textLink} href="/hackathon">
                See the 2026 recap
              </Link>
              <a className={s.textLink} href="/sponsors">
                Sponsor the next one
              </a>
            </div>
            <dl>
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt>{stat.label}</dt>
                  <dd>{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Image
            src="/assets/hackathon_26_photos/2U3A6008.jpg"
            alt="The audience applauding during presentations"
            width={6000}
            height={4000}
            sizes="(min-width: 720px) 50vw, 92vw"
          />
        </div>
      </section>

      <section className={`container ${s.section} ${s.team}`}>
        <div className={s.head}>
          <h2>The students running it</h2>
          <Link className={s.textLink} href="/people">
            Meet the whole team
          </Link>
        </div>
        <ul className={s.people}>
          {leadership.map((person) => (
            <li key={person.name}>
              {person.photo ? (
                <Image
                  src={encodeURI(`/${person.photo}`)}
                  alt={`Portrait of ${person.name}`}
                  width={600}
                  height={750}
                  sizes="(min-width: 1000px) 150px, (min-width: 720px) 24vw, 46vw"
                />
              ) : (
                <span className={s.initials} aria-hidden="true">
                  {initials(person.name)}
                </span>
              )}
              <h3>{person.name}</h3>
              <p className={s.muted}>{person.role}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`container ${s.ideaSection}`}>
        <div className={`${s.idea} ${s.blue}`}>
          <div>
            <h2>
              Bring an idea. <span>Or just yourself.</span>
            </h2>
            <p>
              Membership is free for McGill students. Fill in the form and say hi
              in Discord.
            </p>
            <div className={s.links}>
              <a className={`btn ${s.lightButton}`} href={clubLinks.signup} {...external}>
                Join the club
              </a>
              <a className={s.textLink} href={clubLinks.discord} {...external}>
                Say hi in Discord
              </a>
            </div>
          </div>
          <IdeaArt />
        </div>
      </section>
    </div>
  );
}
