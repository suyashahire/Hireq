'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Target,
  ChevronDown,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Briefcase,
  Search
} from 'lucide-react';
import { getJobSpecificATS, getJobDetail, JobSpecificATS, SkillMatchEntry, getOpenJobsFeed } from '@/lib/api';

interface JobOption {
  id: string;
  title: string;
  company?: string;
}

interface JobATSCheckerProps {
  resumeId?: string;
  initialJobId?: string;
}

function getScoreColor(score: number) {
  if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 60) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

export default function JobATSChecker({ resumeId, initialJobId }: JobATSCheckerProps) {
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(initialJobId || null);
  const [selectedJobMeta, setSelectedJobMeta] = useState<JobOption | null>(null);
  const [atsData, setAtsData] = useState<JobSpecificATS | null>(null);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [loadingATS, setLoadingATS] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [debouncedSearch, setDebouncedSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const latestReqRef = useRef(0);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Reset transient ATS check results when switching resume versions
  useEffect(() => {
    setAtsData(null);
    setError(null);
  }, [resumeId]);

  // Search jobs server-side across full open role catalog
  useEffect(() => {
    let active = true;
    setLoadingJobs(true);
    getOpenJobsFeed({ search: debouncedSearch || undefined, limit: 25 })
      .then((result) => {
        if (!active) return;
        const jobList = (result?.jobs || []).map((j: import('@/lib/api').JobDescriptionResponse) => ({
          id: j.id,
          title: j.title,
          company: j.company,
        }));
        setJobs(jobList);
      })
      .catch(() => {
        if (active) setJobs([]);
      })
      .finally(() => {
        if (active) setLoadingJobs(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch]);

  // Resolve metadata when initialJobId is passed directly via URL query
  useEffect(() => {
    if (!initialJobId) return;
    let active = true;
    const found = jobs.find((j) => j.id === initialJobId);
    if (found) {
      setSelectedJobMeta(found);
      return;
    }
    getJobDetail(initialJobId)
      .then((detail) => {
        if (active && detail) {
          setSelectedJobMeta({ id: detail.id, title: detail.title, company: detail.company });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialJobId, jobs]);

  // Load ATS data when job is selected
  const loadATSData = useCallback(async (jobId: string) => {
    if (!resumeId) return;

    const reqId = ++latestReqRef.current;
    setLoadingATS(true);
    setError(null);

    try {
      const data = await getJobSpecificATS(resumeId, jobId);
      if (reqId === latestReqRef.current) {
        setAtsData(data);
      }
    } catch (err: unknown) {
      if (reqId === latestReqRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to check ATS compatibility');
        setAtsData(null);
      }
    } finally {
      if (reqId === latestReqRef.current) {
        setLoadingATS(false);
      }
    }
  }, [resumeId]);

  // Auto-load if initialJobId is provided or resume version changes while a job is selected
  useEffect(() => {
    if (selectedJobId && resumeId) {
      loadATSData(selectedJobId);
    }
  }, [selectedJobId, resumeId, loadATSData]);

  const handleSelectJob = (job: JobOption) => {
    setSelectedJobId(job.id);
    setSelectedJobMeta(job);
    setDropdownOpen(false);
    setSearchQuery('');
  };

  const filteredJobs = jobs.filter((job) =>
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (job.company && job.company.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || selectedJobMeta;

  if (!resumeId) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5"
      >
        <div className="flex items-center gap-2 mb-2">
          <Target className="h-4 w-4 text-[#71717A] dark:text-[#9F9F9F]" />
          <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
            Job-Specific Check
          </h3>
        </div>
        <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
          Upload a resume to test alignment against open roles.
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5"
    >
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-[#18181B] dark:text-[#EDEDED]">
              Role Compatibility Alignment
            </h3>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">Compare your active resume directly against live job requisitions</p>
          </div>
        </div>
      </div>

      {/* Job Selector */}
      <div ref={containerRef} className="relative mb-4">
        <button
          type="button"
          onClick={() => setDropdownOpen(!dropdownOpen)}
          disabled={loadingJobs && !dropdownOpen && jobs.length === 0}
          aria-expanded={dropdownOpen}
          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-left hover:border-[#18181B]/40 dark:hover:border-[#FAFAFA]/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Briefcase className="h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F] flex-shrink-0" />
            {loadingJobs ? (
              <span className="text-xs text-[#71717A]">Loading jobs…</span>
            ) : selectedJob ? (
              <span className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED] truncate">
                {selectedJob.title}
                {selectedJob.company && (
                  <span className="text-[#71717A] dark:text-[#9F9F9F] font-normal"> · {selectedJob.company}</span>
                )}
              </span>
            ) : jobs.length === 0 ? (
              <span className="text-xs text-[#71717A]">No jobs available</span>
            ) : (
              <span className="text-xs text-[#71717A]">Select a job to compare…</span>
            )}
          </div>
          <ChevronDown className={`h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F] transition-transform flex-shrink-0 ${dropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
          {dropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-[#262626] rounded-xl shadow-xl border border-[#E5E7EB] dark:border-[#363636] z-50 max-h-64 overflow-hidden"
            >
              <div className="p-2 border-b border-[#E5E7EB] dark:border-[#363636]">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-[#71717A]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search jobs..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] focus:outline-none"
                  />
                </div>
              </div>
              <div className="overflow-y-auto max-h-48">
                {filteredJobs.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-[#71717A]">No matches found</div>
                ) : (
                  filteredJobs.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => handleSelectJob(job)}
                      className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-left hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors ${
                        job.id === selectedJobId ? 'bg-[#F4F4F5] dark:bg-[#18181B]' : ''
                      }`}
                    >
                      <Briefcase className="h-3.5 w-3.5 text-[#71717A] flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED] truncate">
                          {job.title}
                        </div>
                        {job.company && (
                          <div className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] truncate">
                            {job.company}
                          </div>
                        )}
                      </div>
                      {job.id === selectedJobId && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#18181B] dark:text-[#EDEDED] ml-auto flex-shrink-0" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Loading State */}
      {loadingATS && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 text-[#18181B] dark:text-[#EDEDED] animate-spin" />
        </div>
      )}

      {/* Error State */}
      {error && !loadingATS && (
        <div className="p-3.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-800/40">
          <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
        </div>
      )}

      {/* ATS Results */}
      {atsData && !loadingATS && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-4"
        >
          {/* Score */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
            <div className="relative w-12 h-12 flex-shrink-0">
              <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-[#E5E7EB] dark:text-[#27272A]"
                />
                <motion.circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke={atsData.ats_score >= 80 ? '#059669' : atsData.ats_score >= 60 ? '#d97706' : '#e11d48'}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 24}
                  initial={{ strokeDashoffset: 2 * Math.PI * 24 }}
                  animate={{
                    strokeDashoffset: (1 - Math.min(100, Math.max(0, atsData.ats_score)) / 100) * 2 * Math.PI * 24,
                  }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`font-mono text-sm font-semibold ${getScoreColor(atsData.ats_score)}`}>
                  {atsData.ats_score}
                </span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-xs text-[#18181B] dark:text-[#EDEDED]">
                Match Score · {atsData.job_title}
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
                {atsData.ats_score >= 80
                  ? 'Great match! Your resume aligns well with this job.'
                  : atsData.ats_score >= 60
                  ? 'Good potential, but some key skills are missing.'
                  : 'Consider tailoring your resume for this role.'}
              </p>
            </div>
          </div>

          {/* Required Skills */}
          <div className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED]">
                Required Skills
              </span>
              <span className={`font-mono text-[10px] px-2 py-0.5 rounded-md ${
                atsData.required_skills.match_rate >= 80
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : atsData.required_skills.match_rate >= 50
                  ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
              }`}>
                {atsData.required_skills.match_rate}% MATCH
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {atsData.required_skills.matched.map((entry) => {
                const skill = typeof entry === 'string' ? entry : (entry as SkillMatchEntry).skill;
                return (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/40"
                  >
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    {skill}
                  </span>
                );
              })}
              {atsData.required_skills.missing.map((entry) => {
                const skill = typeof entry === 'string' ? entry : (entry as SkillMatchEntry).skill;
                return (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-[#F8F9FD] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] border border-dashed border-[#E5E7EB] dark:border-[#363636]"
                  >
                    <span className="text-[#A1A1AA] font-semibold">+</span>
                    {skill}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Preferred Skills */}
          {(atsData.preferred_skills.matched.length > 0 || atsData.preferred_skills.missing.length > 0) && (
            <div className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED]">
                  Preferred Skills
                </span>
                <span className="font-mono text-[10px] text-[#71717A] dark:text-[#9F9F9F]">
                  {atsData.preferred_skills.match_rate}% match
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {atsData.preferred_skills.matched.map((entry) => {
                  const skill = typeof entry === 'string' ? entry : (entry as SkillMatchEntry).skill;
                  return (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] border border-[#E5E7EB] dark:border-[#363636]"
                    >
                      <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                      {skill}
                    </span>
                  );
                })}
                {atsData.preferred_skills.missing.map((entry) => {
                  const skill = typeof entry === 'string' ? entry : (entry as SkillMatchEntry).skill;
                  return (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono bg-[#F8F9FD] dark:bg-[#262626] text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636]"
                    >
                      {skill}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Experience Match */}
          {atsData.experience.note && (
            <div className={`p-3 rounded-xl border flex items-start gap-2 ${
              atsData.experience.match
                ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/50 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-300'
                : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/50 dark:border-amber-800/40 text-amber-800 dark:text-amber-300'
            }`}>
              {atsData.experience.match ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
              )}
              <span className="text-xs">
                {atsData.experience.note}
              </span>
            </div>
          )}

          {/* Suggestions */}
          {atsData.suggestions && atsData.suggestions.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                Alignment Guidance
              </span>
              <ul className="space-y-1.5">
                {atsData.suggestions.map((suggestion, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-xs text-[#71717A] dark:text-[#9F9F9F]"
                  >
                    <span className="text-[#18181B] dark:text-[#EDEDED] font-mono flex-shrink-0">→</span>
                    <span>{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      )}

      {/* No selection state */}
      {!selectedJobId && !loadingJobs && jobs.length > 0 && (
        <div className="text-center py-6 text-xs text-[#71717A] dark:text-[#9F9F9F]">
          Select a job above to see how your resume matches its requirements.
        </div>
      )}
    </motion.div>
  );
}
