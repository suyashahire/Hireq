'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  User,
  Briefcase,
  Wrench,
  GraduationCap,
  FileType,
  AlertTriangle,
  CheckCircle2,
  Zap,
  Loader2
} from 'lucide-react';
import { getATSDetailedBreakdown, ATSDetailedBreakdown } from '@/lib/api';

interface ATSScoreBreakdownProps {
  resumeId?: string;
}

const sectionIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  contact: User,
  experience: Briefcase,
  skills: Wrench,
  education: GraduationCap,
  formatting: FileType,
};

const sectionLabels: Record<string, string> = {
  contact: 'Contact Info',
  experience: 'Work History',
  skills: 'Technical Skills',
  education: 'Education Credentials',
  formatting: 'Parser Formatting',
};

function getScoreColor(score: number) {
  if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 60) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

function getBarColor(score: number) {
  if (score >= 80) return 'bg-emerald-600 dark:bg-emerald-500';
  if (score >= 60) return 'bg-amber-600 dark:bg-amber-500';
  return 'bg-rose-600 dark:bg-rose-500';
}

export default function ATSScoreBreakdown({ resumeId }: ATSScoreBreakdownProps) {
  const [data, setData] = useState<ATSDetailedBreakdown | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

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

    getATSDetailedBreakdown(resumeId)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load ATS analysis');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [resumeId]);

  const toggleSection = (sectionKey: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionKey)) {
        next.delete(sectionKey);
      } else {
        next.add(sectionKey);
      }
      return next;
    });
  };

  if (!resumeId) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5"
      >
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="h-4 w-4 text-[#71717A] dark:text-[#9F9F9F]" />
          <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
            ATS Score Breakdown
          </h3>
        </div>
        <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
          Upload a resume to analyze ATS parser compatibility score.
        </p>
      </motion.div>
    );
  }

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-6 flex items-center justify-center min-h-[200px]"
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
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5"
      >
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="h-4 w-4 text-[#71717A] dark:text-[#9F9F9F]" />
          <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
            ATS Score Breakdown
          </h3>
        </div>
        <p className="text-xs text-rose-600 dark:text-rose-400">
          {error || 'Unable to compute ATS metrics'}
        </p>
      </motion.div>
    );
  }

  const sectionKeys = ['contact', 'experience', 'skills', 'education', 'formatting'] as const;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5"
    >
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
              ATS Compatibility
            </h3>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">Detailed analysis of your resume&apos;s ATS readiness</p>
          </div>
        </div>
      </div>

      {/* Total Score */}
      <div className="flex items-center gap-4 mb-5 p-4 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
        <div className="relative w-14 h-14 flex-shrink-0">
          <svg className="w-14 h-14 transform -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r="28"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              className="text-[#E5E7EB] dark:text-[#27272A]"
            />
            <motion.circle
              cx="32"
              cy="32"
              r="28"
              fill="none"
              stroke={data.total_score >= 80 ? '#059669' : data.total_score >= 60 ? '#d97706' : '#e11d48'}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 28}
              initial={{ strokeDashoffset: 2 * Math.PI * 28 }}
              animate={{
                strokeDashoffset: (1 - Math.min(100, Math.max(0, data.total_score)) / 100) * 2 * Math.PI * 28,
              }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-base font-mono font-semibold ${getScoreColor(data.total_score)}`}>
              {data.total_score}
            </span>
          </div>
        </div>
        <div>
          <p className="text-sm font-medium text-[#18181B] dark:text-[#EDEDED]">Overall ATS Score</p>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
            {data.total_score >= 80
              ? 'Excellent! Your resume is ATS-ready.'
              : data.total_score >= 60
              ? 'Good, but some improvements needed.'
              : 'Needs work to pass ATS filters.'}
          </p>
        </div>
      </div>

      {/* Quick Wins */}
      {data.quick_wins && data.quick_wins.length > 0 && (
        <div className="mb-5 p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/40">
          <div className="flex items-center gap-1.5 mb-2">
            <Zap className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span className="text-xs font-medium text-amber-800 dark:text-amber-300">Quick Wins</span>
          </div>
          <ul className="space-y-1.5">
            {data.quick_wins.map((win, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs text-[#18181B] dark:text-[#EDEDED]"
              >
                <span className="flex-shrink-0 w-4 h-4 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center font-mono text-[10px]">
                  {i + 1}
                </span>
                <span>{win}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Section Breakdown */}
      <div className="space-y-2">
        {sectionKeys.map((key) => {
          const section = data.sections[key];
          if (!section) return null;
          const Icon = sectionIcons[key] || FileType;
          const isExpanded = expandedSections.has(key);
          const hasIssues = section.issues && section.issues.length > 0;

          return (
            <div
              key={key}
              className="rounded-xl border border-[#E5E7EB] dark:border-[#363636] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => toggleSection(key)}
                className="w-full flex items-center gap-3 p-3 hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-[#EDEDED]">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-xs text-[#18181B] dark:text-[#EDEDED]">
                      {sectionLabels[key]}
                    </span>
                    {hasIssues ? (
                      <AlertTriangle className="h-3 w-3 text-amber-500" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
                      <motion.div
                        className={`h-full ${getBarColor(section.score)}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${section.score}%` }}
                        transition={{ duration: 0.5, ease: 'easeOut' }}
                      />
                    </div>
                    <span className={`font-mono text-xs font-semibold ${getScoreColor(section.score)}`}>
                      {section.score}%
                    </span>
                  </div>
                </div>
                {hasIssues && (
                  isExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F]" />
                  )
                )}
              </button>

              <AnimatePresence>
                {isExpanded && hasIssues && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="overflow-hidden border-t border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD]/50 dark:bg-[#18181B]/40"
                  >
                    <ul className="px-4 py-3 space-y-1.5">
                      {section.issues.map((issue, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-xs text-[#71717A] dark:text-[#9F9F9F]"
                        >
                          <span className="text-amber-500 flex-shrink-0 font-mono">•</span>
                          {issue}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
