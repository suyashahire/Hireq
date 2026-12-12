'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Plus,
  FileText,
  X,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Target,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import * as api from '@/lib/api';
import { ResumeVersion } from '@/lib/api';
import { useStore } from '@/store/useStore';
import {
  ResumeUploadZone,
  ResumeFileCard,
  ATSHealthRibbon,
  ResumeTips,
  ResumeVersionTabs,
  PercentileRankBadge,
} from '@/components/candidate/resume';

const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const MAX_SIZE = 10 * 1024 * 1024;
const MAX_VERSIONS = 3;

export default function CandidateResumePage() {
  const { setPrimaryAtsScore } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [showSuccessInZone, setShowSuccessInZone] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [newVersionLabel, setNewVersionLabel] = useState('');
  const [insights, setInsights] = useState<{
    match_score: number;
    keyword_coverage: number;
    formatting_health: number;
    matched_jobs?: { job_id: string; title: string; score: number }[];
  } | null>(null);

  // Get active resume object
  const activeResume = versions.find((v) => v.id === activeVersionId) || null;

  // Fetch insights for active resume and sync primary readiness score to Navbar/Dashboard store
  useEffect(() => {
    if (activeVersionId) {
      api
        .getResumeInsights(activeVersionId)
        .then((data) => {
          setInsights(data);
          if (activeResume?.is_primary || versions.length === 1) {
            setPrimaryAtsScore(
              Math.round((data.match_score + data.keyword_coverage + data.formatting_health) / 3)
            );
          }
        })
        .catch(() => setInsights(null));
    } else {
      setInsights(null);
    }
  }, [activeVersionId, activeResume?.is_primary, versions.length, setPrimaryAtsScore]);

  // Fetch all resume versions
  const fetchVersions = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await api.getCandidateResumes();
      setVersions(data || []);

      if (data && data.length > 0) {
        const primary = data.find((v: ResumeVersion) => v.is_primary);
        setActiveVersionId(primary ? primary.id : data[0].id);
      } else {
        setActiveVersionId(null);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const lower = msg.toLowerCase();

      if (lower.includes('404') || lower.includes('not found')) {
        setVersions([]);
        setActiveVersionId(null);
      } else if (lower.includes('not authenticated') || lower.includes('401') || lower.includes('unauthorized') || lower.includes('credentials')) {
        window.location.href = '/candidate/login';
      } else if (lower.includes('load failed') || lower.includes('failed to fetch') || lower.includes('networkerror')) {
        setError('Could not connect to the platform API. Please check your connection.');
      } else {
        setError(msg || 'Failed to fetch resume versions');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  // Handle file upload
  const handleFileSelect = useCallback(
    async (file: File, label?: string) => {
      if (!file) return;
      const lowerName = file.name.toLowerCase();
      if (!ALLOWED_TYPES.includes(file.type) && !lowerName.endsWith('.pdf') && !lowerName.endsWith('.docx')) {
        setError('Please upload a PDF or DOCX document.');
        return;
      }
      if (file.size > MAX_SIZE) {
        setError('File size must be less than 10MB.');
        return;
      }

      try {
        setIsUploading(true);
        setUploadProgress(0);
        setError('');
        setSuccess(false);
        setShowSuccessInZone(false);
        setShowAddModal(false);

        const progressInterval = setInterval(() => {
          setUploadProgress((p) => Math.min(p + 12, 90));
        }, 120);

        const data = await api.uploadCandidateResumeVersion(file, label || undefined);
        clearInterval(progressInterval);
        setUploadProgress(100);

        await fetchVersions();

        if (data && data.id) {
          setActiveVersionId(data.id);
        }

        setSuccess(true);
        setShowSuccessInZone(true);
        setNewVersionLabel('');
        setTimeout(() => setShowSuccessInZone(false), 3000);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to upload resume');
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
    },
    [fetchVersions]
  );

  const handleReplaceFileSelect = useCallback(
    async (file: File) => {
      if (!file || !activeVersionId) return;
      const lowerName = file.name.toLowerCase();
      if (!ALLOWED_TYPES.includes(file.type) && !lowerName.endsWith('.pdf') && !lowerName.endsWith('.docx')) {
        setError('Please upload a PDF or DOCX document.');
        return;
      }
      if (file.size > MAX_SIZE) {
        setError('File size must be less than 10MB.');
        return;
      }

      try {
        setIsUploading(true);
        setError('');
        setSuccess(false);
        const updated = await api.replaceCandidateResumeVersion(activeVersionId, file);
        await fetchVersions();
        if (updated?.id) {
          setActiveVersionId(updated.id);
        }
        setSuccess(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to replace resume file');
      } finally {
        setIsUploading(false);
      }
    },
    [activeVersionId, fetchVersions]
  );

  const handleSetPrimary = async (versionId: string) => {
    try {
      await api.setResumeAsPrimary(versionId);
      setVersions((prev) =>
        prev.map((v) => ({
          ...v,
          is_primary: v.id === versionId,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set primary resume');
    }
  };

  const handleRename = async (versionId: string, newLabel: string) => {
    try {
      await api.updateResumeLabel(versionId, newLabel);
      setVersions((prev) =>
        prev.map((v) =>
          v.id === versionId ? { ...v, version_label: newLabel } : v
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename resume');
    }
  };

  const handleDelete = (versionId: string) => {
    setDeleteTargetId(versionId);
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      await api.deleteCandidateResume(deleteTargetId);
      setDeleteTargetId(null);
      await fetchVersions();
      if (versions.length <= 1) setPrimaryAtsScore(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete resume');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleViewResume = async (resumeId: string) => {
    try {
      setError('');
      await api.viewCandidateResume(resumeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to view resume');
    }
  };

  const handleAddVersion = () => {
    if (versions.length >= MAX_VERSIONS) {
      setError(`Maximum ${MAX_VERSIONS} resume versions allowed.`);
      return;
    }
    setShowAddModal(true);
  };

  const handleModalFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file, newVersionLabel || undefined);
    }
    e.target.value = '';
  };

  const handleReplaceInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleReplaceFileSelect(file);
    }
    e.target.value = '';
  };

  const insightsHref = (tab?: string) => {
    const params = new URLSearchParams();
    if (activeVersionId) params.set('resumeId', activeVersionId);
    if (tab) params.set('tab', tab);
    const qs = params.toString();
    return qs ? `/candidate/resume/insights?${qs}` : '/candidate/resume/insights';
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border border-[#18181B] dark:border-[#FAFAFA] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">Loading resumes…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#18181B] dark:text-[#EDEDED]">
                Resume Manager
              </h1>
              <p className="text-sm text-[#71717A] dark:text-[#9F9F9F] mt-1">
                Manage your resume versions, check ATS compatibility, and optimize for job applications.
              </p>
            </div>
            {versions.length > 0 && versions.length < MAX_VERSIONS && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleAddVersion}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white shadow-sm transition-all"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Version
              </motion.button>
            )}
          </div>
        </motion.header>

        {/* Error Alert */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-800/40 flex items-start gap-3"
            >
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-rose-700 dark:text-rose-300 flex-1">{error}</p>
              <button type="button" onClick={() => setError('')} className="text-rose-500 hover:text-rose-700" aria-label="Dismiss">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success Alert */}
        <AnimatePresence>
          {success && !showSuccessInZone && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/40 flex items-center gap-3"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <p className="text-xs text-emerald-800 dark:text-emerald-300">Resume uploaded successfully.</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* No Resumes - Upload Zone */}
        {versions.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto"
          >
            <ResumeUploadZone
              onFileSelect={(file) => handleFileSelect(file)}
              openFileDialog={() => fileInputRef.current?.click()}
              isUploading={isUploading}
              uploadProgress={uploadProgress}
              success={showSuccessInZone}
              hasResume={false}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileInputChange}
              className="sr-only"
              aria-hidden
            />
            <div className="mt-8">
              <ResumeTips />
            </div>
          </motion.div>
        ) : (
          <>
            {/* ATS Health Overview Ribbon */}
            <div className="mb-6">
              <ATSHealthRibbon
                score={insights?.match_score}
                keywordCoverage={insights?.keyword_coverage}
                formattingHealth={insights?.formatting_health}
                activeVersionLabel={
                  activeResume?.version_label ||
                  (activeResume ? `Version ${activeResume.version_number}` : 'Version 1')
                }
                isPrimary={activeResume?.is_primary}
              />
            </div>

            {/* Version Tabs */}
            <ResumeVersionTabs
              versions={versions}
              activeVersionId={activeVersionId}
              onSelect={setActiveVersionId}
              onAddVersion={handleAddVersion}
              onSetPrimary={handleSetPrimary}
              onRename={handleRename}
              onDelete={handleDelete}
              maxVersions={MAX_VERSIONS}
            />

            {/* Low Resume Confidence Warning */}
            {activeResume?.low_resume_confidence && (
              <div className="mb-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 flex items-start gap-3">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 dark:text-amber-200">
                  <p className="font-semibold">Low resume confidence detected</p>
                  <p className="text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                    {(activeResume.confidence_warnings && activeResume.confidence_warnings.length > 0)
                      ? activeResume.confidence_warnings.join(' ')
                      : 'This document may not be formatted as a standard resume or CV. Please verify you uploaded the right file.'}
                  </p>
                </div>
              </div>
            )}

            {/* Main Content Layout: Balanced Two-Row Architecture */}
            <div className="space-y-6 lg:space-y-8">
              {/* Row 1: Active Resume Document & Percentile Cohort Standing */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                <div className="lg:col-span-7 flex">
                  {activeResume && (
                    <ResumeFileCard
                      resume={{
                        id: activeResume.id,
                        file_name: activeResume.file_name,
                        file_size: activeResume.file_size,
                        created_at: activeResume.created_at,
                        updated_at: activeResume.updated_at,
                        is_parsed: activeResume.is_parsed,
                        low_resume_confidence: activeResume.low_resume_confidence,
                        confidence_warnings: activeResume.confidence_warnings,
                        layout_metadata: activeResume.layout_metadata,
                      }}
                      isPrimary={activeResume.is_primary}
                      onView={() => {
                        if (activeResume.id) {
                          handleViewResume(activeResume.id);
                        }
                      }}
                      onReplace={() => {
                        replaceFileInputRef.current?.click();
                      }}
                      onSetPrimary={() => {
                        if (activeResume.id) {
                          handleSetPrimary(activeResume.id);
                        }
                      }}
                      onDelete={() => {
                        if (activeResume.id) {
                          handleDelete(activeResume.id);
                        }
                      }}
                      className="w-full"
                    />
                  )}
                </div>

                <div className="lg:col-span-5 flex">
                  <PercentileRankBadge
                    resumeId={activeVersionId || undefined}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Row 2: ATS Intelligence Studio Gateway & Best Practice Guidelines */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                <div className="lg:col-span-7 flex">
                  <div className="w-full rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 sm:p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
                            <ShieldCheck className="h-4 w-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">
                              ATS Intelligence Studio
                            </h3>
                            <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
                              Role-specific match analysis, keyword gap extraction & AI bullet optimization
                            </p>
                          </div>
                        </div>
                        <Link
                          href={insightsHref()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#18181B] dark:text-white hover:underline"
                        >
                          <span>Open Studio</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-3 pt-4 border-t border-[#E5E7EB] dark:border-[#363636]">
                        <Link
                          href={insightsHref('job-match')}
                          className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors group block text-left"
                        >
                          <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white mb-2">
                            <Target className="h-3.5 w-3.5" />
                          </div>
                          <p className="text-xs font-semibold text-[#18181B] dark:text-white group-hover:underline">
                            Role Compatibility
                          </p>
                          <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
                            Compare against live open positions
                          </p>
                        </Link>

                        <Link
                          href={insightsHref('optimize')}
                          className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors group block text-left"
                        >
                          <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white mb-2">
                            <Sparkles className="h-3.5 w-3.5" />
                          </div>
                          <p className="text-xs font-semibold text-[#18181B] dark:text-white group-hover:underline">
                            STAR Optimizer
                          </p>
                          <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
                            Iteratively enhance bullet impact
                          </p>
                        </Link>

                        <Link
                          href={insightsHref('overview')}
                          className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors group block text-left"
                        >
                          <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white mb-2">
                            <ShieldCheck className="h-3.5 w-3.5" />
                          </div>
                          <p className="text-xs font-semibold text-[#18181B] dark:text-white group-hover:underline">
                            Score Breakdown
                          </p>
                          <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
                            Detailed parsing health & metrics
                          </p>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 flex">
                  <ResumeTips className="w-full" />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-hidden
      />
      <input
        ref={replaceFileInputRef}
        type="file"
        accept=".pdf,.docx"
        onChange={handleReplaceInputChange}
        className="sr-only"
        aria-hidden
      />

      {/* Add Version Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-[#262626] rounded-2xl shadow-2xl border border-[#E5E7EB] dark:border-[#363636] overflow-hidden"
            >
              <div className="p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-serif text-lg font-normal text-[#18181B] dark:text-[#EDEDED]">
                      Add Resume Version
                    </h2>
                    <p className="font-mono text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
                      VERSION {versions.length + 1} OF {MAX_VERSIONS}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-1.5">
                      Version Label (Optional)
                    </label>
                    <input
                      type="text"
                      value={newVersionLabel}
                      onChange={(e) => setNewVersionLabel(e.target.value)}
                      placeholder="e.g. Distributed Systems / Full-Stack"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA]"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="flex-1 px-4 py-2.5 rounded-xl text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-[#E5E7EB] dark:border-[#363636] hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleModalFileSelect}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white shadow-sm transition-all"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Choose File
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Resume Version Confirmation Modal */}
      <AnimatePresence>
        {deleteTargetId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => !isDeleting && setDeleteTargetId(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white dark:bg-[#262626] rounded-2xl shadow-2xl border border-[#E5E7EB] dark:border-[#363636] p-6"
            >
              <h2 className="font-serif text-lg text-[#18181B] dark:text-[#EDEDED] mb-1.5">
                Delete Resume Version?
              </h2>
              <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-5 leading-relaxed">
                This will permanently remove the uploaded document and its parsed ATS insights.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTargetId(null)}
                  className="flex-1 px-4 py-2 rounded-xl text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636] hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-2 rounded-xl text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 transition-colors"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
