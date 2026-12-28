/** The measurements SkillLighthouse takes from a repository that this demo can change. */
export type Metrics = {
  complexity: number;
  longFunctions: number;
  longFiles: number;
  duplicationPercent: number;
  folders: number;
  circularDependencies: number;
  averageFanOut: number;
  assertionDensity: number;
  ciRunsTests: boolean;
  ciQuality: number;
  averageCommitSize: number;
  commitSpan: number;
  featureBranches: number;
  deployConfigs: number;
  gamingPenalty: number;
};

export type Dimension = { name: string; score: number; max: number };

/**
 * From slh/packages/project-analyzer/src/scoring/scoring-v4.ts, with the
 * confidence factors left at 1 and no style or commit message data.
 */
export function scoreRepository(m: Metrics): { total: number; dimensions: Dimension[] } {
  const density = m.complexity <= 0.8 ? 10 : m.complexity <= 1.2 ? 8 : m.complexity <= 1.5 ? 5 : 0;
  const health = Math.max(0, 5 - Math.log2(m.longFunctions + m.longFiles * 2 + 1));
  const dryness = m.duplicationPercent < 5 ? 5 : Math.max(0, 5 - m.duplicationPercent / 4);
  const lint = Math.max(
    0,
    5 - Math.min(5, m.longFunctions * 0.5) - Math.min(5, m.circularDependencies),
  );
  const quality = Math.min(25, density + health + dryness + lint);

  const structure = Math.min(8, Math.log2(m.folders + 1) * 2);
  const cycles =
    m.circularDependencies === 0 ? 5 : Math.max(0, 5 - Math.log2(m.circularDependencies + 1));
  const fanOut = m.averageFanOut <= 6 ? 3 : Math.max(0, 3 - (m.averageFanOut - 6) / 2);
  const noOrphans = 2;
  const architecture = Math.min(20, structure + cycles + fanOut + noOrphans);

  const rigor =
    m.assertionDensity > 1.5
      ? 15
      : m.assertionDensity > 0.8
        ? 10
        : m.assertionDensity > 0.3
          ? 5
          : 0;
  const testing = Math.min(25, rigor + (m.ciRunsTests ? 5 : m.ciQuality > 0 ? 2 : 0) + 5);

  const atomic =
    m.averageCommitSize > 20 && m.averageCommitSize < 250 ? 6 : m.averageCommitSize > 0 ? 3 : 0;
  const spread = m.commitSpan > 0.8 ? 6 : m.commitSpan * 6;
  const git = Math.min(20, atomic + spread + (m.featureBranches >= 2 ? 2 : 0));

  const ci = m.ciQuality >= 4 ? 6 : m.ciQuality >= 2 ? 4 : m.ciQuality > 0 ? 2 : 0;
  const devops = Math.min(10, ci + (m.deployConfigs >= 1 ? 4 : 0));
  const consistency = Math.max(0, 10 - m.gamingPenalty);

  const absolute = ((quality + architecture + testing + git + devops + consistency) / 110) * 100;
  const anchored = absolute < 30 ? Math.min(absolute, 20) : Math.min(absolute, 0.7 * 95 + 0.3 * 97);

  return {
    total: Math.min(100, Math.max(0, Math.round(0.8 * absolute + 0.2 * anchored))),
    dimensions: [
      { name: "Code quality", score: quality, max: 25 },
      { name: "Architecture", score: architecture, max: 20 },
      { name: "Testing", score: testing, max: 25 },
      { name: "Git habits", score: git, max: 20 },
      { name: "Deployment", score: devops, max: 10 },
      { name: "Consistency", score: consistency, max: 10 },
    ],
  };
}

export const TRAITS = [
  { id: "tests", label: "Thorough tests" },
  { id: "ci", label: "CI runs the tests" },
  { id: "functions", label: "Short functions" },
  { id: "cycles", label: "No circular imports" },
  { id: "commits", label: "Small, steady commits" },
  { id: "docker", label: "Ships with a Dockerfile" },
  { id: "fork", label: "Barely changed fork" },
] as const;
export type Trait = (typeof TRAITS)[number]["id"];

/** A made-up repository with the chosen traits. */
export function repositoryWith(traits: ReadonlySet<Trait>): Metrics {
  const has = (trait: Trait) => traits.has(trait);
  return {
    complexity: has("functions") ? 0.7 : 1.4,
    longFunctions: has("functions") ? 0 : 9,
    longFiles: has("functions") ? 0 : 3,
    duplicationPercent: 4,
    folders: 11,
    circularDependencies: has("cycles") ? 0 : 6,
    averageFanOut: 4,
    assertionDensity: has("tests") ? 1.6 : 0,
    ciRunsTests: has("ci"),
    ciQuality: has("ci") ? 4 : 0,
    averageCommitSize: has("commits") ? 120 : 2400,
    commitSpan: has("commits") ? 1 : 0.05,
    featureBranches: has("commits") ? 3 : 0,
    deployConfigs: has("docker") ? 1 : 0,
    gamingPenalty: has("fork") ? 10 : 0,
  };
}
