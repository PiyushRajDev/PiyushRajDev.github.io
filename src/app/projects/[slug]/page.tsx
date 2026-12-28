import type { Metadata } from "next";

/** Old project pages. GitHub Pages can't redirect, so each one forwards itself. */
const MOVED: Record<string, { name: string; to: string }> = {
  "skill-lighthouse": { name: "SkillLighthouse", to: "/#skilllighthouse" },
  trendy: { name: "StyleSense", to: "/#stylesense" },
  metaspace: { name: "Metaspace", to: "/#metaspace" },
};

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(MOVED).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = MOVED[(await params).slug];
  return { title: `${name} has moved`, robots: { index: false } };
}

export default async function Moved({ params }: Props) {
  const { name, to } = MOVED[(await params).slug];
  return (
    <main className="missing">
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <h1>{name} has moved.</h1>
      <p>
        <a href={to}>Read about it on the home page</a>
      </p>
    </main>
  );
}
