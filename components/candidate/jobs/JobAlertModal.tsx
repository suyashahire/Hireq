'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Bell,
  Sparkles,
  Plus,
  Trash2,
  Check,
  Loader2,
  Search,
  Layers,
} from 'lucide-react';
import {
  getJobAlerts,
  createJobAlert,
  updateJobAlert,
  deleteJobAlert,
  previewJobAlert,
  testJobAlert,
  type JobAlertItem,
  type JobAlertPreviewItem,
} from '@/lib/api';

interface JobAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidateSkills?: string[];
  onAlertCreated?: (alert: JobAlertItem) => void;
}

const TRACK_OPTIONS = [
  { id: 'india', label: '🇮🇳 India Tech', desc: 'Bengaluru, Hyderabad, NCR, Pune' },
  { id: 'remote', label: '🌍 Worldwide Remote', desc: 'Global USD/EUR, work anywhere' },
  { id: 'freelance', label: '⚡ Freelance & Gigs', desc: 'Direct founder contracts & gigs' },
];

const MATCH_THRESHOLD_OPTIONS = [
  { value: 70, label: '70% Match', desc: 'Broad discovery' },
  { value: 80, label: '80% Match', desc: 'Recommended balance' },
  { value: 90, label: '90% Match', desc: 'Strict compatibility' },
];

const PRESET_ROLES = [
  'Full Stack Engineer',
  'Senior Backend (Python / Go)',
  'Frontend / React Specialist',
  'AI / ML Infrastructure',
  'DevOps & Cloud Engineer',
  'Worldwide Remote Roles',
];

export default function JobAlertModal({
  isOpen,
  onClose,
  candidateSkills = [],
  onAlertCreated,
}: JobAlertModalProps) {
  const [activeTab, setActiveTab] = useState<'create' | 'manage'>('create');
  const [alerts, setAlerts] = useState<JobAlertItem[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [selectedTracks, setSelectedTracks] = useState<string[]>(['india', 'remote']);
  const [minMatchScore, setMinMatchScore] = useState<number>(80);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState('');

  // Preview & saving state
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [previewResults, setPreviewResults] = useState<{
    total: number;
    jobs: JobAlertPreviewItem[];
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const seededOnOpenRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load existing alerts
  const loadAlerts = async () => {
    try {
      setLoadingAlerts(true);
      const data = await getJobAlerts();
      setAlerts(data);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load job alerts');
    } finally {
      setLoadingAlerts(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      seededOnOpenRef.current = false;
      setErrorMessage(null);
      return;
    }
    loadAlerts();
    if (!seededOnOpenRef.current && candidateSkills.length > 0) {
      seededOnOpenRef.current = true;
      setKeywords((prev) => (prev.length === 0 ? candidateSkills.slice(0, 4) : prev));
    }
  }, [isOpen, candidateSkills]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  // Track toggle helper
  const toggleTrack = (trackId: string) => {
    if (selectedTracks.includes(trackId)) {
      if (selectedTracks.length > 1) {
        setSelectedTracks(selectedTracks.filter((t) => t !== trackId));
      }
    } else {
      setSelectedTracks([...selectedTracks, trackId]);
    }
  };

  // Keyword tags management
  const addKeyword = (tag: string) => {
    const clean = tag.trim().replace(/^,+|,+$/g, '');
    if (clean && !keywords.some((k) => k.toLowerCase() === clean.toLowerCase())) {
      setKeywords([...keywords, clean]);
    }
    setKeywordInput('');
  };

  const removeKeyword = (tag: string) => {
    setKeywords(keywords.filter((k) => k !== tag));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addKeyword(keywordInput);
    }
  };

  // Live preview test
  const handlePreviewTest = async () => {
    setErrorMessage(null);
    setIsPreviewing(true);
    try {
      const result = await previewJobAlert({
        title: title.trim() || 'Role Criteria',
        keywords,
        tracks: selectedTracks,
        min_match_score: minMatchScore,
      });
      setPreviewResults({
        total: result.total_matching_jobs,
        jobs: result.preview_jobs,
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to preview matching jobs');
    } finally {
      setIsPreviewing(false);
    }
  };

  // Save new alert
  const handleSaveAlert = async () => {
    if (!title.trim()) {
      setErrorMessage('Please give your alert a role or focus title');
      return;
    }
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const newAlert = await createJobAlert({
        title: title.trim(),
        keywords,
        tracks: selectedTracks,
        min_match_score: minMatchScore,
        is_active: true,
      });
      setSaveSuccess(true);
      if (onAlertCreated) onAlertCreated(newAlert);
      await loadAlerts();
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        setSaveSuccess(false);
        setActiveTab('manage');
        setTitle('');
      }, 800);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create job alert');
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle active alert
  const handleToggleAlert = async (alert: JobAlertItem) => {
    setErrorMessage(null);
    try {
      const updated = await updateJobAlert(alert.id, {
        is_active: !alert.is_active,
      });
      setAlerts(alerts.map((a) => (a.id === alert.id ? updated : a)));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update alert status');
    }
  };

  // Test existing alert
  const handleTestExisting = async (alertId: string) => {
    setErrorMessage(null);
    try {
      const result = await testJobAlert(alertId);
      setAlerts(
        alerts.map((a) =>
          a.id === alertId ? { ...a, matches_count: result.total_matching_jobs } : a
        )
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to scan alert matches');
    }
  };

  // Delete alert
  const handleDeleteAlert = async (alertId: string) => {
    setErrorMessage(null);
    try {
      await deleteJobAlert(alertId);
      setAlerts(alerts.filter((a) => a.id !== alertId));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to delete job alert');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-alert-modal-title"
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-2xl bg-white dark:bg-[#262626] rounded-2xl border border-[#E5E7EB] dark:border-[#363636] shadow-2xl overflow-hidden my-8"
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-[#E5E7EB] dark:border-[#363636] flex items-center justify-between bg-[#F8F9FA] dark:bg-[#161722]/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center shadow-xs">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h2 id="job-alert-modal-title" className="text-base sm:text-lg font-semibold text-[#18181B] dark:text-white flex items-center gap-2">
                  Candidate Job Alerts
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-mono">
                    Live Engine
                  </span>
                </h2>
                <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
                  Get in-app alerts whenever high-match roles matching your tracks are ingested.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close job alerts modal"
              className="p-1.5 rounded-lg text-[#71717A] hover:text-[#18181B] dark:text-[#9F9F9F] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#1F202B] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div role="tablist" aria-label="Job alert sections" className="px-6 pt-3 flex items-center gap-2 border-b border-[#E5E7EB] dark:border-[#363636]">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'create'}
              onClick={() => setActiveTab('create')}
              className={`pb-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'create'
                  ? 'border-[#18181B] dark:border-white text-[#18181B] dark:text-white font-semibold'
                  : 'border-transparent text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Create Alert
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'manage'}
              onClick={() => setActiveTab('manage')}
              className={`pb-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'manage'
                  ? 'border-[#18181B] dark:border-white text-[#18181B] dark:text-white font-semibold'
                  : 'border-transparent text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Active Subscriptions
              {alerts.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-[#F4F4F5] dark:bg-[#27272A] font-mono">
                  {alerts.length}
                </span>
              )}
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
            {activeTab === 'create' ? (
              <div className="space-y-5">
                {/* Alert Title */}
                <div>
                  <label htmlFor="alert-focus-title" className="block text-xs font-medium text-[#18181B] dark:text-white mb-1.5">
                    Alert Focus / Role Title
                  </label>
                  <input
                    id="alert-focus-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer (Python / FastAPI)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-xs text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:ring-1 focus:ring-[#18181B] dark:focus:ring-white"
                  />
                  {/* Preset Suggestions */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <span className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] self-center mr-1">
                      Quick ideas:
                    </span>
                    {PRESET_ROLES.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setTitle(role)}
                        className="text-[10px] px-2 py-0.5 rounded-lg border border-[#E5E7EB] dark:border-[#363636] bg-[#F9FAFB] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors font-mono"
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Ingestion Tracks */}
                <div>
                  <label className="block text-xs font-medium text-[#18181B] dark:text-white mb-1.5">
                    Ingestion Streams to Watch
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {TRACK_OPTIONS.map((opt) => {
                      const isSelected = selectedTracks.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleTrack(opt.id)}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'border-[#18181B] dark:border-white bg-[#F8F9FD] dark:bg-[#1C1E2A] shadow-xs'
                              : 'border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] hover:bg-[#F9FAFB] dark:hover:bg-[#1F202B]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold text-[#18181B] dark:text-white">
                              {opt.label}
                            </span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </div>
                          <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] leading-snug">
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Minimum ATS Match Threshold */}
                <div>
                  <label className="block text-xs font-medium text-[#18181B] dark:text-white mb-1.5">
                    Minimum ATS Semantic Match
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {MATCH_THRESHOLD_OPTIONS.map((thresh) => {
                      const isSelected = minMatchScore === thresh.value;
                      return (
                        <button
                          key={thresh.value}
                          type="button"
                          onClick={() => setMinMatchScore(thresh.value)}
                          className={`p-2.5 rounded-xl border text-center transition-all ${
                            isSelected
                              ? 'border-[#18181B] dark:border-white bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] font-semibold shadow-xs'
                              : 'border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white'
                          }`}
                        >
                          <div className="text-xs font-mono font-medium">{thresh.label}</div>
                          <div className={`text-[10px] ${isSelected ? 'opacity-80' : 'text-[#A1A1AA]'}`}>
                            {thresh.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Keywords & Technical Skills */}
                <div>
                  <label htmlFor="alert-keywords-input" className="block text-xs font-medium text-[#18181B] dark:text-white mb-1.5">
                    Skills & Technology Keywords
                  </label>
                  <div className="p-2 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {keywords.map((kw) => (
                        <span
                          key={kw}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-[#F4F4F5] dark:bg-[#27272A] text-[#18181B] dark:text-white border border-[#E5E7EB] dark:border-[#3F3F46]"
                        >
                          {kw}
                          <button
                            type="button"
                            aria-label={`Remove keyword ${kw}`}
                            onClick={() => removeKeyword(kw)}
                            className="hover:text-rose-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                      <input
                        id="alert-keywords-input"
                        type="text"
                        value={keywordInput}
                        onChange={(e) => setKeywordInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Add skill tag (press Enter)..."
                        className="flex-1 min-w-[140px] px-2 py-1 text-xs bg-transparent focus:outline-none text-[#18181B] dark:text-white placeholder-[#A1A1AA]"
                      />
                    </div>
                  </div>
                  {candidateSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2 items-center">
                      <span className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] mr-1">
                        From your profile:
                      </span>
                      {candidateSkills.slice(0, 6).map((skill) => {
                        const alreadyAdded = keywords.some((k) => k.toLowerCase() === skill.toLowerCase());
                        return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => addKeyword(skill)}
                          disabled={alreadyAdded}
                          className={`text-[10px] px-2 py-0.5 rounded-lg border font-mono transition-colors ${
                            alreadyAdded
                              ? 'opacity-40 cursor-not-allowed bg-transparent border-transparent text-[#71717A]'
                              : 'border-[#E5E7EB] dark:border-[#363636] bg-[#F9FAFB] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] hover:bg-neutral-100 dark:hover:bg-neutral-800'
                          }`}
                        >
                          + {skill}
                        </button>
                      );})}
                    </div>
                  )}
                </div>

                {/* Error Banner */}
                {errorMessage && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-xs text-rose-700 dark:text-rose-400">
                    {errorMessage}
                  </div>
                )}

                {/* Live Preview Match Card */}
                {previewResults && (
                  <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 font-mono">
                        <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        Live Pool Match: {previewResults.total} roles qualify right now
                      </div>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono">
                        Live active catalog
                      </span>
                    </div>

                    {previewResults.jobs.length > 0 && (
                      <div className="space-y-1.5">
                        {previewResults.jobs.slice(0, 3).map((pj) => (
                          <div
                            key={pj.id}
                            className="p-2 rounded-lg bg-white/80 dark:bg-[#18181B]/80 border border-emerald-100 dark:border-emerald-900/50 flex items-center justify-between text-xs"
                          >
                            <div className="min-w-0 pr-2">
                              <p className="font-medium text-[#18181B] dark:text-white truncate">
                                {pj.title}
                              </p>
                              <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] truncate">
                                {pj.company || 'Top Company'} • {pj.location || 'Remote'}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 flex-shrink-0">
                              {pj.estimated_match}% Match
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Footer Controls */}
                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#E5E7EB] dark:border-[#363636]">
                  <button
                    type="button"
                    onClick={handlePreviewTest}
                    disabled={isPreviewing}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    {isPreviewing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    Test Criteria on Active Pool
                  </button>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAlert}
                      disabled={isSaving}
                      className="flex-1 sm:flex-initial px-5 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {isSaving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : saveSuccess ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Bell className="w-3.5 h-3.5" />
                      )}
                      {saveSuccess ? 'Alert Saved!' : 'Activate Alert'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Manage Subscriptions Tab */
              <div className="space-y-4">
                {errorMessage && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-xs text-rose-700 dark:text-rose-400">
                    {errorMessage}
                  </div>
                )}
                {loadingAlerts ? (
                  <div className="py-12 flex flex-col items-center justify-center text-xs text-[#71717A] dark:text-[#9F9F9F]">
                    <Loader2 className="w-6 h-6 animate-spin mb-2" />
                    Loading your subscriptions…
                  </div>
                ) : alerts.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#F4F4F5] dark:bg-[#18181B] flex items-center justify-center mx-auto text-[#71717A] dark:text-[#9F9F9F]">
                      <Bell className="w-6 h-6 opacity-60" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">
                        No Active Job Alerts
                      </h3>
                      <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mt-1 max-w-sm mx-auto">
                        Create an alert subscription to receive notifications whenever top India Tech, Worldwide Remote, or Freelance roles match your target skills.
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab('create')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create Your First Alert
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {alerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] shadow-xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-semibold text-[#18181B] dark:text-white truncate">
                                {alert.title}
                              </h4>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-medium ${
                                  alert.is_active
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                }`}
                              >
                                {alert.is_active ? 'Active' : 'Paused'}
                              </span>
                            </div>

                            {/* Tracks and Min Match badges */}
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-neutral-100 dark:bg-neutral-800 text-[#18181B] dark:text-neutral-200">
                                {alert.min_match_score}%+ Match
                              </span>
                              {alert.tracks?.map((tr) => (
                                <span
                                  key={tr}
                                  className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-[#F4F4F5] dark:bg-[#27272A] text-[#71717A] dark:text-[#9F9F9F]"
                                >
                                  {tr === 'india'
                                    ? '🇮🇳 India Tech'
                                    : tr === 'remote'
                                    ? '🌍 Worldwide Remote'
                                    : '⚡ Freelance'}
                                </span>
                              ))}
                              {alert.keywords?.slice(0, 3).map((kw) => (
                                <span
                                  key={kw}
                                  className="px-2 py-0.5 rounded-md text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F] border border-dashed border-[#E5E7EB] dark:border-[#363636]"
                                >
                                  #{kw}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Action Switch & Delete */}
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleAlert(alert)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors ${
                                alert.is_active
                                  ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                                  : 'border border-[#E5E7EB] dark:border-[#363636] text-[#71717A] dark:text-[#9F9F9F]'
                              }`}
                            >
                              {alert.is_active ? 'Pause' : 'Resume'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete alert ${alert.title}`}
                              onClick={() => handleDeleteAlert(alert.id)}
                              className="p-1.5 rounded-lg text-[#71717A] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Matches Telemetry */}
                        <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#363636] flex items-center justify-between text-[11px] text-[#71717A] dark:text-[#9F9F9F] font-mono">
                          <span>
                            {alert.matches_count} matching positions in live catalog
                          </span>
                          <button
                            type="button"
                            onClick={() => handleTestExisting(alert.id)}
                            className="hover:text-[#18181B] dark:hover:text-white underline inline-flex items-center gap-1"
                          >
                            Scan now
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>
  );
}
