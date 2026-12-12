'use client';

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Trophy, TrendingUp, Users, Award, Loader2 } from 'lucide-react';
import { getResumePercentile, PercentileData } from '@/lib/api';

interface PercentileRankBadgeProps {
  resumeId?: string;
  className?: string;
}

function getBadgeConfig(badge: string) {
  switch (badge) {
    case 'Top 1%':
    case 'Top 5%':
      return {
        icon: Trophy,
        pillClass: 'bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B]',
        ringColor: '#18181B',
      };
    case 'Top 10%':
    case 'Top 25%':
      return {
        icon: Award,
        pillClass: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/50',
        ringColor: '#059669',
      };
    case 'Above Average':
      return {
        icon: TrendingUp,
        pillClass: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/50',
        ringColor: '#d97706',
      };
    default:
      return {
        icon: Users,
        pillClass: 'bg-[#F4F4F5] text-[#18181B] dark:bg-[#18181B] dark:text-[#EDEDED] border border-[#E5E7EB] dark:border-[#363636]',
        ringColor: '#71717A',
      };
  }
}

export default function PercentileRankBadge({ resumeId, className = '' }: PercentileRankBadgeProps) {
  const [data, setData] = useState<PercentileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!resumeId) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    getResumePercentile(resumeId)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load percentile data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [resumeId]);

  if (!resumeId) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5 sm:p-6 flex flex-col justify-between ${className}`}
      >
        <div className="flex items-center gap-2 mb-2">
          <Trophy className="h-4 w-4 text-[#71717A] dark:text-[#9F9F9F]" />
          <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
            Resume Ranking
          </h3>
        </div>
        <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
          Upload a resume to see how it compares to other candidates.
        </p>
      </motion.div>
    );
  }

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-6 flex items-center justify-center min-h-[180px] ${className}`}
      >
        <Loader2 className="h-6 w-6 text-[#18181B] dark:text-[#EDEDED] animate-spin" />
      </motion.div>
    );
  }

  if (error || !data) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5 sm:p-6 flex flex-col justify-between ${className}`}
      >
        <div className="flex items-center gap-2 mb-2">
          <Trophy className="h-4 w-4 text-[#71717A] dark:text-[#9F9F9F]" />
          <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
            Resume Ranking
          </h3>
        </div>
        <p className="text-xs text-rose-600 dark:text-rose-400">
          {error || 'Unable to calculate ranking'}
        </p>
      </motion.div>
    );
  }

  const config = getBadgeConfig(data.badge);
  const Icon = config.icon;
  const clampedPercentile = Math.min(100, Math.max(0, data.percentile || 0));
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference - (clampedPercentile / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5 sm:p-6 flex flex-col justify-between ${className}`}
    >
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <Trophy className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
              Resume Ranking
            </h3>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">How your resume compares to other candidates</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-5">
        {/* Animated Ring */}
        <div className="relative flex-shrink-0">
          <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-[#E5E7EB] dark:text-[#27272A]"
            />
            <motion.circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              style={{ color: config.ringColor }}
              className="dark:!text-[#EDEDED]"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.span
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4, duration: 0.3 }}
              className="font-mono text-xl font-semibold text-[#18181B] dark:text-[#EDEDED]"
            >
              {Math.round(clampedPercentile)}%
            </motion.span>
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">Percentile</span>
          </div>
        </div>

        {/* Badge and stats */}
        <div className="flex-1 min-w-0">
          <motion.div
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className={`
              inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium
              ${config.pillClass}
            `}
          >
            <Icon className="h-3 w-3" />
            {data.badge}
          </motion.div>

          <div className="mt-3 space-y-1 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#71717A] dark:text-[#9F9F9F]">Rank</span>
              <span className="font-medium text-[#18181B] dark:text-[#EDEDED]">
                #{data.rank ?? 0} <span className="text-[#71717A] dark:text-[#9F9F9F]">/ {(data.total_candidates ?? 0).toLocaleString()}</span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#71717A] dark:text-[#9F9F9F]">Score</span>
              <span className="font-medium text-[#18181B] dark:text-[#EDEDED]">
                {data.score} pts
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#363636]">
        <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
          {data.percentile >= 75
            ? 'Top quartile standing. Your resume has strong structure and relevant skills.'
            : data.percentile >= 50
            ? 'Above average. Addressing recommendations will help you reach the top 10%.'
            : 'Below average. Implementing suggestions below will help improve your score.'}
        </p>
      </div>
    </motion.div>
  );
}
