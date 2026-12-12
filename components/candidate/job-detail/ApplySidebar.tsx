'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  Send,
  Loader2,
  CheckCircle,
  Upload,
  FileText,
  Search,
  Calendar,
  Star,
  BadgeCheck,
  XCircle,
  Bot,
  Sparkles,
  Target,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import SkillPill from './SkillPill';
import { getSafeExternalUrl } from '@/lib/url';

const STATUS_DISPLAY: Record<string, { label: string; icon: React.ElementType }> = {
  applied: { label: 'Application Submitted', icon: CheckCircle },
  new: { label: 'Application Submitted', icon: CheckCircle },
  screening: { label: 'In Screening Review', icon: Search },
  interview: { label: 'Interview Scheduled', icon: Calendar },
  offer: { label: 'Offer Received', icon: Star },
  hired: { label: 'Hired & Confirmed', icon: BadgeCheck },
  rejected: { label: 'Process Concluded', icon: XCircle },
};

interface ApplySidebarProps {
  jobId: string;
  jobTitle: string;
  company?: string;
  applied: boolean;
  applicationStatus?: string;
  isApplying: boolean;
  onApply: () => void;
  onUnapply?: () => void;
  isUnapplying?: boolean;
  applicationId?: string;
  applyError: string | null;
  requiredSkills?: string[];
  preferredSkills?: string[];
  hasResume?: boolean;
  profileCompleteness?: number;
  isExternal?: boolean;
  sourcePlatform?: string;
  externalApplyUrl?: string;
  isAuthenticated?: boolean;
}

export default function ApplySidebar({
  jobId,
  jobTitle,
  company,
  applied,
  applicationStatus,
  isApplying,
  onApply,
  onUnapply,
  isUnapplying = false,
  applicationId,
  applyError,
  requiredSkills = [],
  preferredSkills = [],
  hasResume = false,
  profileCompleteness,
  isExternal = false,
  sourcePlatform,
  externalApplyUrl,
  isAuthenticated = true,
}: ApplySidebarProps) {
  const [openedExternalLink, setOpenedExternalLink] = useState(false);
  const loginRedirectHref = `/candidate/login?redirect=${encodeURIComponent(`/candidate/jobs/${jobId}`)}`;

  const platformLabel = sourcePlatform
    ? sourcePlatform.charAt(0).toUpperCase() + sourcePlatform.slice(1)
    : 'Company Site';

  const safeExternalUrl = getSafeExternalUrl(externalApplyUrl);

  const handleApplyClick = () => {
    if (isExternal) {
      if (safeExternalUrl) {
        window.open(safeExternalUrl, '_blank', 'noopener,noreferrer');
      }
      setOpenedExternalLink(true);
      return;
    }
    onApply();
  };

  const handlePracticeInterview = () => {
    const keySkills = requiredSkills.slice(0, 4).join(', ') || 'software engineering';
    const prompt = `I am preparing for an interview for the ${jobTitle} role${company ? ` at ${company}` : ''}. The required skills include ${keySkills}. Could you act as the interviewer and ask me 3 realistic interview questions one by one?`;
    window.dispatchEvent(
      new CustomEvent('open-candidate-chat', {
        detail: { prompt },
      })
    );
  };
  return (
    <div className="space-y-6">
      {/* Apply CTA card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 sm:p-6"
      >
        <h3 className="text-sm font-semibold text-[#18181B] dark:text-white mb-1">
          {applied ? (isExternal ? 'External Submission Tracked' : 'Application Status') : 'Submit Application'}
        </h3>
        <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-4 leading-relaxed">
          {applied
            ? isExternal
              ? `Tracked in your HireQ pipeline (${platformLabel}). Update your interview stage anytime in Applications.`
              : 'Your application is tracked in your HireQ pipeline.'
            : isExternal
            ? `Apply directly via ${platformLabel}, then mark the role as applied to track stages in HireQ.`
            : 'One-click submission using your active resume on file.'}
        </p>

        {applied ? (
          (() => {
            const key = (applicationStatus || 'applied').toLowerCase();
            const cfg = STATUS_DISPLAY[key] || STATUS_DISPLAY.applied;
            const Icon = cfg.icon;
            return (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-400 font-mono text-xs">
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    <span className="font-semibold truncate">{cfg.label}</span>
                  </span>
                  {isExternal && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 flex-shrink-0">
                      Self-Tracked
                    </span>
                  )}
                </div>

                {isExternal && (
                  <div className="flex flex-col gap-2">
                    <Link
                      href={applicationId ? `/candidate/applications/${applicationId}` : '/candidate/applications'}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs"
                    >
                      Manage Stage in Pipeline
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <div className="flex items-center gap-2">
                      {safeExternalUrl && (
                        <a
                          href={safeExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Posting
                        </a>
                      )}
                      {onUnapply && (
                        <button
                          type="button"
                          onClick={onUnapply}
                          disabled={isUnapplying}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors disabled:opacity-50"
                        >
                          {isUnapplying ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          Unmark Applied
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          <>
            <button
              type="button"
              onClick={handleApplyClick}
              disabled={isApplying}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isApplying ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Submitting…
                </>
              ) : isExternal ? (
                <>
                  <ExternalLink className="h-3.5 w-3.5" />
                  Apply on {platformLabel} →
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Apply with Active Profile
                </>
              )}
            </button>

            {isExternal && (
              isAuthenticated ? (
                <button
                  type="button"
                  onClick={onApply}
                  disabled={isApplying}
                  className={`mt-2.5 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-colors shadow-xs disabled:opacity-50 ${
                    openedExternalLink
                      ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50'
                      : 'border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]'
                  }`}
                >
                  {isApplying ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {openedExternalLink ? 'Finished Applying? Mark as Applied ✓' : 'Mark as Applied in HireQ'}
                </button>
              ) : (
                <Link
                  href={loginRedirectHref}
                  className="mt-2.5 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs"
                >
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Sign in to Track Application
                </Link>
              )
            )}

            <Link
              href={isAuthenticated ? '/candidate/resume' : '/candidate/login?redirect=/candidate/resume'}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              {isAuthenticated ? 'Update Resume' : 'Sign in to Upload Resume'}
            </Link>
          </>
        )}

        {applyError && (
          <p className="mt-3 text-xs text-rose-600 dark:text-rose-400 font-mono">{applyError}</p>
        )}

        {isAuthenticated && (
          <div className="mt-4 pt-3.5 border-t border-[#E5E7EB] dark:border-[#363636] flex items-center justify-between text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
            <span className="flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              {hasResume ? 'Resume Verified' : 'No Resume'}
            </span>
            {profileCompleteness != null && (
              <span>Profile {profileCompleteness}%</span>
            )}
          </div>
        )}
      </motion.div>

      {/* Role Preparation Tools: AI Mock Interview & Resume Optimizer */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5"
      >
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-3.5 w-3.5 text-[#18181B] dark:text-white" />
          <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold">
            Role Preparation
          </h3>
        </div>
        <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-3.5 leading-relaxed">
          {isAuthenticated
            ? 'Prepare tailored materials and practice specifically for this role.'
            : 'Sign in to run AI mock interviews and optimize your resume for this role.'}
        </p>

        <div className="space-y-2">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handlePracticeInterview}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors text-left group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white flex-shrink-0">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#18181B] dark:text-white truncate">
                    Practice Interview
                  </p>
                  <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] truncate">
                    Mock questions with Assistant
                  </p>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-[#71717A] group-hover:text-[#18181B] dark:group-hover:text-white group-hover:translate-x-0.5 transition-all flex-shrink-0 ml-2" />
            </button>
          ) : (
            <Link
              href={loginRedirectHref}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors text-left group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white flex-shrink-0">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#18181B] dark:text-white truncate">
                    Practice Interview
                  </p>
                  <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] truncate">
                    Sign in to unlock AI Assistant
                  </p>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-[#71717A] group-hover:text-[#18181B] dark:group-hover:text-white group-hover:translate-x-0.5 transition-all flex-shrink-0 ml-2" />
            </Link>
          )}

          <Link
            href={`/candidate/resume/insights?jobId=${encodeURIComponent(jobId)}&tab=job-match`}
            className="w-full flex items-center justify-between p-3 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors text-left group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white flex-shrink-0">
                <Target className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#18181B] dark:text-white truncate">
                  Optimize Resume
                </p>
                <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] truncate">
                  ATS keywords & match gaps
                </p>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-[#71717A] group-hover:text-[#18181B] dark:group-hover:text-white group-hover:translate-x-0.5 transition-all flex-shrink-0 ml-2" />
          </Link>
        </div>
      </motion.div>

      {/* Required Skills */}
      {requiredSkills.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5"
        >
          <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white mb-3 font-semibold">
            Mandatory Skills
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {requiredSkills.map((skill, i) => (
              <SkillPill key={`${skill}-${i}`} label={skill} />
            ))}
          </div>
        </motion.div>
      )}

      {/* Preferred Skills */}
      {preferredSkills.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5"
        >
          <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white mb-3 font-semibold">
            Secondary Skills
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {preferredSkills.map((skill, i) => (
              <SkillPill key={`${skill}-${i}`} label={skill} />
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
