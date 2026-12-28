import Image from "next/image";
import type { ReactNode } from "react";
import { Analyser } from "@/demos/Analyser";
import { Feed } from "@/demos/Feed";
import { Office } from "@/demos/Office";
import { Shop } from "@/demos/Shop";
import { VakRoom } from "@/demos/VakRoom";

type CaseProps = {
  id: string;
  name: string;
  /** Replaces the name in the heading. Its alt text must be the name. */
  logo?: ReactNode;
  what: string;
  built: string;
  links: { label: string; href: string }[];
  demo: ReactNode;
  /** What in the demo is the project's own code, and what isn't. */
  real: string;
  story: [term: string, text: string][];
  howTitle?: string;
  how: string[];
  extra?: ReactNode;
};

function Case(props: CaseProps) {
  const { id, name, logo, what, built, links, demo, real, story, how, extra } = props;
  return (
    <article className="case" id={id} aria-labelledby={`${id}-name`}>
      <header className="case__head">
        <h3 id={`${id}-name`}>{logo ?? name}</h3>
        <p>{what}</p>
        <p className="case__built">Built with {built}.</p>
        <p className="case__links">
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
              <span className="visually-hidden">: {name}</span>
            </a>
          ))}
        </p>
      </header>
      <div className="case__body">
        {demo}
        <p className="case__real">{real}</p>
        <dl className="case__story">
          {story.map(([term, text]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <h4>{props.howTitle ?? "How it works"}</h4>
        <ol className="case__how">
          {how.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {extra}
      </div>
    </article>
  );
}

/** Two drawings from the logo kit, because the dark one is not just recoloured. */
function SkillLighthouseLogo() {
  const size = { width: 805, height: 258, className: "logo" };
  return (
    <>
      <Image {...size} alt="SkillLighthouse" src="/skilllighthouse/logo.svg" data-for="light" />
      <Image
        {...size}
        alt="SkillLighthouse"
        src="/skilllighthouse/logo-on-dark.svg"
        data-for="dark"
      />
    </>
  );
}

const PILOT = 487;

function Pilot() {
  return (
    <figure className="case__figure">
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
    </figure>
  );
}

export function Work() {
  return (
    <section className="work" id="work" aria-labelledby="work-title">
      <h2 id="work-title">Five projects you can try, and where each one breaks</h2>

      <Case
        id="vak"
        name="Vāk"
        what="A voice room where everyone speaks their own language and hears everyone else in theirs."
        built="Node.js, WebSockets, React, and speech and translation from Gnani and Sarvam"
        links={[
          { label: "Try it live", href: "https://vak-amber.vercel.app" },
          { label: "Read the code", href: "https://github.com/PiyushRajDev/vak" },
        ]}
        demo={<VakRoom />}
        real="The grouping rule is the one Vāk runs. The lines are samples from its landing page, so nothing is translated live here."
        story={[
          [
            "Problem",
            "Several listeners can need a translated voice at the same moment. When I sent three speech requests at once, the provider answered with HTTP 429, too many requests.",
          ],
          [
            "Decision",
            "Stream speech over WebSockets instead, and generate each line once per language and voice rather than once per listener.",
          ],
          [
            "Result",
            "Two streams ran in parallel without errors, with first audio in about 387 ms. The live version handles 11 languages.",
          ],
          [
            "Known limit",
            "A room lives in one server’s memory. If that server restarts, every call on it ends. The call at the top of this page is how I’m learning to fix that.",
          ],
        ]}
        how={[
          "Your browser streams the microphone to the server over a WebSocket.",
          "Speech recognition turns it into text, and the text is translated once per language in the room.",
          "Speech synthesis reads each translation aloud, and every listener gets only their own.",
          "A listener who falls about 10 seconds behind has audio skipped, so one slow connection can’t fill the server’s memory.",
        ]}
      />

      <Case
        id="stylesense"
        name="StyleSense"
        what="Fashion search and recommendations that react to what shoppers do."
        built="NestJS, Postgres, Elasticsearch, Redis Streams and Next.js"
        links={[{ label: "Read the code", href: "https://github.com/PiyushRajDev/trendy" }]}
        demo={<Shop />}
        real="The products, event weights and two second blocking read come from StyleSense. Redis and Elasticsearch are replaced by small stand-ins in your browser, so the wait is real but the numbers are your browser’s."
        story={[
          ["Problem", "On an idle local Redis, every cache read took almost two seconds."],
          [
            "Decision",
            "The event consumer was making a blocking read on the same connection, so everything else waited behind it. I gave the consumer a connection of its own.",
          ],
          ["Result", "Cache reads dropped from 1,958 ms to about 1 ms."],
          [
            "Known limit",
            "It is a learning project. There is no sign-in, so anyone who can reach the API can edit products.",
          ],
        ]}
        how={[
          "Each view, click, cart add or purchase is checked for duplicates, then written to a Redis Stream.",
          "A consumer updates the trending scores and acknowledges the event in one transaction, so a dropped connection can’t count it twice.",
          "An event that Redis rejects moves to a separate stream for inspection instead of being lost.",
          "Product changes go to Postgres first, then to the Elasticsearch index that serves search.",
        ]}
      />

      <Case
        id="skilllighthouse"
        name="SkillLighthouse"
        logo={<SkillLighthouseLogo />}
        what="Scores how ready a student is for engineering jobs from their code. I co-founded it, in a team of two."
        built="TypeScript, Express, Next.js, Postgres, Redis and BullMQ"
        links={[{ label: "Read the code", href: "https://github.com/PiyushRajDev/slh" }]}
        demo={<Analyser />}
        real="The scoring rules are SkillLighthouse’s own, and each floor is one part of the score. The repository is made up, and the real analyser measures all of this from the code."
        story={[
          [
            "Problem",
            "A score that affects someone’s job search has to be explainable, and analysing a repository takes too long to do inside a web request.",
          ],
          [
            "Decision",
            "Score with fixed rules instead of an AI model, so the same code always gets the same result. Run the analysis in background workers that retry when they fail.",
          ],
          [
            "Result",
            "We piloted it on 487 repositories from 120 students, with one pipeline failure.",
          ],
          [
            "Known limit",
            "The analyser is checked by scripts that need GitHub access, not by automated tests. The project is finished.",
          ],
        ]}
        how={[
          "A worker clones the repository and measures its structure, complexity, tests, git history and deployment setup.",
          "Fixed rules turn those measurements into six scores that add up to one.",
          "Signs of gaming, such as a barely changed fork, lower the confidence and can cost up to 10 points.",
          "The final index is 55% problem solving and 45% projects by default, and the weights can be changed.",
        ]}
        extra={<Pilot />}
      />

      <Case
        id="metaspace"
        name="Metaspace"
        what="A shared room in the browser. Build a map, walk around it together and talk over video."
        built="Next.js, PixiJS, WebSockets, Express, Postgres and LiveKit"
        links={[{ label: "Read the code", href: "https://github.com/PiyushRajDev/metaspace" }]}
        demo={<Office />}
        real="The move check is the one Metaspace’s server runs. The real room is drawn from above in 2D, and this one is in 3D. The other two people stand still here."
        story={[
          [
            "Problem",
            "If every step waits for the server, walking feels late. If the browser decides on its own, anyone can walk through walls.",
          ],
          ["Decision", "Draw the step at once and send it to the server, which has the last word."],
          [
            "Result",
            "The server refuses any step that is too long, off the map or into something solid. Tests cover invalid moves, reconnecting and database failures.",
          ],
          [
            "Known limit",
            "Everyone in a room hears everyone else at the same volume. Fading people out as they walk away is the next thing to build.",
          ],
        ]}
        how={[
          "The browser draws your step and sends the new tile over a WebSocket.",
          "The server checks that it is one tile away, inside the map and not blocked, then tells everyone else.",
          "If it refuses, it replies with your real position and the browser moves you back.",
          "Audio and video travel separately through LiveKit, so a busy call doesn’t slow down walking.",
        ]}
      />

      <Case
        id="oasix"
        name="OASIX"
        what="An AI marketing operator for small brands that sell on Instagram. It finds the one post worth answering and drafts the Reel."
        built="React, Vite, GSAP and Supabase so far"
        links={[
          { label: "Visit the site", href: "https://oasix.in" },
          { label: "Read the code", href: "https://github.com/PiyushRajDev/Oasix" },
        ]}
        demo={<Feed />}
        real="This is the sample case from the OASIX site. The brand, people, numbers and verdicts are made up, and no AI is running."
        story={[
          [
            "Problem",
            "A small brand sees more trends and comments than it can follow, and has to guess which one is worth making a video about.",
          ],
          [
            "Decision",
            "Turn down most posts and give the reason each time, so the brand can check the thinking and not only the result.",
          ],
          [
            "Status",
            "The site and waitlist are live. The operator itself is still being built, and it has no customers yet.",
          ],
          [
            "Known limit",
            "The waitlist’s submission limit runs in the browser, so it doesn’t stop a script.",
          ],
        ]}
        howTitle="How it is meant to work"
        how={[
          "Read public posts on Reels, Shorts, Threads, Reddit and X.",
          "Pick one that suits the brand, and say why the others were turned down.",
          "Draft the hook, the shots, the caption and the reply.",
          "Wait for the brand to approve. Nothing is posted without a yes.",
        ]}
      />
    </section>
  );
}
