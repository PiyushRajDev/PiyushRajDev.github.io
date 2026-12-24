export type PortfolioProject = {
  number: string;
  name: string;
  category: string;
  summary: string;
  engineering: string;
  stack: readonly string[];
  status: string;
  /** Left out when the code is private. */
  repository?: string;
  live?: string;
};

export const projects: readonly PortfolioProject[] = [
  {
    number: "01",
    name: "Vāk",
    category: "MULTILINGUAL REAL-TIME VOICE",
    summary:
      "A shared voice room where each participant hears the others in their own language, spoken by a synthetic voice, with captions in both languages.",
    engineering:
      "The core challenge is the live audio pipeline: capture, speech recognition, translation, synthesis and delivery, coordinated around room state.",
    stack: ["React", "Node.js", "WebSocket", "Gnani", "Sarvam"],
    status: "LIVE DEMO",
    repository: "https://github.com/PiyushRajDev/vak",
    live: "https://vak-amber.vercel.app",
  },
  {
    number: "02",
    name: "OASIX",
    category: "MARKETING INTELLIGENCE",
    summary:
      "An early-stage marketing operator meant to spot Instagram Reels trends for fashion brands in India and act on them. The site and waitlist are live; the product is being built.",
    engineering:
      "What exists today is the product site: scroll-driven demo sections and a waitlist backed by Supabase.",
    stack: ["React", "Vite", "GSAP", "Supabase"],
    status: "IN DEVELOPMENT · SITE LIVE",
    repository: "https://github.com/PiyushRajDev/Oasix",
    live: "https://oasix.in",
  },
  {
    number: "03",
    name: "SkillLighthouse",
    category: "ENGINEERING READINESS",
    summary:
      "Scores how ready a student is for engineering jobs, using evidence from their GitHub projects and coding profiles.",
    engineering:
      "Built around explainable readiness signals, with API and worker flows for analysing project and coding evidence.",
    stack: ["TypeScript", "React", "PostgreSQL", "Prisma", "Redis", "BullMQ"],
    status: "COLLEGE PILOT · COMPLETED",
    repository: "https://github.com/PiyushRajDev/slh",
  },
  {
    number: "04",
    name: "MetaSpace",
    category: "REAL-TIME COLLABORATION",
    summary:
      "A 2D virtual space where people build a room, walk around it together and talk over live audio and video.",
    engineering:
      "Combines a real-time media layer with spatial interaction, presence and persistent collaboration state.",
    stack: ["Next.js", "PixiJS", "LiveKit", "Express", "PostgreSQL", "WebSocket"],
    status: "PROTOTYPE",
    repository: "https://github.com/PiyushRajDev/metaspace",
  },
  {
    number: "05",
    name: "StyleSense",
    category: "PRODUCT DISCOVERY INFRASTRUCTURE",
    summary:
      "A product discovery backend built around searchable catalogs, faceted filtering and recommendation signals.",
    engineering:
      "Uses Elasticsearch for catalog search, Redis Streams for behavioural events and PostgreSQL for persistent product data.",
    stack: ["NestJS", "PostgreSQL", "Elasticsearch", "Redis Streams", "Docker"],
    status: "IN DEVELOPMENT",
    repository: "https://github.com/PiyushRajDev/trendy",
  },
] as const;
