/**
 * High-Precision Semantic Skill Matching & ATS Compatibility Engine
 * Powers candidate-job compatibility scoring, skill gap detection, and match percentages.
 */

import { JobDescriptionResponse } from './api';

export interface SemanticSkillMatchResult {
  matchPercentage: number;
  matchedCount: number;
  totalRequired: number;
  matchedSkills: string[];
  missingSkills: string[];
  isSkillMatched: (skill: string) => boolean;
}

// Tech Skill Taxonomy & Equivalencies (specific technical skills only — avoid broad generic buzzwords)
export const SKILL_TAXONOMY: Record<string, string[]> = {
  python: ['fastapi', 'django', 'flask', 'pandas', 'numpy', 'pytorch', 'python development'],
  java: ['spring', 'spring boot', 'jvm', 'maven', 'gradle'],
  typescript: ['javascript', 'js', 'ts', 'react', 'next.js', 'node.js', 'angular', 'vue'],
  javascript: ['typescript', 'js', 'node.js', 'react', 'next.js', 'vue', 'angular'],
  react: ['next.js', 'react.js', 'reactjs', 'react native', 'javascript', 'typescript', 'redux'],
  'next.js': ['react', 'ssr', 'typescript', 'javascript', 'vercel'],
  'node.js': ['express', 'nestjs', 'node', 'javascript', 'typescript'],
  fastapi: ['python', 'pydantic', 'sqlalchemy', 'rest api'],
  docker: ['kubernetes', 'k8s', 'containers', 'helm', 'terraform'],
  kubernetes: ['docker', 'k8s', 'helm', 'containers', 'devops'],
  aws: ['gcp', 'azure', 's3', 'lambda', 'ec2', 'terraform'],
  sql: ['postgresql', 'postgres', 'mysql', 'sqlite', 'rdbms'],
  postgresql: ['postgres', 'sql', 'mysql', 'rdbms'],
  mongodb: ['nosql', 'mongoose'],
  redis: ['caching', 'memcache', 'in-memory'],
  go: ['golang', 'gin', 'fiber'],
  golang: ['go', 'gin', 'fiber'],
  ai: ['machine learning', 'ml', 'deep learning', 'llm', 'generative ai', 'nlp', 'pytorch', 'tensorflow'],
  'machine learning': ['ai', 'ml', 'deep learning', 'python', 'pytorch', 'scikit-learn'],
  graphql: ['apollo'],
  git: ['github', 'gitlab', 'ci/cd'],
  linux: ['unix', 'bash', 'shell', 'devops'],
};

const SHORT_SYMBOL_ALIASES: Record<string, string[]> = {
  go: ['go', 'golang'],
  ai: ['ai', 'artificial intelligence', 'llm', 'machine learning', 'generative ai'],
  c: ['c'],
  r: ['r'],
};

function tokenizeSkill(value: string): string[] {
  return value
    .trim()
    .toLowerCase()
    .split(/[\s,/\-_()]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Expand a set of candidate skills with their semantic aliases and related core competencies.
 */
export function expandCandidateSkills(candidateSkills: string[] = []): Set<string> {
  const expanded = new Set<string>();
  candidateSkills.forEach((skill) => {
    const sLower = skill.trim().toLowerCase();
    if (!sLower) return;
    expanded.add(sLower);

    // Add direct taxonomy matches
    if (SKILL_TAXONOMY[sLower]) {
      SKILL_TAXONOMY[sLower].forEach((alias) => expanded.add(alias));
    }

    // Add whole-token taxonomy matches (never substring key.includes like "java" -> "javascript")
    const tokens = tokenizeSkill(sLower);
    tokens.forEach((token) => {
      if (token.length >= 2) {
        expanded.add(token);
      }
      if (SKILL_TAXONOMY[token]) {
        expanded.add(token);
        SKILL_TAXONOMY[token].forEach((alias) => expanded.add(alias));
      }
    });
  });
  return expanded;
}

/**
 * Check whether an individual skill requirement is satisfied by the candidate's skills.
 */
export function isSkillSatisfied(skill: string, candidateSkills: string[] = [], expandedSkills?: Set<string>): boolean {
  if (!candidateSkills || candidateSkills.length === 0 || !skill) return false;
  const sLower = skill.trim().toLowerCase();
  if (!sLower) return false;
  const expanded = expandedSkills || expandCandidateSkills(candidateSkills);

  if (expanded.has(sLower)) return true;

  // Token and exact comparison (never raw .includes() so "go" !-> "mongodb" and "java" !-> "javascript")
  const reqTokens = tokenizeSkill(sLower);
  for (const c of candidateSkills) {
    const cLower = c.trim().toLowerCase();
    if (!cLower) continue;
    if (cLower === sLower) return true;

    const candTokens = tokenizeSkill(cLower);
    if (candTokens.some((ct) => ct.length >= 2 && reqTokens.includes(ct))) {
      return true;
    }

    // Strip common version/framework suffixes like ".js" on longer names (>= 3 chars)
    const cRoot = cLower.replace(/\.js$/, '');
    const sRoot = sLower.replace(/\.js$/, '');
    if (cRoot.length >= 3 && sRoot.length >= 3 && cRoot === sRoot) {
      return true;
    }
  }

  // Handle single/2-char symbol requirements explicitly when tokenized
  if (SHORT_SYMBOL_ALIASES[sLower]) {
    const accepted = SHORT_SYMBOL_ALIASES[sLower];
    if (candidateSkills.some((c) => tokenizeSkill(c).some((t) => accepted.includes(t)))) {
      return true;
    }
  }

  // Match meaningful requirement tokens (>= 3 chars) against expanded skill set
  return reqTokens.some((t) => t.length >= 3 && expanded.has(t));
}

/**
 * Compute semantic skill matching, gap detection, and monotonic ATS compatibility score.
 */
export function computeSemanticSkillMatch(
  requiredSkills: string[] = [],
  candidateSkills: string[] = []
): SemanticSkillMatchResult {
  const required = (requiredSkills || []).filter((s) => typeof s === 'string' && s.trim().length > 0);
  const validCandidateSkills = (candidateSkills || []).filter((s) => typeof s === 'string' && s.trim().length > 0);
  if (required.length === 0 || validCandidateSkills.length === 0) {
    return {
      matchPercentage: 0,
      matchedCount: 0,
      totalRequired: required.length,
      matchedSkills: [],
      missingSkills: required,
      isSkillMatched: () => false,
    };
  }

  const expanded = expandCandidateSkills(validCandidateSkills);
  const matched: string[] = [];
  const missing: string[] = [];

  required.forEach((skill) => {
    if (isSkillSatisfied(skill, validCandidateSkills, expanded)) {
      matched.push(skill);
    } else {
      missing.push(skill);
    }
  });

  if (matched.length === 0) {
    return {
      matchPercentage: 0,
      matchedCount: 0,
      totalRequired: required.length,
      matchedSkills: matched,
      missingSkills: missing,
      isSkillMatched: (skill: string) => isSkillSatisfied(skill, validCandidateSkills, expanded),
    };
  }

  const baseRatio = matched.length / required.length;

  // Direct exact/token competency bonus (smoothly diminishing curve so higher match ratios are strictly monotonic)
  const hasCoreMatch = matched.some((req) => {
    const reqLower = req.trim().toLowerCase();
    const reqTokens = tokenizeSkill(reqLower);
    return validCandidateSkills.some((c) => {
      const cLower = c.trim().toLowerCase();
      return reqLower === cLower || tokenizeSkill(cLower).some((t) => t.length >= 2 && reqTokens.includes(t));
    });
  });

  const bonusCeiling = hasCoreMatch ? 16 : 6;
  const score = Math.round(bonusCeiling + (100 - bonusCeiling) * baseRatio);

  return {
    matchPercentage: Math.min(100, Math.max(0, score)),
    matchedCount: matched.length,
    totalRequired: required.length,
    matchedSkills: matched,
    missingSkills: missing,
    isSkillMatched: (skill: string) => isSkillSatisfied(skill, validCandidateSkills, expanded),
  };
}

/**
 * Fast ratio helper for list filtering and sorting.
 */
export function getSemanticSkillMatchRatio(
  job: JobDescriptionResponse,
  candidateSkills: string[] = []
): number {
  if (!job.required_skills || job.required_skills.length === 0 || !candidateSkills || candidateSkills.length === 0) {
    return 0;
  }
  const result = computeSemanticSkillMatch(job.required_skills, candidateSkills);
  return result.matchPercentage / 100;
}
