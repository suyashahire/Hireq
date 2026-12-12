'use client';

import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  Clock,
  DollarSign,
  IndianRupee,
  Briefcase,
  ChevronRight,
  Building2,
  CheckCircle,
  Loader2,
  Zap,
  GraduationCap,
  Users,
  BookmarkPlus,
  Bookmark,
  ExternalLink,
} from 'lucide-react';
import { applyToJob } from '@/lib/api';
import { computeSemanticSkillMatch } from '@/lib/skillMatching';
import { getSafeExternalUrl } from '@/lib/url';

export interface JobItem {
  id: string;
  title: string;
  description: string;
  company?: string;
  company_logo?: string;
  location?: string;
  salary_range?: string;
  job_type: string;
  required_skills: string[];
  experience_required?: string;
  education_required?: string;
  created_at: string;
  remote?: boolean;
  candidates_screened?: number;
  is_external?: boolean;
  source_platform?: string;
  external_apply_url?: string;
  is_india?: boolean;
  is_worldwide_remote?: boolean;
  is_freelance?: boolean;
  city?: string;
  country?: string;
  match_score?: number;
}

interface JobCardProps {
  job: JobItem;
  hasApplied: boolean;
  applicationStatus?: string;
  onAppliedSuccess: (jobId: string) => void;
  index?: number;
  isSaved?: boolean;
  onToggleSave?: (jobId: string) => void;
  candidateSkills?: string[];
}

const STATUS_CONFIG: Record<string, { label: string; badge: string }> = {
  applied: {
    label: 'Applied',
    badge: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700',
  },
  new: {
    label: 'New',
    badge: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700',
  },
  screening: {
    label: 'Screening',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40',
  },
  interview: {
    label: 'Interview',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40',
  },
  offer: {
    label: 'Offer',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/50 font-semibold',
  },
  hired: {
    label: 'Hired',
    badge: 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] font-semibold',
  },
  rejected: {
    label: 'Rejected',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40',
  },
};

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getCompanyInitials(name: string): string {
  return name
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function JobCard({
  job,
  hasApplied,
  applicationStatus,
  onAppliedSuccess,
  index = 0,
  isSaved: isSavedProp,
  onToggleSave,
  candidateSkills = [],
}: JobCardProps) {
  const router = useRouter();
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localSaved, setLocalSaved] = useState(false);

  const isSaved = isSavedProp !== undefined ? isSavedProp : localSaved;
  const isNew = (Date.now() - new Date(job.created_at).getTime()) < 3 * 24 * 60 * 60 * 1000;
  const safeExternalUrl = getSafeExternalUrl(job.external_apply_url);

  // Semantic Skill Match Gap Calculation (sync with server composite match_score when available)
  const { matchedCount, totalRequired, missingSkills, isSkillMatched, matchPercentage: localMatchPct } = useMemo(() => {
    return computeSemanticSkillMatch(job.required_skills, candidateSkills);
  }, [job.required_skills, candidateSkills]);
  const matchPercentage = (typeof job.match_score === 'number' && job.match_score > 0)
    ? Math.round(job.match_score)
    : localMatchPct;

  const velocitySignal = useMemo(() => {
    if (isNew) return 'Actively reviewing applicants';
    if ((job.candidates_screened || 0) > 20) return 'High applicant interest';
    return 'Active hiring team';
  }, [isNew, job.candidates_screened]);

  const handleQuickApply = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (hasApplied || isApplying) return;

    // External postings use the two-step flow on the detail page (open source link, then Mark as Applied)
    if (job.is_external) {
      if (safeExternalUrl) {
        window.open(safeExternalUrl, '_blank', 'noopener,noreferrer');
      }
      router.push(`/candidate/jobs/${job.id}`);
      return;
    }

    setIsApplying(true);
    setError(null);
    try {
      await applyToJob(job.id);
      onAppliedSuccess(job.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to apply');
    } finally {
      setIsApplying(false);
    }
  };

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleSave) {
      onToggleSave(job.id);
    } else {
      setLocalSaved(!localSaved);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.2, ease: 'easeOut' }}
    >
      <div
        className={`relative group rounded-2xl border ${
          !job.is_external
            ? 'border-[#18181B]/25 dark:border-[#EDEDED]/25 shadow-xs hover:border-[#18181B]/50 dark:hover:border-[#EDEDED]/50'
            : 'border-[#E5E7EB] dark:border-[#363636] shadow-xs hover:border-zinc-400 dark:hover:border-zinc-600'
        }
          bg-white dark:bg-[#262626]
          transition-all duration-150 overflow-hidden`}
      >
        <Link
          href={`/candidate/jobs/${job.id}`}
          aria-label={`${job.title}${job.company ? ` at ${job.company}` : ''}`}
          className="absolute inset-0 z-10 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
        />
        <div className="p-5 sm:p-6">
            {/* ── Top Row: Company + Badges + Actions ── */}
            <div className="flex items-start justify-between gap-4 mb-3.5">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                {/* Company Avatar Squircle */}
                <div className="flex-shrink-0 w-10 h-10 rounded-xl
                  bg-[#F4F4F5] dark:bg-[#18181B]
                  border border-[#E5E7EB] dark:border-[#363636]
                  flex items-center justify-center text-[#18181B] dark:text-white"
                >
                  {job.company ? (
                    <span className="text-xs font-bold font-mono leading-none">
                      {getCompanyInitials(job.company)}
                    </span>
                  ) : (
                    <Building2 className="h-4 w-4" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  {job.company && (
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] truncate">
                        {job.company}
                      </p>
                      {job.is_external ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono bg-[#EDEAE5] dark:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] border border-[#EBE8E1] dark:border-[#363636]">
                          via {job.source_platform ? job.source_platform.charAt(0).toUpperCase() + job.source_platform.slice(1) : 'External'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-mono bg-[#18181B] dark:bg-[#EDEDED] text-white dark:text-[#1E1E1E] font-medium shadow-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          ✦ HireQ Direct
                        </span>
                      )}
                      {job.is_india && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40">
                          🇮🇳 {job.city || 'India'}
                        </span>
                      )}
                      {job.is_worldwide_remote && !job.is_india && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                          🌍 Worldwide Remote
                        </span>
                      )}
                      {job.is_freelance && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40">
                          ⚡ Freelance / Gig
                        </span>
                      )}
                      <span className="text-[#A1A1AA] dark:text-[#71717A] text-[10px]">•</span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                        <Zap className="h-2.5 w-2.5" />
                        {velocitySignal}
                      </span>
                    </div>
                  )}
                  <h3 className="text-sm sm:text-base font-semibold text-[#18181B] dark:text-white group-hover:underline truncate leading-snug">
                    {job.title}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Precision Match Percentage Pill */}
                {candidateSkills.length > 0 && totalRequired > 0 && (
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
                      matchPercentage >= 80
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/50'
                        : matchPercentage >= 50
                        ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300 dark:border-amber-700/50'
                        : 'bg-[#F4F4F5] text-zinc-700 dark:bg-[#18181B] dark:text-zinc-300 border-[#E5E7EB] dark:border-[#363636]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        matchPercentage >= 80
                          ? 'bg-emerald-500'
                          : matchPercentage >= 50
                          ? 'bg-amber-500'
                          : 'bg-zinc-400'
                      }`}
                    />
                    <span>{matchPercentage}% Match</span>
                  </div>
                )}

                {isNew && (
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full
                    bg-[#F4F4F5] dark:bg-[#18181B]
                    text-[10px] font-mono uppercase tracking-wider text-[#18181B] dark:text-white
                    border border-[#E5E7EB] dark:border-[#363636]"
                  >
                    New
                  </span>
                )}

                {/* Save button */}
                <button
                  type="button"
                  onClick={handleSave}
                  className="relative z-20 p-1.5 rounded-lg hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]
                    transition-colors text-[#71717A] dark:text-[#9F9F9F]
                    hover:text-[#18181B] dark:hover:text-white"
                  title={isSaved ? 'Unsave job' : 'Save job'}
                  aria-label={isSaved ? 'Unsave job' : 'Save job'}
                >
                  {isSaved ? (
                    <Bookmark className="h-4 w-4 fill-[#18181B] dark:fill-white text-[#18181B] dark:text-white" />
                  ) : (
                    <BookmarkPlus className="h-4 w-4" />
                  )}
                </button>

                <ChevronRight className="h-4 w-4 text-[#A1A1AA] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
              </div>
            </div>

            {/* ── Meta Info Row ── */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-3 text-xs text-[#71717A] dark:text-[#9F9F9F]">
              {/* Job Type */}
              <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[#18181B] dark:text-white">
                <span className="w-1.5 h-1.5 rounded-full bg-[#18181B] dark:bg-white" />
                {(job.job_type || 'Full-time').replace('-', ' ')}
              </span>

              {/* Location */}
              {job.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {job.location}
                </span>
              )}

              {/* Salary */}
              {job.salary_range && (
                <span className="inline-flex items-center gap-1">
                  {job.salary_range.trim().startsWith('₹') ? (
                    <IndianRupee className="h-3 w-3" />
                  ) : (
                    <DollarSign className="h-3 w-3" />
                  )}
                  {job.salary_range}
                </span>
              )}

              {/* Experience */}
              {job.experience_required && (
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="h-3 w-3" />
                  {job.experience_required}
                </span>
              )}

              {/* Education */}
              {job.education_required && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="h-3 w-3" />
                  {job.education_required}
                </span>
              )}

              {/* Remote tag */}
              {job.remote && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono
                  bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-white
                  border border-[#E5E7EB] dark:border-[#363636] uppercase tracking-wider"
                >
                  Remote
                </span>
              )}
            </div>

            {/* ── Description ── */}
            <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#9F9F9F] line-clamp-2 leading-relaxed mb-3.5">
              {(job.description || '')
                .replace(/<[^>]+>/g, ' ')
                .replace(/#{1,6}\s*/g, '')
                .replace(/\*\*([^*]+)\*\*/g, '$1')
                .replace(/\s+/g, ' ')
                .trim()}
            </p>

            {/* ── Skill Match Breakdown & Chips ── */}
            <div className="mb-4">
              {candidateSkills.length > 0 && totalRequired > 0 && (
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                      <strong className="text-[#18181B] dark:text-white font-medium">{matchedCount} of {totalRequired}</strong> skills matched
                    </span>
                    {missingSkills.length > 0 && (
                      <span className="text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                        • {missingSkills.length} skill gap{missingSkills.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  {matchPercentage >= 80 && (
                    <span className="text-[10px] font-mono font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/40">
                      High Relevance
                    </span>
                  )}
                </div>
              )}

              {/* Skill Chips: Matched in emerald, gaps in neutral dashed */}
              {job.required_skills?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {job.required_skills.slice(0, 7).map((skill, i) => {
                    const matched = isSkillMatched(skill);
                    return (
                      <span
                        key={`${skill}-${i}`}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono rounded-lg border transition-colors ${
                          matched
                            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-800/50 font-medium'
                            : 'bg-[#F8F9FD] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] border border-dashed border-[#E5E7EB] dark:border-[#363636]'
                        }`}
                      >
                        {matched ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓</span>
                        ) : (
                          <span className="text-[#A1A1AA]">+</span>
                        )}
                        {skill}
                      </span>
                    );
                  })}
                  {job.required_skills.length > 7 && (
                    <span className="px-2.5 py-1 text-xs font-mono rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636]">
                      +{job.required_skills.length - 7} more
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* ── Footer ── */}
            <div className="flex items-center justify-between pt-3.5 border-t border-[#E5E7EB] dark:border-[#363636]">
              {/* Left: Meta info */}
              <div className="flex items-center gap-3.5 text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDate(job.created_at)}
                </span>
                {(job.candidates_screened !== undefined && job.candidates_screened > 0) && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {job.candidates_screened} applied
                  </span>
                )}
              </div>

              {/* Right: Action */}
              {hasApplied ? (
                (() => {
                  const statusKey = (applicationStatus || 'applied').toLowerCase();
                  const config = STATUS_CONFIG[statusKey] || STATUS_CONFIG.applied;
                  return (
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider ${config.badge}`}>
                      <CheckCircle className="h-3.5 w-3.5" />
                      Applied • {config.label}
                    </span>
                  );
                })()
              ) : (
                <button
                  type="button"
                  onClick={handleQuickApply}
                  disabled={isApplying}
                  className="relative z-20 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium
                    bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-[#EDEDED] dark:text-[#1E1E1E] dark:hover:bg-white
                    disabled:opacity-50 disabled:pointer-events-none
                    shadow-xs transition-colors"
                >
                  {isApplying ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {job.is_external ? 'Opening…' : 'Applying…'}
                    </>
                  ) : job.is_external ? (
                    <>
                      <ExternalLink className="h-3 w-3" />
                      Apply via {job.source_platform ? job.source_platform.charAt(0).toUpperCase() + job.source_platform.slice(1) : 'Source'} →
                    </>
                  ) : (
                    <>
                      <Zap className="h-3 w-3 text-amber-400" />
                      1-Click Direct Apply
                    </>
                  )}
                </button>
              )}
            </div>

            {error && (
              <p className="mt-2 text-xs text-rose-600 dark:text-rose-400 font-mono">{error}</p>
            )}
        </div>
      </div>
    </motion.div>
  );
}
