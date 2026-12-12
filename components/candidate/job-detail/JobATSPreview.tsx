'use client';

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import {
  Target,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { getJobSpecificATS, getCandidateResume, JobSpecificATS, SkillMatchEntry } from '@/lib/api';
import { computeSemanticSkillMatch } from '@/lib/skillMatching';
import { useStore } from '@/store/useStore';

const CARD_CLASS =
  'rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5';

function getScoreColor(score: number) {
  if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 60) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

function getScoreLabel(score: number) {
  if (score >= 80) return 'High Relevance';
  if (score >= 60) return 'Moderate Fit';
  return 'Low Parity';
}

interface JobATSPreviewProps {
  jobId: string;
  requiredSkills?: string[];
  jobTitle?: string;
}

export default function JobATSPreview({ jobId, requiredSkills, jobTitle }: JobATSPreviewProps) {
  const { isAuthenticated } = useStore();
  const [loading, setLoading] = useState(true);
  const [atsData, setAtsData] = useState<JobSpecificATS | null>(null);
  const [noResume, setNoResume] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchData() {
      if (!isAuthenticated) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(false);
      setNoResume(false);
      try {
        const resumeResult = await getCandidateResume().catch(() => null);
        if (!active) return;
        const resolved = resumeResult && 'resume' in resumeResult ? resumeResult.resume : resumeResult;
        const rId = resolved?.id || resolved?._id;
        const candidateSkills = (resolved?.parsed_data?.skills || []) as string[];

        if (!rId && candidateSkills.length === 0) {
          setNoResume(true);
          setLoading(false);
          return;
        }

        try {
          if (rId) {
            const data = await getJobSpecificATS(rId, jobId);
            if (!active) return;
            if (data && data.ats_score !== undefined) {
              setAtsData(data);
              return;
            }
          }
        } catch {
          // Gracefully fallback to client-side semantic matching
        }

        if (!active) return;

        if (requiredSkills && requiredSkills.length > 0) {
          const match = computeSemanticSkillMatch(requiredSkills, candidateSkills);
          const fallbackData: JobSpecificATS = {
            job_id: jobId,
            job_title: jobTitle || 'Position',
            ats_score: match.matchPercentage,
            required_skills: {
              matched: match.matchedSkills.map((s) => ({ skill: s, match_type: 'semantic', confidence: 0.9 })),
              missing: match.missingSkills.map((s) => ({ skill: s, match_type: 'missing', confidence: 0.0 })),
              match_rate: match.totalRequired > 0 ? Math.round((match.matchedCount / match.totalRequired) * 100) : 0,
            },
            preferred_skills: {
              matched: [],
              missing: [],
              match_rate: 0,
            },
            experience: {
              match: false,
              note: 'Estimated from skills (upload resume for full ATS experience check)',
            },
            suggestions: match.missingSkills.slice(0, 3).map((s) => `Emphasize experience with ${s} in your application.`),
          };
          setAtsData(fallbackData);
        } else {
          setError(true);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchData();

    return () => {
      active = false;
    };
  }, [jobId, requiredSkills, jobTitle, isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={CARD_CLASS}
      >
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white flex items-center gap-2 mb-2 font-semibold">
          <span className="w-6 h-6 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
            <Shield className="h-3 w-3" />
          </span>
          ATS Resume Check
        </h3>
        <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-3">
          Sign in to check your ATS compatibility score and missing skills for this role.
        </p>
        <Link
          href={`/candidate/login?redirect=${encodeURIComponent(`/candidate/jobs/${jobId}`)}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#18181B] dark:text-white hover:underline transition-colors"
        >
          Sign in to check ATS score
          <ArrowRight className="h-3 w-3" />
        </Link>
      </motion.div>
    );
  }

  if (noResume) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={CARD_CLASS}
      >
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white flex items-center gap-2 mb-2 font-semibold">
          <span className="w-6 h-6 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
            <Shield className="h-3 w-3" />
          </span>
          ATS Resume Check
        </h3>
        <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-3">
          Upload your resume to check your ATS compatibility for this job.
        </p>
        <Link
          href="/candidate/resume"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#18181B] dark:text-white hover:underline transition-colors"
        >
          Upload Resume
          <ArrowRight className="h-3 w-3" />
        </Link>
      </motion.div>
    );
  }

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={CARD_CLASS}
      >
        <div className="flex items-center justify-center py-6 text-[#71717A]">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      </motion.div>
    );
  }

  if (error || !atsData) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={CARD_CLASS}
      >
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white flex items-center gap-2 mb-2 font-semibold">
          <span className="w-6 h-6 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
            <Shield className="h-3 w-3" />
          </span>
          ATS Resume Check
        </h3>
        <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
          ATS check unavailable for this job.
        </p>
      </motion.div>
    );
  }

  const topMatched = atsData.required_skills.matched.slice(0, 4);
  const topMissing = atsData.required_skills.missing.slice(0, 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className={CARD_CLASS}
    >
      <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white flex items-center gap-2 mb-4 font-semibold">
        <span className="w-6 h-6 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
          <Shield className="h-3 w-3" />
        </span>
        ATS Resume Check
      </h3>

      {/* Score ring + label */}
      <div className="flex items-center gap-3.5 mb-4">
        <div className="relative w-14 h-14 flex-shrink-0">
          <svg className="w-14 h-14 transform -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              className="text-[#E5E7EB] dark:text-[#27272A]"
            />
            <motion.circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 26}
              initial={{ strokeDashoffset: 2 * Math.PI * 26 }}
              animate={{
                strokeDashoffset: (1 - atsData.ats_score / 100) * 2 * Math.PI * 26,
              }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className={getScoreColor(atsData.ats_score)}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-base font-bold font-mono ${getScoreColor(atsData.ats_score)}`}>
              {atsData.ats_score}
            </span>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-semibold ${getScoreColor(atsData.ats_score)}`}>
            {getScoreLabel(atsData.ats_score)}
          </p>
          <p className="text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
            {Math.round(atsData.required_skills.match_rate)}% skill match rate
          </p>
        </div>
      </div>

      {/* Skill pills */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {topMatched.map((entry) => {
          const skill = typeof entry === 'string' ? entry : (entry as SkillMatchEntry).skill;
          return (
            <span
              key={skill}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40"
            >
              <CheckCircle2 className="h-3 w-3" />
              {skill}
            </span>
          );
        })}
        {topMissing.map((entry) => {
          const skill = typeof entry === 'string' ? entry : (entry as SkillMatchEntry).skill;
          return (
            <span
              key={skill}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700"
            >
              <XCircle className="h-3 w-3" />
              {skill}
            </span>
          );
        })}
      </div>

      {/* Experience note */}
      {atsData.experience.note && (
        <div
          className={`flex items-start gap-2 p-2.5 rounded-xl text-xs mb-3 border ${
            atsData.experience.match
              ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40'
              : 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40'
          }`}
        >
          {atsData.experience.match ? (
            <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
          )}
          <span className="text-[11px] leading-snug">{atsData.experience.note}</span>
        </div>
      )}

      {/* Top suggestion */}
      {atsData.suggestions.length > 0 && (
        <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mb-3 flex items-start gap-1.5 leading-snug">
          <Target className="h-3.5 w-3.5 text-[#18181B] dark:text-white flex-shrink-0 mt-0.5" />
          {atsData.suggestions[0]}
        </p>
      )}

      {/* Link to full analysis on insights page */}
      <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#363636] flex items-center justify-between">
        <Link
          href={`/candidate/resume/insights?jobId=${jobId}&tab=job-match`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#18181B] dark:text-white hover:underline transition-colors"
        >
          Detailed ATS Score Breakdown
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </motion.div>
  );
}
