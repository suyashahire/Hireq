'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Building,
  Clock,
  MessageSquare,
  AlertTriangle,
  Trash2,
  Loader2,
  Sparkles,
  Bot,
  ArrowRight,
  FileText,
  ExternalLink,
  X,
} from 'lucide-react';
import { ApplicationTimeline } from '@/components/candidate';
import { CandidatePrivateNotes } from '@/components/candidate/applications';
import { getApplicationDetail, withdrawApplication, deleteApplication, updateExternalApplicationStatus } from '@/lib/api';
import { getSafeExternalUrl } from '@/lib/url';

export default function ApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = params.id as string;

  const [application, setApplication] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingStage, setIsUpdatingStage] = useState(false);
  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!showWithdrawConfirm && !showDeleteConfirm) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!isWithdrawing) setShowWithdrawConfirm(false);
        if (!isDeleting) setShowDeleteConfirm(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showWithdrawConfirm, showDeleteConfirm, isWithdrawing, isDeleting]);

  useEffect(() => {
    async function fetchApplication() {
      try {
        const data = await getApplicationDetail(applicationId);
        setApplication(data);
      } catch (err: unknown) {
        console.error('Failed to fetch application:', err);
        setError(err instanceof Error ? err.message : 'Failed to load application');
      } finally {
        setIsLoading(false);
      }
    }

    if (applicationId) {
      fetchApplication();
    }
  }, [applicationId]);

  const handleWithdraw = async () => {
    setIsWithdrawing(true);
    try {
      await withdrawApplication(applicationId);
      router.push('/candidate/applications');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to withdraw application');
      setIsWithdrawing(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteApplication(applicationId);
      router.push('/candidate/applications');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete application');
      setIsDeleting(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const isExternal = !!application?.is_external;
  const platformLabel = application?.source_platform
    ? application.source_platform.charAt(0).toUpperCase() + application.source_platform.slice(1)
    : 'External';
  const canWithdraw = application && !isExternal && !['hired', 'withdrawn', 'rejected'].includes(application.status);
  const canDelete = application && (isExternal || ['withdrawn', 'rejected'].includes(application.status));

  const handleStageUpdate = async (nextStatus: string) => {
    if (!isExternal || nextStatus === application?.status || isUpdatingStage) return;
    setIsUpdatingStage(true);
    try {
      const updated = await updateExternalApplicationStatus(applicationId, nextStatus);
      setApplication(updated);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update stage');
    } finally {
      setIsUpdatingStage(false);
    }
  };

  const handlePracticeInterview = () => {
    const role = application?.job_title || 'Software Engineer';
    const company = application?.company ? ` at ${application.company}` : '';
    const prompt = `I am preparing for an interview for the ${role} role${company}. Can you act as the interviewer and ask me 3 realistic interview questions?`;
    window.dispatchEvent(
      new CustomEvent('open-candidate-chat', {
        detail: { prompt },
      })
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#18181B] dark:border-white mx-auto" />
          <p className="mt-3 text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">Retrieving application...</p>
        </div>
      </div>
    );
  }

  if (error && !application) {
    return (
      <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center py-12 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-8 shadow-xs">
            <h2 className="text-xl font-normal font-editorial-serif text-[#18181B] dark:text-white mb-2">
              Application Not Found
            </h2>
            <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-6">{error || 'This application record may have been archived.'}</p>
            <Link
              href="/candidate/applications"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 text-xs font-medium transition-colors shadow-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Applications</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">

        {/* Back Button */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-5"
        >
          <Link
            href="/candidate/applications"
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#71717A] hover:text-[#18181B] dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Applications</span>
          </Link>
        </motion.div>

        {error && (
          <div className="mb-5 flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-xs text-rose-700 dark:text-rose-300">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              {error}
            </span>
            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Dismiss error"
              className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/40"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Application Header Card */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6 mb-6"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white">
              <Building className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-normal font-editorial-serif text-[#18181B] dark:text-white tracking-tight">
                  {application.job_title || 'Untitled Position'}
                </h1>
                {isExternal && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/40">
                    External • {platformLabel}
                  </span>
                )}
              </div>
              {application.company && (
                <p className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mt-0.5">{application.company}</p>
              )}
              <div className="flex items-center gap-1 mt-2 text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                <Clock className="h-3 w-3" />
                <span>{isExternal ? 'Tracked since' : 'Submitted'} {formatDate(application.applied_at)}</span>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="mt-5 pt-4 border-t border-[#E5E7EB] dark:border-[#363636] flex flex-wrap items-center gap-2.5">
            {isExternal ? (
              <>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B]">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                    Pipeline Stage:
                  </span>
                  <select
                    value={application.status}
                    disabled={isUpdatingStage}
                    onChange={(e) => handleStageUpdate(e.target.value)}
                    aria-label="Update external application stage"
                    className="bg-transparent text-xs font-mono font-semibold text-[#18181B] dark:text-white focus:outline-none disabled:opacity-50"
                  >
                    <option value="applied" className="bg-white dark:bg-[#18181B]">Applied</option>
                    <option value="screening" className="bg-white dark:bg-[#18181B]">Screening</option>
                    <option value="interview" className="bg-white dark:bg-[#18181B]">Interview</option>
                    <option value="offer" className="bg-white dark:bg-[#18181B]">Offer</option>
                    <option value="hired" className="bg-white dark:bg-[#18181B]">Hired</option>
                    <option value="rejected" className="bg-white dark:bg-[#18181B]">Rejected</option>
                  </select>
                </div>
                {(() => {
                  const safeExternalUrl = getSafeExternalUrl(application.external_apply_url);
                  return safeExternalUrl ? (
                    <a
                      href={safeExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open {platformLabel} Posting</span>
                    </a>
                  ) : null;
                })()}
              </>
            ) : (
              <Link
                href="/candidate/messages"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Contact Hiring Team</span>
              </Link>
            )}

            {application.job_id && (
              <Link
                href={`/candidate/jobs/${application.job_id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View Job Details</span>
              </Link>
            )}

            {canWithdraw && (
              <button
                type="button"
                onClick={() => setShowWithdrawConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors shadow-xs"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Withdraw Application</span>
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors shadow-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isExternal ? 'Remove Tracking' : 'Delete Record'}</span>
              </button>
            )}
          </div>
        </motion.div>

        {/* Next Best Action Banner */}
        {application.status === 'interview' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 flex items-center justify-center flex-shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 uppercase tracking-wider font-mono">
                  Interview Round Preparation
                </h3>
                <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90 mt-0.5 leading-relaxed">
                  Prepare for your upcoming round. Practice role-tailored mock questions with your AI career assistant.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handlePracticeInterview}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 shadow-xs transition-colors flex-shrink-0"
            >
              <Bot className="h-3.5 w-3.5" />
              Practice Interview
            </button>
          </motion.div>
        )}

        {application.status === 'offer' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 flex items-center justify-center flex-shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 uppercase tracking-wider font-mono">
                  Formal Offer Extended
                </h3>
                <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90 mt-0.5 leading-relaxed">
                  Review compensation package benchmarks and confirm your start timeline with the hiring team.
                </p>
              </div>
            </div>
            <Link
              href="/candidate"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] shadow-xs transition-colors flex-shrink-0"
            >
              Salary Benchmarks
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </motion.div>
        )}

        {application.status === 'rejected' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-5 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h3 className="text-xs font-semibold text-[#18181B] dark:text-white uppercase tracking-wider font-mono">
                Explore Open Opportunities
              </h3>
              <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mt-0.5 leading-relaxed">
                Discover matching roles actively hiring for your verified skill set.
              </p>
            </div>
            <Link
              href="/candidate/jobs"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 shadow-xs transition-colors flex-shrink-0"
            >
              Browse Open Roles
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </motion.div>
        )}

        {/* Content Grid: Timeline + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Timeline Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="lg:col-span-2 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6"
          >
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold mb-6">
              Recruitment Progression
            </h2>
            <ApplicationTimeline
              currentStatus={application.status}
              statusHistory={application.status_history || []}
              isExternal={isExternal}
            />
          </motion.div>

          {/* Sidebar Modules */}
          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-6"
          >
            {/* Match Score */}
            {application.score_visible && application.score != null && (
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold mb-3">
                  Match Score
                </h3>
                <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-center">
                  <div className="text-3xl font-bold font-mono tabular-nums text-[#18181B] dark:text-white">
                    {Math.round(application.score)}%
                  </div>
                  <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-1">
                    Resume compatibility index
                  </p>
                </div>
                {application.job_id && (
                  <div className="mt-3 pt-3 border-t border-[#E5E7EB] dark:border-[#363636] text-center">
                    <Link
                      href={`/candidate/resume/insights?jobId=${encodeURIComponent(application.job_id)}&tab=job-match`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#18181B] dark:text-white hover:underline"
                    >
                      View ATS Score Breakdown
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Submitted Materials Snapshot */}
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5">
              <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold mb-3">
                Submitted Materials
              </h3>
              <div className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-[#71717A] dark:text-[#9F9F9F]">
                    <FileText className="h-3.5 w-3.5" />
                    Resume Document
                  </span>
                  <span className="font-mono text-[11px] font-medium text-[#18181B] dark:text-white">Active Profile</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-[#71717A] dark:text-[#9F9F9F]">
                    <Clock className="h-3.5 w-3.5" />
                    Submission Date
                  </span>
                  <span className="font-mono text-[11px] text-[#18181B] dark:text-white">{formatDate(application.applied_at)}</span>
                </div>
                {application.job_id && (
                  <div className="pt-2.5 border-t border-[#E5E7EB] dark:border-[#363636]">
                    <Link
                      href={`/candidate/resume/insights?jobId=${encodeURIComponent(application.job_id)}&tab=job-match`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#18181B] dark:text-white hover:underline"
                    >
                      Optimize Resume for this Role
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Candidate Private Notes */}
            <CandidatePrivateNotes
              applicationId={applicationId}
              roleTitle={application.job_title}
              initialNotes={application.candidate_notes}
              onNotesSaved={(savedNotes) =>
                setApplication((prev: any) => (prev ? { ...prev, candidate_notes: savedNotes } : prev))
              }
            />

            {/* Feedback */}
            {application.feedback && (
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold mb-3">
                  Recruiter Feedback
                </h3>
                <div className="rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] p-3.5">
                  <p className="text-xs text-[#18181B] dark:text-white leading-relaxed">
                    {application.feedback}
                  </p>
                  {application.feedback_at && (
                    <p className="text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F] mt-2">
                      Logged {formatDate(application.feedback_at)}
                    </p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Withdraw Confirmation Modal */}
        <AnimatePresence>
          {showWithdrawConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isWithdrawing && setShowWithdrawConfirm(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="withdraw-modal-title"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-[#1E1E1E] border border-[#E5E7EB] dark:border-[#363636] rounded-2xl p-6 max-w-md w-full shadow-xl"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <h3 id="withdraw-modal-title" className="text-sm font-semibold text-[#18181B] dark:text-white">
                    Withdraw Application?
                  </h3>
                </div>
                <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-4 leading-relaxed">
                  This will permanently retract your submission for{' '}
                  <strong className="text-[#18181B] dark:text-white">{application.job_title}</strong>. You may reapply if the role remains open.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowWithdrawConfirm(false)}
                    disabled={isWithdrawing}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleWithdraw}
                    disabled={isWithdrawing}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors shadow-xs"
                  >
                    {isWithdrawing ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Withdrawing…
                      </>
                    ) : (
                      'Confirm Withdrawal'
                    )}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {showDeleteConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isDeleting && setShowDeleteConfirm(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-modal-title"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-[#1E1E1E] border border-[#E5E7EB] dark:border-[#363636] rounded-2xl p-6 max-w-md w-full shadow-xl"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                    <Trash2 className="h-4 w-4" />
                  </div>
                  <h3 id="delete-modal-title" className="text-sm font-semibold text-[#18181B] dark:text-white">
                    {isExternal ? 'Remove External Tracking?' : 'Delete Application Record?'}
                  </h3>
                </div>
                <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-4 leading-relaxed">
                  {isExternal ? (
                    <>
                      This will remove{' '}
                      <strong className="text-[#18181B] dark:text-white">{application.job_title}</strong> from your HireQ tracking list. Your application on the external site is unaffected.
                    </>
                  ) : (
                    <>
                      This will purge this entry for{' '}
                      <strong className="text-[#18181B] dark:text-white">{application.job_title}</strong> from your records.
                    </>
                  )}
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isDeleting}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors shadow-xs"
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" />
                        {isExternal ? 'Removing…' : 'Deleting…'}
                      </>
                    ) : (
                      isExternal ? 'Remove Tracking' : 'Delete Record'
                    )}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
