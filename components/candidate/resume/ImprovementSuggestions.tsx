'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Zap,
  FileText,
  Briefcase,
  Wrench,
  GraduationCap,
  Link2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { getResumeImprovements, ResumeImprovements } from '@/lib/api';

interface ImprovementSuggestionsProps {
  resumeId?: string;
}

type PriorityFilter = 'all' | 'critical' | 'recommended' | 'polished';

const sectionIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  'Professional Summary': FileText,
  'Work Experience': Briefcase,
  'Skills': Wrench,
  'Education': GraduationCap,
  'Contact & Links': Link2,
};

function getScoreColor(score: number) {
  if (score >= 85) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 70) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

function getBarColor(score: number) {
  if (score >= 85) return 'bg-emerald-600 dark:bg-emerald-500';
  if (score >= 70) return 'bg-amber-600 dark:bg-amber-500';
  return 'bg-rose-600 dark:bg-rose-500';
}

function getScoreStatus(score: number) {
  if (score >= 85) return { label: 'High Parity', style: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/50 dark:border-emerald-800/40' };
  if (score >= 70) return { label: 'Recommended Fix', style: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200/50 dark:border-amber-800/40' };
  return { label: 'Critical Gap', style: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200/50 dark:border-rose-800/40' };
}

export default function ImprovementSuggestions({ resumeId }: ImprovementSuggestionsProps) {
  const [data, setData] = useState<ResumeImprovements | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');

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

    getResumeImprovements(resumeId)
      .then((result) => {
        if (!active) return;
        const safeSections = result?.sections || [];
        setData({ ...result, sections: safeSections });
        const lowScoreSections = safeSections
          .filter((s) => s.score < 70)
          .map((s) => s.name);
        setExpandedSections(
          new Set(lowScoreSections.length > 0 ? lowScoreSections : safeSections.slice(0, 1).map((s) => s.name))
        );
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load improvement suggestions');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [resumeId]);

  const toggleSection = (sectionName: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionName)) {
        next.delete(sectionName);
      } else {
        next.add(sectionName);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (!data) return;
    if (expandedSections.size === data.sections.length) {
      setExpandedSections(new Set());
    } else {
      setExpandedSections(new Set(data.sections.map((s) => s.name)));
    }
  };

  const criticalSections = useMemo(
    () => data?.sections.filter((s) => s.score < 70) || [],
    [data]
  );
  const recommendedSections = useMemo(
    () => data?.sections.filter((s) => s.score >= 70 && s.score < 85) || [],
    [data]
  );
  const polishedSections = useMemo(
    () => data?.sections.filter((s) => s.score >= 85) || [],
    [data]
  );

  const filteredSections = useMemo(() => {
    if (!data) return [];
    if (priorityFilter === 'critical') return criticalSections;
    if (priorityFilter === 'recommended') return recommendedSections;
    if (priorityFilter === 'polished') return polishedSections;
    return data.sections;
  }, [data, priorityFilter, criticalSections, recommendedSections, polishedSections]);

  if (!resumeId) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-6"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#71717A] dark:text-[#9F9F9F]">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
              Improvement Suggestions
            </h3>
            <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
              Upload a resume to see section-by-section improvement recommendations.
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-10 flex flex-col items-center justify-center min-h-[260px]"
      >
        <Loader2 className="h-6 w-6 text-[#18181B] dark:text-[#EDEDED] animate-spin mb-3" />
        <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">Analyzing section health & generating suggestions…</p>
      </motion.div>
    );
  }

  if (error || !data) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-6"
      >
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
            Improvement Suggestions
          </h3>
        </div>
        <p className="text-xs text-rose-600 dark:text-rose-400">
          {error || 'Unable to load improvement suggestions'}
        </p>
      </motion.div>
    );
  }

  const allExpanded = data.sections.length > 0 && expandedSections.size === data.sections.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E5E7EB] dark:border-[#363636] mb-5 gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
              Improvement Suggestions
            </h3>
            <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
              Section-by-section scoring and prioritized ATS optimization steps
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleAll}
          className="self-start sm:self-auto text-xs font-mono text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
        >
          {allExpanded ? 'Collapse All' : 'Expand All'}
        </button>
      </div>

      {/* Overall Score Banner */}
      <div className="mb-5 p-4 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#18181B] dark:text-[#EDEDED] font-medium">
              Overall ATS Readiness
            </span>
            <span className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
              {data.overall_score >= 85
                ? '• Exceptional Candidate Profile'
                : data.overall_score >= 70
                ? '• Competitive Candidate Profile'
                : '• Immediate Action Recommended'}
            </span>
          </div>
          <span className={`font-mono text-sm font-semibold ${getScoreColor(data.overall_score)}`}>
            {data.overall_score}%
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
          <motion.div
            className={`h-full ${getBarColor(data.overall_score)}`}
            initial={{ width: 0 }}
            animate={{ width: `${data.overall_score}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Quick Wins / Top Priorities */}
      {data.quick_wins && data.quick_wins.length > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/40">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                Top Priority Action Items
              </span>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Immediate Impact
            </span>
          </div>
          <div className="space-y-2.5">
            {data.quick_wins.map((win, i) => (
              <div
                key={i}
                className="flex items-start gap-3 text-xs text-[#18181B] dark:text-[#EDEDED] p-2.5 rounded-lg bg-white/70 dark:bg-[#262626]/70 border border-amber-200/40 dark:border-amber-900/30"
              >
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 flex items-center justify-center font-mono text-[11px] font-medium mt-0.5">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <span className="text-[11px] font-semibold text-amber-900 dark:text-amber-200 mr-1.5">
                    {win.section}:
                  </span>
                  <span className="leading-relaxed">{win.suggestion}</span>
                </div>
                {win.impact > 0 && (
                  <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded text-[10px] font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/40 dark:border-emerald-800/40 flex-shrink-0">
                    +{win.impact} pts
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Priority Filter Tabs */}
      <div className="mb-4">
        <div className="flex gap-1 p-1 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] overflow-x-auto">
          {[
            { id: 'all', label: `ALL SECTIONS (${data.sections.length})` },
            { id: 'critical', label: `CRITICAL GAPS (${criticalSections.length})` },
            { id: 'recommended', label: `RECOMMENDED (${recommendedSections.length})` },
            { id: 'polished', label: `HIGH PARITY (${polishedSections.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPriorityFilter(tab.id as PriorityFilter)}
              className={`flex-1 min-w-[120px] px-3 py-1.5 rounded-lg text-xs font-mono transition-colors whitespace-nowrap text-center ${
                priorityFilter === tab.id
                  ? 'bg-white dark:bg-[#262626] text-[#18181B] dark:text-[#EDEDED] shadow-sm border border-[#E5E7EB] dark:border-[#363636]'
                  : 'text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section-by-Section Cards */}
      <div className="space-y-3">
        {filteredSections.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#363636]">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
            <p className="text-xs text-[#18181B] dark:text-[#EDEDED] font-medium">
              No sections in this category
            </p>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-1">
              Your resume meets or exceeds requirements for this filter.
            </p>
          </div>
        ) : (
          filteredSections.map((section) => {
            const Icon = sectionIcons[section.name] || FileText;
            const isExpanded = expandedSections.has(section.name);
            const hasSuggestions = section.suggestions && section.suggestions.length > 0;
            const status = getScoreStatus(section.score);

            return (
              <div
                key={section.name}
                className="rounded-xl border border-[#E5E7EB] dark:border-[#363636] overflow-hidden bg-white dark:bg-[#262626] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleSection(section.name)}
                  className="w-full flex items-center gap-3 p-3.5 hover:bg-[#F8F9FD] dark:hover:bg-[#18181B]/50 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-[#EDEDED]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-xs text-[#18181B] dark:text-[#EDEDED]">
                          {section.name}
                        </span>
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-mono border ${status.style}`}>
                          {status.label}
                        </span>
                      </div>
                      <span className={`font-mono text-xs font-semibold ${getScoreColor(section.score)}`}>
                        {section.score}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
                        <motion.div
                          className={`h-full ${getBarColor(section.score)}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${section.score}%` }}
                          transition={{ duration: 0.5, ease: 'easeOut' }}
                        />
                      </div>
                      {section.score >= 85 && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      )}
                    </div>
                  </div>
                  {hasSuggestions && (
                    isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-[#71717A] dark:text-[#9F9F9F] flex-shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#71717A] dark:text-[#9F9F9F] flex-shrink-0" />
                    )
                  )}
                </button>

                <AnimatePresence>
                  {isExpanded && hasSuggestions && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="overflow-hidden border-t border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD]/60 dark:bg-[#18181B]/40"
                    >
                      <div className="px-4 py-3.5 space-y-2 pl-12">
                        {section.suggestions.map((suggestion, i) => (
                          <div
                            key={i}
                            className="flex items-start gap-2.5 text-xs text-[#71717A] dark:text-[#9F9F9F]"
                          >
                            <span className="text-[#18181B] dark:text-[#EDEDED] font-mono text-xs flex-shrink-0 mt-0.5">
                              →
                            </span>
                            <span className="leading-relaxed text-[#18181B] dark:text-[#EDEDED]">
                              {suggestion}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>
    </motion.div>
  );
}
