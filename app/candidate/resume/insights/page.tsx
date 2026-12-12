'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Loader2,
  FileX,
  Target,
  Shield,
  Wand2,
  Lightbulb,
  ChevronRight,
  CheckCircle2,
  FileCheck,
  AlertTriangle,
} from 'lucide-react';
import { getCandidateResume, getCandidateResumes, getResumeInsights, type ResumeVersion } from '@/lib/api';
import {
  ResumeInsightsTabs,
  ResumeInsights,
  ATSScoreBreakdown,
  PercentileRankBadge,
  JobATSChecker,
  ImprovementSuggestions,
  OptimizeBeforeAfter,
} from '@/components/candidate/resume';
import type { InsightTab } from '@/components/candidate/resume';

const VALID_TABS: InsightTab[] = ['overview', 'ats', 'job-match', 'improvements', 'optimize'];

function ResumeInsightsContent() {
  const searchParams = useSearchParams();
  const queryJobId = searchParams.get('jobId') || undefined;
  const queryResumeId = searchParams.get('resumeId') || undefined;
  const rawTab = searchParams.get('tab');
  const queryTab = rawTab && VALID_TABS.includes(rawTab as InsightTab) ? (rawTab as InsightTab) : null;

  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [noResume, setNoResume] = useState(false);
  const [activeTab, setActiveTab] = useState<InsightTab>(
    queryTab || (queryJobId ? 'job-match' : 'overview')
  );
  const [insightsData, setInsightsData] = useState<{
    match_score: number;
    keyword_coverage: number;
    formatting_health: number;
    matched_jobs?: { job_id: string; title: string; score: number }[];
  } | null>(null);

  const activeVersion = versions.find((v) => v.id === resumeId) || null;

  const handleTabChange = (tab: InsightTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleResumeChange = (nextId: string) => {
    setResumeId(nextId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('resumeId', nextId);
      window.history.replaceState({}, '', url.toString());
    }
  };

  useEffect(() => {
    let active = true;
    async function loadResume() {
      setLoading(true);
      setNoResume(false);
      try {
        const list = await getCandidateResumes().catch(() => []);
        if (!active) return;
        if (list && list.length > 0) {
          setVersions(list);
          const matchedQuery = queryResumeId && list.find((v) => v.id === queryResumeId);
          const primary = list.find((v) => v.is_primary);
          const chosen = matchedQuery || primary || list[0];
          setResumeId(chosen.id);
          return;
        }

        const result = await getCandidateResume();
        if (!active) return;
        const resolved = result && 'resume' in result ? result.resume : result;
        const id = resolved?.id || resolved?._id;
        if (!id) {
          setNoResume(true);
          return;
        }
        setResumeId(id);
      } catch {
        if (active) setNoResume(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadResume();
    return () => {
      active = false;
    };
  }, [queryResumeId]);

  useEffect(() => {
    if (!resumeId) return;
    let active = true;
    getResumeInsights(resumeId)
      .then((insights) => {
        if (active) setInsightsData(insights);
      })
      .catch(() => {
        if (active) setInsightsData(null);
      });
    return () => {
      active = false;
    };
  }, [resumeId]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-6 w-6 text-[#18181B] dark:text-[#EDEDED] animate-spin mx-auto mb-3" />
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">Loading ATS analysis…</p>
        </div>
      </div>
    );
  }

  if (noResume) {
    return (
      <div className="min-h-screen py-16">
        <div className="max-w-md mx-auto px-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#71717A] dark:text-[#9F9F9F] mx-auto mb-4">
            <FileX className="h-6 w-6" />
          </div>
          <h2 className="font-serif text-2xl text-[#18181B] dark:text-[#EDEDED] mb-2">
            No Resume Found
          </h2>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-6">
            Upload a resume to analyze your ATS compatibility.
          </p>
          <Link
            href="/candidate/resume"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#18181B] hover:bg-black dark:bg-[#FAFAFA] dark:hover:bg-white text-white dark:text-[#18181B] text-xs font-medium transition-all shadow-sm"
          >
            Go to Resume Manager
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <Link
              href="/candidate/resume"
              className="p-2 rounded-xl text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-normal tracking-tight text-[#18181B] dark:text-[#EDEDED]">
                ATS Analysis
              </h1>
              <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
                Comprehensive breakdown of keyword coverage, formatting, and job match compatibility.
              </p>
            </div>
          </div>

          {/* Quick scores */}
          {insightsData && (
            <div className="flex items-center gap-2">
              {[
                { label: 'ROLE FIT', value: insightsData.match_score },
                { label: 'KEYWORDS', value: insightsData.keyword_coverage },
                { label: 'PARSER FIT', value: insightsData.formatting_health },
              ].map((item) => (
                <div
                  key={item.label}
                  className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] text-center min-w-[76px]"
                >
                  <div
                    className={`font-mono text-sm font-semibold ${
                      item.value >= 80
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : item.value >= 60
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {item.value}%
                  </div>
                  <div className="font-mono text-[9px] text-[#71717A] dark:text-[#9F9F9F]">{item.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Version Switcher & Low Confidence Alert */}
        {versions.length > 1 && (
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
              Analyzing Version:
            </span>
            {versions.map((v) => {
              const active = v.id === resumeId;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleResumeChange(v.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-colors ${
                    active
                      ? 'bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] font-semibold'
                      : 'bg-white dark:bg-[#262626] text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636] hover:text-[#18181B] dark:hover:text-[#EDEDED]'
                  }`}
                >
                  {v.version_label || `Version ${v.version_number}`}
                  {v.is_primary ? ' · Primary' : ''}
                </button>
              );
            })}
          </div>
        )}

        {activeVersion?.low_resume_confidence && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 dark:text-amber-200">
              <p className="font-semibold">Low resume confidence warning</p>
              <p className="text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                {(activeVersion.confidence_warnings && activeVersion.confidence_warnings.length > 0)
                  ? activeVersion.confidence_warnings.join(' ')
                  : 'This document appears to lack standard resume formatting. ATS scores have been capped accordingly.'}
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6">
          <ResumeInsightsTabs activeTab={activeTab} onChange={handleTabChange} />
        </div>

        {/* Tab Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
        >
          {activeTab === 'overview' && (
            <div className="space-y-6 lg:space-y-8">
              {/* Row 1: Resume Insights Metric Hub & Cohort / Job Alignment */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                {/* Left: Detailed Metric Gauge & AI Optimization Trigger */}
                <div className="lg:col-span-7 flex">
                  <ResumeInsights
                    resumeId={resumeId || undefined}
                    className="w-full"
                  />
                </div>

                {/* Right: Cohort Standing & Top Matched Positions */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
                  <PercentileRankBadge resumeId={resumeId || undefined} className="flex-1" />

                  {insightsData?.matched_jobs && insightsData.matched_jobs.length > 0 ? (
                    <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#E5E7EB] dark:border-[#363636]">
                        <h3 className="font-medium text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                          Top Matched Jobs
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleTabChange('job-match')}
                          className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
                        >
                          Check alignment →
                        </button>
                      </div>
                      <div className="space-y-2">
                        {insightsData.matched_jobs.map((job) => (
                          <Link
                            key={job.job_id}
                            href={`/candidate/jobs/${job.job_id}`}
                            className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] hover:border-[#18181B]/40 dark:hover:border-[#FAFAFA]/40 transition-colors"
                          >
                            <span className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED] truncate">
                              {job.title}
                            </span>
                            <span
                              className={`font-mono text-xs font-semibold flex-shrink-0 ml-3 ${
                                job.score >= 80
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : job.score >= 60
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {job.score}%
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5">
                      <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#E5E7EB] dark:border-[#363636]">
                        <h3 className="font-medium text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                          Target Job Alignment
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleTabChange('job-match')}
                          className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
                        >
                          Compare now →
                        </button>
                      </div>
                      <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
                        Compare your resume against live open positions to get job-tailored keyword gap analyses.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Row 2: Full-Width 4-Module ATS Optimization Shelf */}
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E5E7EB] dark:border-[#363636]">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
                      <Shield className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
                        ATS Optimization Modules
                      </h3>
                      <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
                        Targeted tools to improve match score and parser readiness
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => handleTabChange('ats')}
                    className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-[#18181B]/40 dark:hover:border-[#FAFAFA]/40 transition-colors text-left group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                          DIAGNOSTIC
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <p className="text-xs font-semibold text-[#18181B] dark:text-[#EDEDED]">
                        ATS Parser Breakdown
                      </p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-1 leading-relaxed">
                        Audit fonts, section titles, contact info & work history
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTabChange('job-match')}
                    className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-[#18181B]/40 dark:hover:border-[#FAFAFA]/40 transition-colors text-left group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                          ALIGNMENT
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <p className="text-xs font-semibold text-[#18181B] dark:text-[#EDEDED]">
                        Role-Specific Match
                      </p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-1 leading-relaxed">
                        Compare keywords against live open job requisitions
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTabChange('optimize')}
                    className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-[#18181B]/40 dark:hover:border-[#FAFAFA]/40 transition-colors text-left group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                          IMPACT REWRITE
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <p className="text-xs font-semibold text-[#18181B] dark:text-[#EDEDED]">
                        STAR Bullet Transformer
                      </p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-1 leading-relaxed">
                        Iterative bullet improvements with quantifiable metrics
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTabChange('improvements')}
                    className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-[#18181B]/40 dark:hover:border-[#FAFAFA]/40 transition-colors text-left group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                          RECOMMENDATIONS
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <p className="text-xs font-semibold text-[#18181B] dark:text-[#EDEDED]">
                        Prioritized Action Items
                      </p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-1 leading-relaxed">
                        Actionable section-by-section scoring adjustments
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ats' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Detailed ATS Parser Breakdown */}
              <div className="lg:col-span-7 space-y-6">
                <ATSScoreBreakdown resumeId={resumeId || undefined} />
              </div>

              {/* Right Column: Percentile Rank & Parser Best Practices */}
              <div className="lg:col-span-5 space-y-6">
                <PercentileRankBadge resumeId={resumeId || undefined} />

                {/* ATS Parser Compatibility Standards */}
                <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3 pb-3 border-b border-[#E5E7EB] dark:border-[#363636]">
                    <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
                      <FileCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
                        Parser Readability Standards
                      </h3>
                      <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
                        How applicant tracking systems evaluate your resume file
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                      <p className="font-semibold text-[#18181B] dark:text-[#EDEDED] mb-1">
                        1. Single-Column Layouts
                      </p>
                      <p className="text-[#71717A] dark:text-[#9F9F9F] leading-relaxed">
                        Multi-column tables and nested graphics frequently cause ATS parsers to misread chronology and group text incorrectly.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                      <p className="font-semibold text-[#18181B] dark:text-[#EDEDED] mb-1">
                        2. Standard Section Headers
                      </p>
                      <p className="text-[#71717A] dark:text-[#9F9F9F] leading-relaxed">
                        Use industry-standard headings: &ldquo;Work Experience&rdquo;, &ldquo;Education&rdquo;, and &ldquo;Technical Skills&rdquo; so parsing engines map attributes cleanly.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                      <p className="font-semibold text-[#18181B] dark:text-[#EDEDED] mb-1">
                        3. Clean Text Encoding
                      </p>
                      <p className="text-[#71717A] dark:text-[#9F9F9F] leading-relaxed">
                        Avoid icon-based bullet points or scanned images. Standard UTF-8 characters parse with 100% fidelity.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#363636]">
                    <button
                      type="button"
                      onClick={() => handleTabChange('optimize')}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white transition-all shadow-sm"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Optimize Content with AI Studio
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div role="tabpanel" className={activeTab === 'job-match' ? 'max-w-4xl' : 'hidden'}>
            <JobATSChecker
              resumeId={resumeId || undefined}
              initialJobId={queryJobId}
            />
          </div>

          <div role="tabpanel" className={activeTab === 'improvements' ? 'max-w-4xl' : 'hidden'}>
            <ImprovementSuggestions resumeId={resumeId || undefined} />
          </div>

          <div role="tabpanel" className={activeTab === 'optimize' ? 'max-w-4xl' : 'hidden'}>
            <OptimizeBeforeAfter resumeId={resumeId || undefined} />
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function ResumeInsightsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-6 w-6 text-[#18181B] dark:text-[#EDEDED] animate-spin mx-auto mb-3" />
            <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">Loading ATS analysis…</p>
          </div>
        </div>
      }
    >
      <ResumeInsightsContent />
    </Suspense>
  );
}
