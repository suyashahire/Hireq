'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building,
  Calendar,
  Eye,
  Loader2,
  Trash2,
  AlertTriangle,
  Sparkles,
  ExternalLink,
  MessageSquare,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { statusConfig } from './statusConfig';
import { withdrawApplication, deleteApplication, updateExternalApplicationStatus } from '@/lib/api';
import { getSafeExternalUrl } from '@/lib/url';

export interface ApplicationItem {
  id: string;
  job_id?: string;
  job_title?: string;
  company?: string;
  status: string;
  applied_at: string;
  score?: number;
  score_visible?: boolean;
  feedback?: string;
  location?: string;
  is_external?: boolean;
  source_platform?: string;
  external_apply_url?: string;
}

interface ApplicationListCardProps {
  application: ApplicationItem;
  index?: number;
  onWithdrawn?: (id: string) => void;
  onStatusUpdated?: (id: string, updated: Partial<ApplicationItem>) => void;
}

function formatDate(dateString: string) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getStageExpectation(status: string): { text: string; highlight?: boolean } {
  switch (status) {
    case 'interview':
      return {
        text: 'Interview Stage • Mock preparation questions ready',
        highlight: true,
      };
    case 'screening':
      return {
        text: 'In Screening Review • Typical response within 2–3 business days',
      };
    case 'offer':
      return {
        text: 'Offer Received • Review compensation bracket and formal terms',
        highlight: true,
      };
    case 'hired':
      return {
        text: 'Position Confirmed • Placement finalized with hiring team',
        highlight: true,
      };
    case 'rejected':
      return {
        text: 'Process Concluded • Explore matching open positions',
      };
    case 'withdrawn':
      return {
        text: 'Retracted by Candidate',
      };
    case 'applied':
    default:
      return {
        text: 'Application Submitted • Queue position active for review',
      };
  }
}

export default function ApplicationListCard({
  application,
  index = 0,
  onWithdrawn,
  onStatusUpdated,
}: ApplicationListCardProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUpdatingStage, setIsUpdatingStage] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'withdraw' | 'delete'>('withdraw');
  const [actionError, setActionError] = useState<string | null>(null);
  const [isRemoved, setIsRemoved] = useState(false);
  const config = statusConfig[application.status] || statusConfig.applied;
  const Icon = config.icon;

  useEffect(() => {
    if (!showConfirm) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        setShowConfirm(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showConfirm, isProcessing]);

  const isExternal = !!application.is_external;
  const platformLabel = application.source_platform
    ? application.source_platform.charAt(0).toUpperCase() + application.source_platform.slice(1)
    : 'External';

  const isWithdrawn = application.status === 'withdrawn';
  const canWithdraw = !['hired', 'withdrawn', 'rejected'].includes(application.status);
  const canDelete = isWithdrawn || application.status === 'rejected' || isExternal;

  const handleStageChange = async (nextStatus: string) => {
    if (!isExternal || nextStatus === application.status || isUpdatingStage) return;
    setIsUpdatingStage(true);
    setActionError(null);
    try {
      const updated = await updateExternalApplicationStatus(application.id, nextStatus);
      onStatusUpdated?.(application.id, { status: updated.status });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update stage.');
    } finally {
      setIsUpdatingStage(false);
    }
  };

  const handlePracticeInterview = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const role = application.job_title || 'Software Engineer';
    const company = application.company ? ` at ${application.company}` : '';
    const prompt = `I am preparing for an interview for the ${role} role${company}. Can you act as the interviewer and ask me 3 realistic interview questions?`;
    window.dispatchEvent(
      new CustomEvent('open-candidate-chat', {
        detail: { prompt },
      })
    );
  };

  const expectation = isExternal
    ? {
        text: `Self-Tracked via ${platformLabel} • Update your stage below as interviews progress`,
        highlight: application.status === 'interview' || application.status === 'offer',
      }
    : getStageExpectation(application.status);

  const openConfirm = (action: 'withdraw' | 'delete', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActionError(null);
    setConfirmAction(action);
    setShowConfirm(true);
  };

  const handleConfirmAction = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsProcessing(true);
    setActionError(null);
    try {
      if (confirmAction === 'withdraw') {
        await withdrawApplication(application.id);
        setShowConfirm(false);
        onStatusUpdated?.(application.id, { status: 'withdrawn' });
      } else {
        await deleteApplication(application.id);
        setShowConfirm(false);
        setIsRemoved(true);
        setTimeout(() => {
          onWithdrawn?.(application.id);
        }, 350);
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : `Failed to ${confirmAction === 'withdraw' ? 'withdraw' : 'delete'} application.`
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const confirmTitle = isExternal
    ? 'Remove external application record?'
    : confirmAction === 'withdraw'
    ? 'Withdraw application?'
    : 'Delete application record?';
  const confirmDescription = isExternal
    ? 'This removes the job from your HireQ tracking pipeline. Your submission on the external company board is unaffected.'
    : confirmAction === 'withdraw'
    ? 'This will notify the hiring team and withdraw your application. You may reapply if the job remains open.'
    : 'This will remove the application from your candidate activity history.';
  const confirmButtonText = isExternal
    ? 'Remove Tracking'
    : confirmAction === 'withdraw'
    ? 'Confirm Withdrawal'
    : 'Delete Record';
  const processingText = isExternal
    ? 'Removing...'
    : confirmAction === 'withdraw'
    ? 'Withdrawing...'
    : 'Deleting...';

  return (
    <AnimatePresence>
      {!isRemoved && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, x: -40, height: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0 }}
          transition={{ delay: index * 0.03, duration: 0.2 }}
          layout
        >
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors">
            {/* Top row: Role, Company, Applied Date & Status Badge */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <Link
                href={`/candidate/applications/${application.id}`}
                className="flex flex-1 min-w-0 gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white">
                  <Building className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm sm:text-base font-semibold text-[#18181B] dark:text-white group-hover:underline truncate">
                    {application.job_title || 'Untitled position'}
                  </h3>
                  {application.company && (
                    <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] truncate mt-0.5 font-mono">
                      {application.company}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(application.applied_at)}
                    </span>
                    {application.location && (
                      <>
                        <span aria-hidden>·</span>
                        <span>{application.location}</span>
                      </>
                    )}
                  </div>
                </div>
              </Link>

              {/* Status badge + external tag + score */}
              <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                {isExternal && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/40">
                    External • {platformLabel}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-mono uppercase tracking-wider ${config.badge}`}
                >
                  <Icon className="h-3 w-3" />
                  {config.label}
                </span>
                {application.score_visible && application.score != null && (
                  <span className="text-xs font-mono font-bold text-[#18181B] dark:text-white tabular-nums px-2 py-0.5 rounded bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                    {Math.round(application.score)}% Match
                  </span>
                )}
              </div>
            </div>

            {/* Next Stage Expectation Banner */}
            <div className="mt-3.5 px-3 py-2 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-between text-xs text-[#71717A] dark:text-[#9F9F9F]">
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="h-3 w-3 flex-shrink-0 text-[#18181B] dark:text-white" />
                <span className="truncate text-[11px]">{expectation.text}</span>
              </div>
              {expectation.highlight && (
                <span className="flex-shrink-0 ml-2 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </div>

            {/* Recruiter feedback if any */}
            {application.feedback && (
              <div className="mt-3 p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] line-clamp-2">
                  <span className="font-semibold text-[#18181B] dark:text-white">Recruiter Feedback: </span>
                  {application.feedback}
                </p>
              </div>
            )}

            {/* Bottom Actions Row */}
            <div className="mt-3.5 pt-3.5 border-t border-[#E5E7EB] dark:border-[#363636] flex flex-wrap items-center justify-between gap-2.5">
              {/* Quick Productivity Shortcuts */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(application.status === 'interview' || application.status === 'screening') && (
                  <button
                    type="button"
                    onClick={handlePracticeInterview}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 shadow-xs transition-colors"
                  >
                    <Sparkles className="h-3 w-3" />
                    Practice Interview
                  </button>
                )}

                {application.job_id && (
                  <Link
                    href={`/candidate/jobs/${application.job_id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs"
                  >
                    <ExternalLink className="h-3 w-3" />
                    View Job
                  </Link>
                )}

                {isExternal ? (
                  <>
                    <div className="inline-flex items-center gap-1.5">
                      <label htmlFor={`stage-${application.id}`} className="text-[10px] font-mono uppercase text-[#71717A] dark:text-[#9F9F9F]">
                        Stage:
                      </label>
                      <select
                        id={`stage-${application.id}`}
                        value={application.status}
                        disabled={isUpdatingStage}
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                        onChange={(e) => handleStageChange(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-mono border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white focus:outline-none focus:ring-1 focus:ring-zinc-400 disabled:opacity-50"
                      >
                        <option value="applied">Applied</option>
                        <option value="screening">Screening</option>
                        <option value="interview">Interview</option>
                        <option value="offer">Offer</option>
                        <option value="hired">Hired</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>
                    {(() => {
                      const safeExternalUrl = getSafeExternalUrl(application.external_apply_url);
                      return safeExternalUrl ? (
                        <a
                          href={safeExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Company Posting
                        </a>
                      ) : null;
                    })()}
                  </>
                ) : (
                  !['withdrawn', 'rejected'].includes(application.status) && (
                    <Link
                      href="/candidate/messages"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs"
                    >
                      <MessageSquare className="h-3 w-3" />
                      Message
                    </Link>
                  )
                )}
              </div>

              {/* Application Details / Management */}
              <div className="flex items-center gap-1.5 ml-auto">
                {!isExternal && canWithdraw && (
                  <button
                    type="button"
                    onClick={(e) => openConfirm('withdraw', e)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                  >
                    Withdraw
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={(e) => openConfirm('delete', e)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                  >
                    {isExternal ? 'Unmark' : 'Delete'}
                  </button>
                )}
                <Link
                  href={`/candidate/applications/${application.id}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors shadow-xs"
                >
                  Inspect
                  <ChevronRight className="h-3 w-3 text-[#A1A1AA]" />
                </Link>
              </div>
            </div>

            {actionError && !showConfirm && (
              <p className="mt-2.5 text-xs text-rose-600 dark:text-rose-400 font-mono">
                {actionError}
              </p>
            )}
          </div>

          {/* Confirm modal portaled outside animated card so fixed centering works properly */}
          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {showConfirm && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
                    onClick={() => !isProcessing && setShowConfirm(false)}
                  >
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby={`confirm-title-${application.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full max-w-sm p-6 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#1E1E1E] shadow-xl"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                          <AlertTriangle className="h-4 w-4" />
                        </div>
                        <p id={`confirm-title-${application.id}`} className="text-sm font-semibold text-[#18181B] dark:text-white">
                          {confirmTitle}
                        </p>
                      </div>
                      <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-4 leading-relaxed">
                        {confirmDescription}
                      </p>
                      {application.job_title && (
                        <div className="mb-4 p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                          <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate">{application.job_title}</p>
                          {application.company && (
                            <p className="text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">{application.company}</p>
                          )}
                        </div>
                      )}
                      {actionError && (
                        <p className="mb-3 text-xs text-rose-600 dark:text-rose-400 font-mono">
                          {actionError}
                        </p>
                      )}
                      <div className="flex gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => !isProcessing && setShowConfirm(false)}
                          disabled={isProcessing}
                          className="px-3.5 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmAction}
                          disabled={isProcessing}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors shadow-xs"
                        >
                          {isProcessing ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" />
                              {processingText}
                            </>
                          ) : (
                            confirmButtonText
                          )}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>,
              document.body
            )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
