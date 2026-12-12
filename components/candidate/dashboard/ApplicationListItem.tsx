'use client';

import Link from 'next/link';
import { Building, ChevronRight, Play } from 'lucide-react';
import { motion } from 'motion/react';

const statusConfig: Record<string, { badge: string; expectation: string; pulse?: boolean }> = {
  applied: {
    badge: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700',
    expectation: 'Application Submitted • In review queue',
  },
  screening: {
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/40',
    expectation: 'Screening Review • 2–3 business days',
  },
  interview: {
    badge: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/40 font-semibold',
    expectation: 'Interview Stage • Mock prep ready',
    pulse: true,
  },
  offer: {
    badge: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700/50 font-semibold',
    expectation: 'Offer Extended • Compensation breakdown ready',
    pulse: true,
  },
  hired: {
    badge: 'bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] font-semibold',
    expectation: 'Placement Confirmed',
  },
  rejected: {
    badge: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800/50 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800',
    expectation: 'Position Closed',
  },
  withdrawn: {
    badge: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800/50 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800',
    expectation: 'Application Withdrawn',
  },
};

function relativeTime(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Math.max(0, Date.now() - date.getTime());
  const days = Math.floor(diff / 86400000);
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

interface ApplicationListItemProps {
  id: string;
  jobTitle: string;
  company?: string;
  status: string;
  updatedAt?: string;
  index?: number;
}

export default function ApplicationListItem({
  id,
  jobTitle,
  company,
  status,
  updatedAt,
  index = 0,
}: ApplicationListItemProps) {
  const meta = statusConfig[status] ?? statusConfig.applied;

  const handlePracticeInterview = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof window !== 'undefined') {
      const prompt = `I am preparing for an interview for the ${jobTitle || 'role'}${company ? ` at ${company}` : ''}. Can you conduct a mock technical interview with me and provide targeted feedback?`;
      window.dispatchEvent(
        new CustomEvent('open-candidate-chat', {
          detail: { prompt },
        })
      );
    }
  };

  const formattedTime = relativeTime(updatedAt);

  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03, duration: 0.15 }}
    >
      <div className="relative group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD]/50 dark:bg-[#18181B]/50 hover:bg-white dark:hover:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-all shadow-2xs mb-2">
        <Link
          href={`/candidate/applications/${id}`}
          aria-label={`View application for ${jobTitle || 'role'}`}
          className="absolute inset-0 z-10 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
        />

        {/* Left info */}
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-white dark:bg-[#262626] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <Building className="h-4 w-4" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-xs sm:text-sm font-semibold text-[#18181B] dark:text-[#EDEDED] truncate group-hover:underline">
                {jobTitle || 'Application'}
              </p>
              {company && (
                <span className="text-xs text-[#71717A] dark:text-[#9F9F9F] truncate">
                  • {company}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1">
              <span className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1.5">
                {meta.pulse && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                )}
                {meta.expectation}
              </span>
              {formattedTime && (
                <span className="text-[10px] text-[#A1A1AA] dark:text-[#71717A] font-mono flex-shrink-0">
                  ({formattedTime})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right actions & status */}
        <div className="flex items-center gap-2.5 sm:self-center self-end flex-shrink-0">
          {status === 'interview' && (
            <button
              type="button"
              onClick={handlePracticeInterview}
              className="relative z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium border border-emerald-300 dark:border-emerald-800 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors shadow-2xs"
            >
              <Play className="h-2.5 w-2.5 fill-current" />
              Practice
            </button>
          )}

          <span
            className={`px-2.5 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider ${meta.badge}`}
          >
            {status}
          </span>

          <ChevronRight className="h-4 w-4 text-[#A1A1AA] group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>
    </motion.div>
  );
}
