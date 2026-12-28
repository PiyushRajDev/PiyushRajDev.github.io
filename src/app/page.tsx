import Image from "next/image";
import { Call } from "@/components/Call";
import { CopyButton } from "@/components/CopyButton";
import { SchemeToggle } from "@/components/SchemeToggle";
import { Work } from "@/components/Work";
import { identity } from "@/data/identity";
import { site } from "@/data/site";

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: identity.name,
  url: site.url,
  jobTitle: "Backend engineer",
  sameAs: [identity.github, identity.linkedin, identity.x],
};

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>

      <header className="bar">
        <a className="bar__name" href="#top">
          {identity.name}
        </a>
        <nav aria-label="Main">
          <a href="#work">Work</a>
          <a href="#contact">Contact</a>
          <a href={identity.resume}>Résumé</a>
          <a className="bar__wide" href={identity.github}>
            GitHub
          </a>
          <a className="bar__wide" href={identity.linkedin}>
            LinkedIn
          </a>
        </nav>
      </header>

      <main id="main">
        <div className="hero" id="top">
          <h1>I kill voice calls to see if they survive.</h1>
          <p className="hero__intro">
            I’m Piyush Raj, a backend engineer working on real-time voice. This is a call between a
            person and a bot. Kill the bot’s server mid-sentence and hear what the caller hears.
          </p>
          <Call />
        </div>

        <Work />

        <section className="contact" id="contact" aria-labelledby="contact-title">
          <Image
            src="/piyush-avatar.webp"
            alt="Ink portrait of Piyush Raj"
            width={144}
            height={144}
          />
          <h2 id="contact-title">Does your voice product drop calls? I’d like to work on that.</h2>
          <p>
            I’m a computer science student in India, open to internships and to backend, real-time
            and voice AI roles.
          </p>
          <p className="contact__email">
            <a href={`mailto:${identity.email}`}>{identity.email}</a>
            <CopyButton text={identity.email} what="email address" />
          </p>
          <ul className="contact__links">
            <li>
              <a href={identity.resume}>Résumé (PDF)</a>
            </li>
            <li>
              <a href={identity.linkedin}>LinkedIn</a>
            </li>
            <li>
              <a href={identity.github}>GitHub</a>
            </li>
            <li>
              <a href={identity.x}>X</a>
            </li>
          </ul>
        </section>
      </main>

      <footer className="footer">
        <p>
          The yellow is borrowed from India’s STD/ISD/PCO phone booths.{" "}
          <a href={`${identity.github}/PiyushRajDev.github.io`}>Source of this site</a>
        </p>
        <SchemeToggle />
      </footer>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }}
      />
    </>
  );
}
