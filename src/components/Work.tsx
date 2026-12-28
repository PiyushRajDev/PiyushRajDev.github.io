import Image from "next/image";
import localFont from "next/font/local";
import type { ReactNode } from "react";

const devanagari = localFont({ src: "../fonts/anek-devanagari.woff2", preload: false });
const tamil = localFont({ src: "../fonts/anek-tamil.woff2", preload: false });
const kannada = localFont({ src: "../fonts/anek-kannada.woff2", preload: false });

type CaseProps = {
  id: string;
  name: string;
  /** Replaces the name in the heading. Its alt text must be the name. */
  logo?: ReactNode;
  what: string;
  links: { label: string; href: string }[];
  visual: ReactNode;
  problem: string;
  decision: string;
  result: string;
  limit: string;
};

function Case({ id, name, logo, what, links, visual, ...story }: CaseProps) {
  return (
    <article className="case" id={id} aria-labelledby={`${id}-name`}>
      <header className="case__head">
        <h3 id={`${id}-name`}>{logo ?? name}</h3>
        <p>{what}</p>
        <p className="case__links">
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
              <span className="visually-hidden">: {name}</span>
            </a>
          ))}
        </p>
      </header>
      <figure className="case__visual">{visual}</figure>
      <dl className="case__story">
        <div>
          <dt>Problem</dt>
          <dd>{story.problem}</dd>
        </div>
        <div>
          <dt>Decision</dt>
          <dd>{story.decision}</dd>
        </div>
        <div>
          <dt>Result</dt>
          <dd>{story.result}</dd>
        </div>
        <div>
          <dt>Known limit</dt>
          <dd>{story.limit}</dd>
        </div>
      </dl>
    </article>
  );
}

function Languages() {
  return (
    <>
      <div className="languages">
        <p className="languages__spoken">
          <span lang="hi" className={devanagari.className}>
            कल कॉलेज आ रहे हो?
          </span>
          <small>Spoken once, in Hindi</small>
        </p>
        <p>
          <span lang="ta" className={tamil.className}>
            நாளைக்கு நீ காலேஜுக்கு வருகிறாயா?
          </span>
          <small>Heard in Tamil</small>
        </p>
        <p>
          <span lang="kn" className={kannada.className}>
            ನೀನು ನಾಳೆ ಕಾಲೇಜಿಗೆ ಬರುತ್ತೀಯಾ?
          </span>
          <small>Heard in Kannada</small>
        </p>
      </div>
      <figcaption>“Are you coming to college tomorrow?” in three of Vāk’s 11 languages.</figcaption>
    </>
  );
}

function CacheReads() {
  return (
    <>
      <div className="reads">
        <p>
          Shared connection <b>1,958 ms</b>
        </p>
        <i style={{ inlineSize: "100%" }} />
        <p>
          Its own connection <b>about 1 ms</b>
        </p>
        <i style={{ inlineSize: `${100 / 1958}%` }} />
      </div>
      <figcaption>One cache read, drawn to scale. The second bar is there.</figcaption>
    </>
  );
}

/** Two drawings from the logo kit, because the dark one is not just recoloured. */
function SkillLighthouseLogo() {
  const size = { alt: "SkillLighthouse", width: 805, height: 258, className: "logo" };
  return (
    <>
      <Image {...size} src="/skilllighthouse/logo.svg" data-for="light" />
      <Image {...size} src="/skilllighthouse/logo-on-dark.svg" data-for="dark" />
    </>
  );
}

const PILOT = 487;

function Pilot() {
  return (
    <>
      <div
        className="pilot"
        role="img"
        aria-label={`${PILOT} dots, one per repository. One is marked as failed.`}
      >
        {Array.from({ length: PILOT }, (_, index) => (
          <i key={index} data-failed={index === 311 || undefined} />
        ))}
      </div>
      <figcaption>Every repository in the pilot. The red one is the failure.</figcaption>
    </>
  );
}

export function Work() {
  return (
    <section className="work" id="work" aria-labelledby="work-title">
      <h2 id="work-title">Three things I built, and where each one breaks</h2>

      <Case
        id="vak"
        name="Vāk"
        what="A voice room where everyone speaks their own language and hears everyone else in theirs."
        links={[
          { label: "Try it live", href: "https://vak-amber.vercel.app" },
          { label: "Read the code", href: "https://github.com/PiyushRajDev/vak" },
        ]}
        visual={<Languages />}
        problem="Several listeners can need a translated voice at the same moment. When I sent three speech requests at once, the provider answered with HTTP 429, too many requests."
        decision="Stream speech over WebSockets instead, and generate each line once per language and voice rather than once per listener."
        result="Two streams ran in parallel without errors, with first audio in about 387 ms."
        limit="A room lives in one server’s memory. If that server restarts, every call on it ends. The call at the top of this page is how I’m learning to fix that."
      />

      <Case
        id="stylesense"
        name="StyleSense"
        what="Fashion search and recommendations, built on Elasticsearch, Postgres and Redis Streams."
        links={[{ label: "Read the code", href: "https://github.com/PiyushRajDev/trendy" }]}
        visual={<CacheReads />}
        problem="On an idle local Redis, every cache read took almost two seconds."
        decision="The event consumer was making a blocking read on the same connection, so everything else waited behind it. I gave the consumer a connection of its own."
        result="Cache reads dropped from 1,958 ms to about 1 ms."
        limit="It is a learning project. There is no sign-in, so anyone who can reach the API can edit products."
      />

      <Case
        id="skilllighthouse"
        name="SkillLighthouse"
        logo={<SkillLighthouseLogo />}
        what="Scores how ready a student is for engineering jobs from their code. I co-founded it, in a team of two."
        links={[{ label: "Read the code", href: "https://github.com/PiyushRajDev/slh" }]}
        visual={<Pilot />}
        problem="A score that affects someone’s job search has to be explainable, and analysing a repository takes too long to do inside a web request."
        decision="Score with fixed rules instead of an AI model, so the same code always gets the same result. Run the analysis in background workers that retry when they fail."
        result="We piloted it on 487 repositories from 120 students, with one pipeline failure."
        limit="The analyser is checked by scripts that need GitHub access, not by automated tests. The project is finished."
      />

      <div className="also" id="also">
        <h3>Also</h3>
        <div className="also__list">
          <p>
            <a href="https://github.com/PiyushRajDev/metaspace">Metaspace</a> is a 2D room you walk
            around while talking over video. The server checks every step and sends you back if you
            try to walk through a wall.
          </p>
          <p>
            <a href="https://oasix.in">OASIX</a> is an AI marketing operator for Indian fashion
            brands. The site and waitlist are live, and the operator is still being built.
          </p>
        </div>
      </div>
    </section>
  );
}
