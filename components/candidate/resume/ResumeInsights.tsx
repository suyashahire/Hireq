'use client';

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Target, FileCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { getResumeInsights, optimizeResumeWithAI, checkATSCompatibility } from '@/lib/api';

export default function ResumeInsights({
  resumeId,
  className = '',
}: {
  resumeId?: string;
  className?: string;
}) {
  const [score, setScore] = useState<number | null>(null);
  const [keywordCoverage, setKeywordCoverage] = useState<number | null>(null);
  const [formattingHealth, setFormattingHealth] = useState<number | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [optimized, setOptimized] = useState<string | null>(null);
  const [optSummary, setOptSummary] = useState<string | null>(null);
  const [optError, setOptError] = useState<string | null>(null);
  const [atsScore, setAtsScore] = useState<number | null>(null);
  const [atsIssues, setAtsIssues] = useState<string[] | null>(null);
  const [atsError, setAtsError] = useState<string | null>(null);
  const [atsLoading, setAtsLoading] = useState(false);

  useEffect(() => {
    setOptimized(null);
    setOptSummary(null);
    setOptError(null);
    setAtsScore(null);
    setAtsIssues(null);
    setAtsError(null);

    if (!resumeId) {
      setScore(null);
      setKeywordCoverage(null);
      setFormattingHealth(null);
      return;
    }

    let active = true;
    getResumeInsights(resumeId)
      .then((data) => {
        if (!active) return;
        setScore(data.match_score ?? null);
        setKeywordCoverage(data.keyword_coverage ?? null);
        setFormattingHealth(data.formatting_health ?? null);
      })
      .catch(() => {
        if (!active) return;
        setScore(null);
        setKeywordCoverage(null);
        setFormattingHealth(null);
      });

    return () => {
      active = false;
    };
  }, [resumeId]);

  const handleOptimize = async () => {
    if (!resumeId) return;
    setOptimizing(true);
    setOptimized(null);
    setOptSummary(null);
    setOptError(null);
    try {
      const data = await optimizeResumeWithAI(resumeId);
      setOptimized(data.improved_text);
      setOptSummary(data.summary);
    } catch (err: unknown) {
      setOptError(err instanceof Error && err.message ? err.message : 'Failed to optimize resume.');
    } finally {
      setOptimizing(false);
    }
  };

  const handleATS = async () => {
    if (!resumeId) return;
    setAtsLoading(true);
    setAtsScore(null);
    setAtsIssues(null);
    setAtsError(null);
    try {
      const data = await checkATSCompatibility(resumeId);
      setAtsScore(data.ats_score);
      setAtsIssues(data.issues || []);
    } catch (err: unknown) {
      setAtsError(err instanceof Error && err.message ? err.message : 'Failed to check ATS compatibility.');
    } finally {
      setAtsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5 sm:p-6 flex flex-col justify-between ${className}`}
    >
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-[#18181B] dark:text-[#EDEDED]">
              Resume Insights & Keyword Health
            </h3>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">Overview of your match score and keyword coverage</p>
          </div>
        </div>
      </div>

      <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-4">
        Key metrics across keyword density, parser readability, and formatting health.
      </p>

      <div className="space-y-2 mb-5">
        <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
          <span className="text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-2">
            <Target className="h-3.5 w-3.5 text-[#18181B] dark:text-[#EDEDED]" />
            Match score
          </span>
          <span className="font-mono text-xs font-semibold text-[#18181B] dark:text-[#EDEDED]">
            {score != null ? `${score}%` : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
          <span className="text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-2">
            <FileCheck className="h-3.5 w-3.5 text-[#18181B] dark:text-[#EDEDED]" />
            Keyword coverage
          </span>
          <span className="font-mono text-xs font-semibold text-[#18181B] dark:text-[#EDEDED]">
            {keywordCoverage != null ? `${keywordCoverage}%` : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
          <span className="text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#18181B] dark:text-[#EDEDED]" />
            Formatting health
          </span>
          <span className="font-mono text-xs font-semibold text-[#18181B] dark:text-[#EDEDED]">
            {formattingHealth != null ? `${formattingHealth}%` : '—'}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white transition-all shadow-sm disabled:opacity-50"
          onClick={handleOptimize}
          disabled={optimizing || !resumeId}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {optimizing ? 'Generating Optimized Text…' : 'Optimize Resume with AI'}
        </button>

        {optError && (
          <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/40 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
            <span>{optError}</span>
          </div>
        )}

        {optimized && (
          <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/40">
            <div className="font-mono text-[11px] uppercase tracking-wider text-emerald-800 dark:text-emerald-300 mb-1 font-semibold">
              AI Optimization Recommendations:
            </div>
            <div className="text-xs text-[#18181B] dark:text-[#EDEDED] whitespace-pre-line leading-relaxed">{optimized}</div>
            {optSummary && <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-2 font-mono">{optSummary}</div>}
          </div>
        )}

        <button
          type="button"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] text-[#18181B] dark:text-[#EDEDED] hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors disabled:opacity-50"
          onClick={handleATS}
          disabled={atsLoading || !resumeId}
        >
          {atsLoading ? 'Verifying Parser...' : 'Verify ATS Compatibility'}
        </button>

        {atsError && (
          <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/40 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
            <span>{atsError}</span>
          </div>
        )}

        {atsScore !== null && (
          <div className="p-3.5 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">ATS Score</span>
              <span className="font-mono text-xs font-semibold text-[#18181B] dark:text-[#EDEDED]">{atsScore}%</span>
            </div>
            {atsIssues && atsIssues.length > 0 && (
              <ul className="text-xs text-[#71717A] dark:text-[#9F9F9F] space-y-1 mt-2">
                {atsIssues.map((issue, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[#18181B] dark:text-[#EDEDED] font-mono">•</span>
                    <span>{issue}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
