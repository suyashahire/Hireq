'use client';

import { motion } from 'motion/react';
import {
  FileText,
  Search,
  Users,
  Gift,
  XCircle,
  CheckCircle,
  Clock,
  ShieldCheck,
  LogOut,
} from 'lucide-react';

interface StatusChange {
  from_status?: string;
  to_status: string;
  changed_at: string;
  changed_by?: string;
  note?: string;
}

interface ApplicationTimelineProps {
  currentStatus: string;
  statusHistory: StatusChange[];
  isExternal?: boolean;
}

const statusConfig: Record<string, {
  icon: typeof FileText;
  label: string;
}> = {
  applied: {
    icon: FileText,
    label: 'Applied',
  },
  screening: {
    icon: Search,
    label: 'Review',
  },
  interview: {
    icon: Users,
    label: 'Interview',
  },
  offer: {
    icon: Gift,
    label: 'Offer',
  },
  pending_approval: {
    icon: ShieldCheck,
    label: 'Approval',
  },
  hired: {
    icon: CheckCircle,
    label: 'Hired',
  },
  rejected: {
    icon: XCircle,
    label: 'Concluded',
  },
  withdrawn: {
    icon: LogOut,
    label: 'Withdrawn',
  },
};

const STAGE_GUIDANCE: Record<string, { title: string; description: string }> = {
  pending_approval: {
    title: 'Pending Recruiter Approval',
    description:
      'Your application has been submitted and is awaiting initial recruiter approval before entering the screening pipeline.',
  },
  applied: {
    title: 'Submission Received',
    description:
      'Your profile has been indexed into the recruiter screening queue. Hiring teams typically complete initial reviews within 2–3 business days.',
  },
  screening: {
    title: 'Profile Under Review',
    description:
      'A recruiter is currently reviewing your resume and experience against role specifications. Shortlisted candidates are invited to an introductory interview.',
  },
  interview: {
    title: 'Interview Stage Active',
    description:
      'You are actively in the interview round. Practice role-specific technical and behavioral questions using the AI career assistant.',
  },
  offer: {
    title: 'Formal Offer Extended',
    description:
      'Congratulations! An offer has been generated. Compare compensation against market salary percentiles and review contract details.',
  },
  hired: {
    title: 'Placement Confirmed',
    description:
      'Your acceptance is recorded and placement confirmed. The hiring manager will contact you with onboarding instructions.',
  },
  rejected: {
    title: 'Selection Process Concluded',
    description:
      'The hiring team has filled this requisition. Your profile remains active for other matching positions.',
  },
  withdrawn: {
    title: 'Submission Retracted',
    description:
      'You have withdrawn this application. You may submit a new application if this role is reposted in the future.',
  },
};

const defaultStatuses = ['applied', 'screening', 'interview', 'offer', 'hired'];

export default function ApplicationTimeline({
  currentStatus,
  statusHistory,
  isExternal = false,
}: ApplicationTimelineProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatRelativeDate = (dateString: string) => {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const diffMs = Math.max(0, now.getTime() - date.getTime());
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);
    const diffWeek = Math.floor(diffDay / 7);

    if (diffSec < 60) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay === 1) return 'yesterday';
    if (diffDay < 7) return `${diffDay}d ago`;
    if (diffWeek < 4) return `${diffWeek}w ago`;
    return formatDate(dateString);
  };

  const resolveChangedBy = (changedBy?: string) => {
    if (!changedBy) return null;
    if (changedBy === 'system') return 'System';
    if (changedBy === 'candidate') return isExternal ? 'Candidate (Self-Tracked)' : 'Candidate';
    if (/^(?:[a-f0-9]{24}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(changedBy)) {
      return isExternal ? 'Candidate (Self-Tracked)' : 'Hiring Team';
    }
    return changedBy;
  };

  const resolveStageIndex = () => {
    const directIndex = defaultStatuses.indexOf(currentStatus);
    if (directIndex >= 0) return directIndex;
    if (currentStatus === 'pending_approval') return 0;

    // For terminal states (rejected / withdrawn), preserve the furthest stage reached in history
    let maxReached = 0;
    for (const entry of statusHistory || []) {
      const toIdx = defaultStatuses.indexOf(entry.to_status);
      const fromIdx = entry.from_status ? defaultStatuses.indexOf(entry.from_status) : -1;
      maxReached = Math.max(maxReached, toIdx, fromIdx);
    }
    return maxReached;
  };

  const currentIndex = resolveStageIndex();
  const isRejected = currentStatus === 'rejected';
  const isWithdrawn = currentStatus === 'withdrawn';
  const currentGuidance = STAGE_GUIDANCE[currentStatus] || STAGE_GUIDANCE.applied;

  return (
    <div className="space-y-6">
      {/* Progress Bar */}
      <div className="relative isolate pt-2 pb-1">
        <div className="flex justify-between">
          {defaultStatuses.map((status, index) => {
            const config = statusConfig[status] || statusConfig.applied;
            const Icon = config.icon;
            const isPast = index <= currentIndex;
            const isCurrent = index === currentIndex && !isRejected && !isWithdrawn;

            return (
              <div key={status} className="flex flex-col items-center relative z-10">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                    isPast
                      ? isCurrent
                        ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] ring-3 ring-zinc-200 dark:ring-zinc-800 shadow-xs'
                        : 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                      : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#A1A1AA] dark:text-[#71717A] border border-[#E5E7EB] dark:border-[#363636]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </motion.div>
                <span
                  className={`mt-2 text-[11px] font-mono uppercase tracking-wider ${
                    isPast
                      ? 'text-[#18181B] dark:text-white font-medium'
                      : 'text-[#A1A1AA] dark:text-[#71717A]'
                  }`}
                >
                  {config.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Progress Line */}
        <div className="absolute top-[26px] left-4 right-4 h-px bg-[#E5E7EB] dark:bg-[#27272A] z-0">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: currentIndex >= 0 ? `${(currentIndex / (defaultStatuses.length - 1)) * 100}%` : '0%' }}
            transition={{ duration: 0.4 }}
            className="h-full bg-[#18181B] dark:bg-white"
          />
        </div>
      </div>

      {/* Exception Status Badge */}
      {(isRejected || isWithdrawn) && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs font-mono uppercase tracking-wider ${
            isRejected
              ? 'bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/40'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
          }`}
        >
          <XCircle className="h-4 w-4" />
          <span>
            {isRejected ? 'Application Not Selected' : 'Application Retracted by Candidate'}
          </span>
        </motion.div>
      )}

      {/* Current Stage Guidance Box */}
      {currentGuidance && !isRejected && !isWithdrawn && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B]"
        >
          <p className="text-xs font-semibold text-[#18181B] dark:text-white mb-1">
            {currentGuidance.title}
          </p>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] leading-relaxed">
            {currentGuidance.description}
          </p>
        </motion.div>
      )}

      {/* Status History */}
      {statusHistory.length > 0 && (
        <div className="mt-6 pt-5 border-t border-[#E5E7EB] dark:border-[#363636]">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold mb-3">
            Activity History
          </h4>
          <div className="space-y-2">
            {statusHistory.map((change, index) => {
              const config = statusConfig[change.to_status] || statusConfig.applied;
              const Icon = config.icon;

              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="flex items-start gap-3 p-3 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B]"
                >
                  <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white flex-shrink-0 mt-0.5">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#18181B] dark:text-white font-mono uppercase tracking-wider">
                        {config.label}
                      </span>
                      <span className="text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1" title={formatDate(change.changed_at)}>
                        <Clock className="h-3 w-3" />
                        {formatRelativeDate(change.changed_at)}
                      </span>
                    </div>
                    {change.note && (
                      <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mt-1 leading-relaxed">
                        {change.note}
                      </p>
                    )}
                    {resolveChangedBy(change.changed_by) && (
                      <p className="text-[10px] font-mono text-[#A1A1AA] dark:text-[#71717A] mt-0.5">
                        Action logged by {resolveChangedBy(change.changed_by)}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
