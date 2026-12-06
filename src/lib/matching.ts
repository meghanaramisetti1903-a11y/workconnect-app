export interface MatchBreakdown {
  total: number;
  skillPoints: number;
  locationPoints: number;
  availabilityPoints: number;
  matchedSkills: string[];
  requiredSkills: string[];
}

export function parseSkillList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Explainable rule-based matching:
 * 60% required skill overlap, 30% exact locality match, 10% worker availability.
 */
export function calculateMatchScore(
  worker: { skills: string; location: string; available: boolean },
  job: { skills: string; location: string }
): MatchBreakdown {
  const workerSkills = new Set(parseSkillList(worker.skills).map((s) => s.toLowerCase()));
  const requiredRaw = parseSkillList(job.skills);
  const requiredLower = requiredRaw.map((s) => s.toLowerCase());

  const matchedSkills = requiredRaw.filter((s) => workerSkills.has(s.toLowerCase()));
  const overlapCount = new Set(requiredLower.filter((s) => workerSkills.has(s))).size;
  const skillPoints = Math.round((60 * overlapCount) / Math.max(1, new Set(requiredLower).size));

  const locationPoints =
    worker.location.trim().toLowerCase() !== "" &&
    worker.location.trim().toLowerCase() === job.location.trim().toLowerCase()
      ? 30
      : 0;

  const availabilityPoints = worker.available ? 10 : 0;

  return {
    total: skillPoints + locationPoints + availabilityPoints,
    skillPoints,
    locationPoints,
    availabilityPoints,
    matchedSkills,
    requiredSkills: requiredRaw,
  };
}
