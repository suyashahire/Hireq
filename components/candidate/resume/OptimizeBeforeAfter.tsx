'use client';

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Copy,
  Check,
  Loader2,
  ArrowRight,
  FileText,
  Wand2,
  ChevronDown,
  Plus,
  RefreshCw,
  Target,
  TrendingUp,
  Layers,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import { optimizeResumeWithAI, transformBulletWithAI, OptimizeChange } from '@/lib/api';

interface OptimizeBeforeAfterProps {
  resumeId?: string;
}

const CHANGE_TYPE_STYLES: Record<string, { bg: string; icon: React.ElementType; label: string }> = {
  added_keywords: {
    bg: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/40',
    icon: Plus,
    label: 'Skills Added',
  },
  generated: {
    bg: 'bg-[#F4F4F5] text-[#18181B] dark:bg-[#18181B] dark:text-[#EDEDED] border border-[#E5E7EB] dark:border-[#363636]',
    icon: Sparkles,
    label: 'Generated',
  },
  enhanced: {
    bg: 'bg-[#F4F4F5] text-[#18181B] dark:bg-[#18181B] dark:text-[#EDEDED] border border-[#E5E7EB] dark:border-[#363636]',
    icon: Wand2,
    label: 'Enhanced',
  },
  formatting: {
    bg: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/40',
    icon: FileText,
    label: 'Formatting',
  },
  suggestion: {
    bg: 'bg-[#F4F4F5] text-[#71717A] dark:bg-[#18181B] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636]',
    icon: ArrowRight,
    label: 'Suggestion',
  },
  instruction: {
    bg: 'bg-[#F4F4F5] text-[#18181B] dark:bg-[#18181B] dark:text-[#EDEDED] border border-[#E5E7EB] dark:border-[#363636]',
    icon: Wand2,
    label: 'Custom',
  },
};

const PROMPT_PRESETS = [
  {
    label: 'Quantify with Metrics',
    prompt: 'Quantify accomplishments with concrete percentages, latency reductions, revenue scale, or team impact.',
  },
  {
    label: 'Technical Leadership',
    prompt: 'Emphasize architectural decision-making, cross-squad technical mentorship, and high-impact system designs.',
  },
  {
    label: 'Scale & High-Throughput',
    prompt: 'Highlight distributed system architectures, high concurrency resilience, and sub-100ms p99 latency guarantees.',
  },
  {
    label: 'Senior & Staff Scope',
    prompt: 'Elevate bullet points from tactical task execution to organizational strategy, reliability, and business velocity.',
  },
  {
    label: 'Active Executive Verbs',
    prompt: 'Replace passive language with strong action verbs like Architected, Spearheaded, Engineered, and Orchestrated.',
  },
];

const STAR_EXEMPLARS = [
  {
    original: 'Worked on payment microservice and fixed bugs',
    strategy: 'metrics',
    optimized: 'Architected high-throughput payment microservice in Go, processing $4.2M daily GMV while decreasing p99 transaction latency by 38%.',
  },
  {
    original: 'Helped with cloud migration to AWS',
    strategy: 'scale',
    optimized: 'Spearheaded zero-downtime migration of 28 services to AWS EKS, reducing monthly infrastructure spend by $34,000 (26%).',
  },
  {
    original: 'Built frontend UI components and resolved bugs',
    strategy: 'leadership',
    optimized: 'Re-engineered design system component library in Next.js/TypeScript, improving Largest Contentful Paint (LCP) by 42% across 2.4M monthly visitors.',
  },
];

type STARStrategy = 'metrics' | 'leadership' | 'scale';

export default function OptimizeBeforeAfter({ resumeId }: OptimizeBeforeAfterProps) {
  // Full resume optimizer state
  const [optimizing, setOptimizing] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [showInstructions, setShowInstructions] = useState(false);
  const [originalText, setOriginalText] = useState<string | null>(null);
  const [improvedText, setImprovedText] = useState<string | null>(null);
  const [changes, setChanges] = useState<OptimizeChange[]>([]);
  const [skillsAdded, setSkillsAdded] = useState<string[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [copiedFull, setCopiedFull] = useState(false);
  const [activeTab, setActiveTab] = useState<'side-by-side' | 'changes' | 'text'>('side-by-side');
  const [error, setError] = useState<string | null>(null);

  // Single bullet point transformer state
  const [bulletInput, setBulletInput] = useState('');
  const [bulletStrategy, setBulletStrategy] = useState<STARStrategy>('metrics');
  const [transformedBullet, setTransformedBullet] = useState<string | null>(null);
  const [bulletError, setBulletError] = useState<string | null>(null);
  const [copiedBullet, setCopiedBullet] = useState(false);
  const [transformingBullet, setTransformingBullet] = useState(false);

  // Reset full-resume optimization results when switching resume versions
  useEffect(() => {
    setOriginalText(null);
    setImprovedText(null);
    setChanges([]);
    setSkillsAdded([]);
    setSummary(null);
    setError(null);
  }, [resumeId]);

  const handleApplyPreset = (presetPrompt: string) => {
    setShowInstructions(true);
    setInstructions((prev) => {
      if (!prev.trim()) return presetPrompt;
      if (prev.includes(presetPrompt)) return prev;
      return `${prev.trim()} ${presetPrompt}`;
    });
  };

  const handleOptimize = useCallback(async () => {
    if (!resumeId) return;
    setOptimizing(true);
    setError(null);
    try {
      const data = await optimizeResumeWithAI(resumeId, instructions || undefined);
      setOriginalText(data.original_text || null);
      setImprovedText(data.improved_text || null);
      setChanges(data.changes || []);
      setSkillsAdded(data.skills_added || []);
      setSummary(data.summary || null);
      setActiveTab('side-by-side');
    } catch {
      setError('Unable to optimize resume content at this moment. Please try again.');
    } finally {
      setOptimizing(false);
    }
  }, [resumeId, instructions]);

  const handleCopyFull = useCallback(async () => {
    if (!improvedText) return;
    try {
      await navigator.clipboard.writeText(improvedText);
      setCopiedFull(true);
      setTimeout(() => setCopiedFull(false), 2000);
    } catch {
      // Clipboard fallback
    }
  }, [improvedText]);

  const handleTransformSingleBullet = async () => {
    const text = bulletInput.trim();
    if (!text) return;
    setTransformingBullet(true);
    setBulletError(null);
    setTransformedBullet(null);
    try {
      const res = await transformBulletWithAI(text, bulletStrategy);
      setTransformedBullet(res.transformed_bullet);
    } catch (err: unknown) {
      setBulletError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to transform bullet point right now. Please try again.'
      );
    } finally {
      setTransformingBullet(false);
    }
  };

  const handleCopyBullet = useCallback(async () => {
    if (!transformedBullet) return;
    try {
      await navigator.clipboard.writeText(transformedBullet);
      setCopiedBullet(true);
      setTimeout(() => setCopiedBullet(false), 2000);
    } catch {
      // Clipboard fallback
    }
  }, [transformedBullet]);

  return (
    <div className="space-y-6">
      {/* 1. Interactive STAR Bullet Transformer */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-6"
      >
        <div className="flex items-start justify-between pb-4 border-b border-[#E5E7EB] dark:border-[#363636] mb-5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
                Interactive STAR Bullet Transformer
              </h3>
              <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
                Convert simple bullet points into high-impact Situation-Task-Action-Result statements
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-800/40">
            Instant Studio
          </span>
        </div>

        {/* Input area */}
        <div className="space-y-3">
          <div className="relative">
            <textarea
              value={bulletInput}
              onChange={(e) => setBulletInput(e.target.value)}
              placeholder="e.g. 'Worked on payment microservice and fixed bugs in production'..."
              rows={2}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors resize-none"
            />
          </div>

          {/* Strategy buttons and sample prompts */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mr-1">Focus:</span>
              {[
                { id: 'metrics', label: 'Quantified Metrics', icon: TrendingUp },
                { id: 'leadership', label: 'Technical Leadership', icon: Target },
                { id: 'scale', label: 'High-Throughput Scale', icon: Layers },
              ].map((s) => {
                const Icon = s.icon;
                const isSelected = bulletStrategy === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setBulletStrategy(s.id as STARStrategy)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono transition-colors ${
                      isSelected
                        ? 'bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B]'
                        : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-[#E5E7EB] dark:border-[#363636]'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {s.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleTransformSingleBullet}
              disabled={!bulletInput.trim() || transformingBullet}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white transition-all disabled:opacity-50 shadow-sm"
            >
              {transformingBullet ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Transforming…
                </>
              ) : (
                <>
                  <Wand2 className="h-3.5 w-3.5" />
                  Transform to STAR
                </>
              )}
            </button>
          </div>

          {/* Quick example clickers */}
          <div className="flex items-center gap-2 pt-1 flex-wrap">
            <span className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">Try sample:</span>
            {STAR_EXEMPLARS.map((ex, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setBulletInput(ex.original);
                  setBulletStrategy(ex.strategy as STARStrategy);
                  setBulletError(null);
                  setTransformedBullet(ex.optimized);
                }}
                className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] underline underline-offset-2 decoration-[#E5E7EB] dark:decoration-[#27272A] transition-colors"
              >
                &ldquo;{ex.original}&rdquo;
              </button>
            ))}
          </div>

          {bulletError && (
            <div className="mt-3 p-3 rounded-xl border border-rose-200 dark:border-rose-800/50 bg-rose-50/70 dark:bg-rose-950/20 text-xs text-rose-700 dark:text-rose-300">
              {bulletError}
            </div>
          )}

          {/* Result card */}
          <AnimatePresence>
            {transformedBullet && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="mt-4 p-4 rounded-xl border border-emerald-200/60 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/20"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-medium">
                      High-Impact STAR Statement
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-3 w-3" />
                      ATS Optimized
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyBullet}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40 border border-emerald-200/60 dark:border-emerald-800/50 transition-colors"
                  >
                    {copiedBullet ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        COPIED
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        COPY BULLET
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-[#18181B] dark:text-[#EDEDED] leading-relaxed font-sans font-medium">
                  &ldquo;{transformedBullet}&rdquo;
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* 2. Full Resume AI Optimizer */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-6"
      >
        <div className="flex items-start justify-between pb-4 border-b border-[#E5E7EB] dark:border-[#363636] mb-5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
                Full Resume AI Optimizer
              </h3>
              <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
                Elevate your complete resume with target keywords, metric quantification, and recruiter clarity
              </p>
            </div>
          </div>
        </div>

        {/* Preset Instruction Chips */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED]">
              Optimization Focus Presets
            </label>
            <span className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
              Click to customize instructions
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PROMPT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleApplyPreset(preset.prompt)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-[#F8F9FD] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-[#E5E7EB] dark:border-[#363636] hover:border-[#18181B]/40 dark:hover:border-[#FAFAFA]/40 transition-colors"
              >
                <Plus className="h-3 w-3 text-[#71717A] dark:text-[#9F9F9F]" />
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Instructions Accordion */}
        <div className="mb-5">
          <button
            type="button"
            onClick={() => setShowInstructions(!showInstructions)}
            className="inline-flex items-center gap-1.5 text-xs text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
          >
            <ChevronDown
              className={`h-3 w-3 transition-transform ${showInstructions ? 'rotate-180' : ''}`}
            />
            {showInstructions ? 'Hide instructions' : 'Custom optimization instructions (optional)'}
          </button>
          <AnimatePresence>
            {showInstructions && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. 'Target Principal Distributed Systems Engineer roles. Emphasize multi-region Cassandra scaling and p99 latency guarantees'..."
                  rows={3}
                  className="mt-2.5 w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] resize-none"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Run Button */}
        <button
          type="button"
          onClick={handleOptimize}
          disabled={optimizing || !resumeId}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white transition-all shadow-sm disabled:opacity-50"
        >
          {optimizing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing resume structure & optimizing bullets…
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" />
              {improvedText ? 'Re-optimize with New Instructions' : 'Optimize Resume with AI'}
            </>
          )}
        </button>

        {error && (
          <p className="mt-3 text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>
        )}

        {/* Optimization Output */}
        <AnimatePresence>
          {improvedText && !optimizing && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="mt-6 pt-6 border-t border-[#E5E7EB] dark:border-[#363636] space-y-4"
            >
              {/* Executive Summary */}
              {summary && (
                <div className="p-4 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#18181B] dark:text-[#EDEDED]" />
                    <span className="text-xs font-semibold text-[#18181B] dark:text-[#EDEDED]">
                      Optimization Summary
                    </span>
                  </div>
                  <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] leading-relaxed">
                    {summary}
                  </p>
                </div>
              )}

              {/* Added Skills */}
              {skillsAdded.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED]">
                      Surfaced Technical Keywords ({skillsAdded.length})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {skillsAdded.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-mono bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/40"
                      >
                        <Plus className="h-3 w-3" />
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* View Selector Tabs */}
              <div className="flex gap-1 p-1 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                {[
                  { id: 'side-by-side', label: 'SIDE-BY-SIDE COMPARISON' },
                  { id: 'changes', label: `KEY ENHANCEMENTS (${changes.length})` },
                  { id: 'text', label: 'OPTIMIZED TEXT' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                      activeTab === tab.id
                        ? 'bg-white dark:bg-[#262626] text-[#18181B] dark:text-[#EDEDED] shadow-sm border border-[#E5E7EB] dark:border-[#363636]'
                        : 'text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Content Panel */}
              <div className="rounded-xl border border-[#E5E7EB] dark:border-[#363636] overflow-hidden bg-[#F8F9FD]/40 dark:bg-[#18181B]/40">
                {/* 1. Side-by-side view */}
                {activeTab === 'side-by-side' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E5E7EB] dark:divide-[#27272A]">
                    {/* Left: Original */}
                    <div className="p-4 flex flex-col">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E5E7EB] dark:border-[#363636]">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                          ORIGINAL RESUME
                        </span>
                        <span className="text-[10px] text-[#71717A] dark:text-[#9F9F9F]">
                          Source Text
                        </span>
                      </div>
                      <div className="max-h-80 overflow-y-auto pr-1">
                        <pre className="text-xs text-[#71717A] dark:text-[#9F9F9F] whitespace-pre-wrap font-sans leading-relaxed">
                          {originalText || 'Original text unavailable.'}
                        </pre>
                      </div>
                    </div>

                    {/* Right: Optimized */}
                    <div className="p-4 flex flex-col bg-white/70 dark:bg-[#262626]/70">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E5E7EB] dark:border-[#363636]">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
                          OPTIMIZED RESUME (STAR IMPACT)
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyFull}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-mono text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-[#E5E7EB] dark:border-[#363636] transition-colors"
                        >
                          {copiedFull ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              COPIED
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              COPY
                            </>
                          )}
                        </button>
                      </div>
                      <div className="max-h-80 overflow-y-auto pr-1">
                        <pre className="text-xs text-[#18181B] dark:text-[#EDEDED] whitespace-pre-wrap font-sans leading-relaxed">
                          {improvedText}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Key Enhancements log */}
                {activeTab === 'changes' && (
                  <div className="p-4 space-y-2 max-h-80 overflow-y-auto">
                    {changes.length === 0 ? (
                      <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
                        All resume sections meet rigorous ATS standards. No structural issues found.
                      </p>
                    ) : (
                      changes.map((change, i) => {
                        const style =
                          CHANGE_TYPE_STYLES[change.type] || CHANGE_TYPE_STYLES.suggestion;
                        const Icon = style.icon;
                        return (
                          <div
                            key={i}
                            className="flex items-start gap-3 p-3 rounded-xl bg-white dark:bg-[#262626] border border-[#E5E7EB] dark:border-[#363636]"
                          >
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium ${style.bg} flex-shrink-0 mt-0.5`}
                            >
                              <Icon className="h-2.5 w-2.5" />
                              {change.section}
                            </span>
                            <span className="text-xs text-[#18181B] dark:text-[#EDEDED] leading-relaxed">
                              {change.detail}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* 3. Text Only */}
                {activeTab === 'text' && (
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#E5E7EB] dark:border-[#363636]">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        FULL OPTIMIZED OUTPUT
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyFull}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] hover:opacity-90 transition-opacity"
                      >
                        {copiedFull ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            COPIED TO CLIPBOARD
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            COPY FULL RESUME
                          </>
                        )}
                      </button>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      <pre className="text-xs text-[#18181B] dark:text-[#EDEDED] whitespace-pre-wrap font-sans leading-relaxed">
                        {improvedText}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
