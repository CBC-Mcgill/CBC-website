import Image from "next/image";
import Link from "next/link";
import { IdeaArt } from "@/components/home/ClubArt";
import { ClubCards, CreditsCard } from "@/components/home/ClubCards";
import { CountUp } from "@/components/motion/CountUp";
import { PeopleCarousel } from "@/components/home/PeopleCarousel";
import { Button } from "@/components/ui/Button";
import { clubLinks } from "@/data/links";
import { leadership } from "@/data/people";
import { projects } from "@/data/projects";
import { projectLinkText } from "@/lib/projectLinkText";
import s from "./home.module.css";

const stats = [
  { value: 250, prefix: "", label: "students hosted" },
  { value: 7, prefix: "", label: "schools represented" },
  { value: 5000, prefix: "$", label: "in sponsorship for student projects" },
];

const external = { target: "_blank", rel: "noopener noreferrer" };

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
      <section className={s.hero}>
        <div className={`container ${s.heroCopy}`}>
          <h1>
            Build things <span>people actually use.</span>
          </h1>
          <p className={s.heroText}>Where McGill students build with AI, together.</p>
          <Button href={clubLinks.signup} {...external}>
            Join the club
          </Button>
        </div>
        <Image
          className={s.heroPhoto}
          src="/assets/hackathon_26_photos/2U3A6039.jpg"
          alt="The full room at the 2026 Claude Builders Hackathon"
          width={5878}
          height={3919}
          sizes="100vw"
          preload
        />
      </section>

      <section className={`container ${s.section}`}>
        <h2 className={s.sectionTitle}>What the club does</h2>
        <ClubCards />
        <CreditsCard />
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
                <Button className={s.featureCta} href={featured.url} {...external}>
                  Try it
                </Button>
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
                <Button variant="muted" size="small" className={s.cardCta} href={project.url} {...external}>
                  {projectLinkText(project.urlLabel)}
                </Button>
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
              <Button as={Link} variant="yellow" href="/hackathon">
                See the 2026 recap
              </Button>
              <Button variant="muted" href="/sponsors">
                Sponsor the next one
              </Button>
            </div>
            <dl>
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt>{stat.label}</dt>
                  <dd>
                    <CountUp value={stat.value} prefix={stat.prefix} suffix="+" />
                  </dd>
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
        <div className={s.people}>
        <PeopleCarousel label="The students running the club">
          {leadership.map((person) => (
            <li key={person.name}>
              {person.photo ? (
                <Image
                  src={encodeURI(`/${person.photo}`)}
                  alt={`Portrait of ${person.name}`}
                  width={600}
                  height={750}
                  sizes="250px"
                  draggable={false}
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
        </PeopleCarousel>
        </div>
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
              <Button variant="yellow" href={clubLinks.signup} {...external}>
                Join the club
              </Button>
              <Button variant="muted" href={clubLinks.discord} {...external}>
                Say hi in Discord
              </Button>
            </div>
          </div>
          <IdeaArt />
        </div>
      </section>
    </div>
  );
}
