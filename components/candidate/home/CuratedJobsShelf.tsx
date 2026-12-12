'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import {
  Sparkles,
  Building,
  MapPin,
  DollarSign,
  ChevronRight,
  Zap,
  CheckCircle,
  Loader2,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { applyToJob, type JobDescriptionResponse } from '@/lib/api';
import { computeSemanticSkillMatch } from '@/lib/skillMatching';
import { getSafeExternalUrl } from '@/lib/url';

interface CuratedJobsShelfProps {
  jobs: JobDescriptionResponse[];
  candidateSkills?: string[];
  appliedJobIds: Map<string, string>;
  onAppliedSuccess?: (jobId: string) => void;
  className?: string;
}

interface RankedJob {
  job: JobDescriptionResponse;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  isApplied: boolean;
}

export default function CuratedJobsShelf({
  jobs,
  candidateSkills = [],
  appliedJobIds,
  onAppliedSuccess,
  className = '',
}: CuratedJobsShelfProps) {
  const router = useRouter();
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);

  // Compute top 3 curated jobs based on semantic candidate skill overlap
  const curatedJobs: RankedJob[] = useMemo(() => {
    if (!jobs || jobs.length === 0) return [];

    const ranked: RankedJob[] = jobs.map((job) => {
      const match = computeSemanticSkillMatch(job.required_skills || [], candidateSkills);
      const score = (typeof job.match_score === 'number' && job.match_score > 0)
        ? Math.round(job.match_score)
        : match.matchPercentage;

      return {
        job,
        matchScore: score,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        isApplied: appliedJobIds.has(job.id),
      };
    });

    // Sort: unapplied first, then highest match score + India priority
    ranked.sort((a, b) => {
      if (a.isApplied !== b.isApplied) return a.isApplied ? 1 : -1;
      const rankA = a.matchScore + (a.job.is_india ? 18 : a.job.is_worldwide_remote ? 8 : 0);
      const rankB = b.matchScore + (b.job.is_india ? 18 : b.job.is_worldwide_remote ? 8 : 0);
      return rankB - rankA;
    });

    return ranked.slice(0, 3);
  }, [jobs, candidateSkills, appliedJobIds]);

  const handleApply = async (e: React.MouseEvent, job: JobDescriptionResponse) => {
    e.preventDefault();
    e.stopPropagation();
    if (applyingId) return;

    if (job.is_external) {
      const safeUrl = getSafeExternalUrl(job.external_apply_url);
      if (safeUrl) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
      }
      router.push(`/candidate/jobs/${job.id}`);
      return;
    }

    setApplyingId(job.id);
    setApplyError(null);
    try {
      await applyToJob(job.id);
      onAppliedSuccess?.(job.id);
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Failed to apply');
    } finally {
      setApplyingId(null);
    }
  };

  if (curatedJobs.length === 0) return null;

  return (
    <section className={`mb-8 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
              Today&apos;s Curated Matches
            </h2>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636] hidden sm:inline-block">
            Top 3 Picks
          </span>
        </div>

        <Link
          href="/candidate/jobs"
          className="text-xs text-[#71717A] hover:text-[#18181B] dark:hover:text-white inline-flex items-center gap-1 transition-colors"
        >
          <span>View all {jobs.length} jobs</span>
          <ChevronRight className="h-3 w-3" />
        </Link>
      </div>

      {/* 3 Elevated Cards */}
      {applyError && (
        <p className="mb-3 text-xs text-rose-600 dark:text-rose-400 font-mono">{applyError}</p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {curatedJobs.map(({ job, matchScore, matchedSkills, missingSkills, isApplied }) => {
          const isApplying = applyingId === job.id;

          return (
            <div
              key={job.id}
              className="group relative h-full rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all duration-150 flex flex-col justify-between"
            >
              <Link
                href={`/candidate/jobs/${job.id}`}
                aria-label={`${job.title}${job.company ? ` at ${job.company}` : ''}`}
                className="absolute inset-0 z-10 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
              />
              <div>
                  {/* Top: Match Pill & Company */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-medium border ${
                        matchScore >= 80
                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/40'
                          : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] border-[#E5E7EB] dark:border-[#363636]'
                      }`}
                    >
                      {matchScore >= 80 && <CheckCircle className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />}
                      {matchScore}% Match
                    </span>

                    {job.location && (
                      <span className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] truncate flex items-center gap-1">
                        <MapPin className="h-3 w-3 flex-shrink-0" />
                        {job.location}
                      </span>
                    )}
                  </div>

                  {/* Title & Company */}
                  <div className="mb-3">
                    {job.company && (
                      <p className="text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F] uppercase tracking-wider truncate mb-1">
                        {job.company}
                      </p>
                    )}
                    <h3 className="text-base font-semibold text-[#18181B] dark:text-white group-hover:underline leading-snug line-clamp-1">
                      {job.title}
                    </h3>
                  </div>

                  {/* Salary & Type */}
                  <div className="flex flex-wrap items-center gap-2 mb-4 text-xs text-[#71717A] dark:text-[#9F9F9F]">
                    {job.salary_range && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <DollarSign className="h-3 w-3" />
                        {job.salary_range}
                      </span>
                    )}
                    {job.job_type && (
                      <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                        {job.job_type.replace('-', ' ')}
                      </span>
                    )}
                  </div>

                  {/* Skill Gap Callout */}
                  <div className="space-y-1.5 mb-4 pt-3 border-t border-[#E5E7EB] dark:border-[#363636]">
                    {matchedSkills.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓</span>
                        <span className="truncate">Matches: {matchedSkills.slice(0, 3).join(', ')}</span>
                      </div>
                    )}
                    {missingSkills.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
                        <span className="text-[#A1A1AA] dark:text-[#71717A] font-bold">•</span>
                        <span className="truncate">Missing: {missingSkills.slice(0, 2).join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Action */}
                <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#363636] flex items-center justify-between">
                  <span className="text-xs font-medium text-[#71717A] group-hover:text-[#18181B] dark:group-hover:text-white transition-colors inline-flex items-center gap-1">
                    View details
                    <ArrowRight className="h-3 w-3" />
                  </span>

                  {isApplied ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                      <CheckCircle className="h-3 w-3" />
                      Applied
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => handleApply(e, job)}
                      disabled={isApplying}
                      className="relative z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-2xs"
                    >
                      {isApplying ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Applying…
                        </>
                      ) : job.is_external ? (
                        <>
                          <ExternalLink className="h-3 w-3" />
                          Apply Externally
                        </>
                      ) : (
                        <>
                          <Zap className="h-3 w-3" />
                          Quick Apply
                        </>
                      )}
                    </button>
                  )}
                </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
