'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp,
  DollarSign,
  Award,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  PlusCircle,
  HelpCircle,
  BarChart2,
  Briefcase,
} from 'lucide-react';
import { JobDescriptionResponse } from '@/lib/api';

interface MarketSalaryBenchmarkCardProps {
  candidateSkills?: string[];
  targetRole?: string;
  openJobs?: JobDescriptionResponse[];
  className?: string;
}

interface SkillDemandItem {
  name: string;
  demandPercentage: number;
  candidateHas: boolean;
  salaryUplift?: string;
  category: 'core' | 'high_growth' | 'recommended';
}

export default function MarketSalaryBenchmarkCard({
  candidateSkills = [],
  targetRole = 'Software Engineer',
  openJobs = [],
  className = '',
}: MarketSalaryBenchmarkCardProps) {
  const [activeTab, setActiveTab] = useState<'salary' | 'skills'>('salary');

  // Normalize candidate skill set for matching
  const candidateSkillSet = useMemo(() => {
    return new Set(candidateSkills.map((s) => s.toLowerCase().trim()));
  }, [candidateSkills]);

  // Derive top skills dynamically from live open jobs (with clean fallback if none loaded)
  const marketSkills: SkillDemandItem[] = useMemo(() => {
    const counts = new Map<string, { display: string; count: number }>();
    openJobs.forEach((job) => {
      const jobSkills = (job.required_skills && job.required_skills.length > 0
        ? job.required_skills
        : (job as any).skills) || [];
      const seenInJob = new Set<string>();
      jobSkills.forEach((s: string) => {
        const clean = (s || '').trim();
        const key = clean.toLowerCase();
        if (!clean || seenInJob.has(key)) return;
        seenInJob.add(key);
        const prev = counts.get(key);
        counts.set(key, { display: prev?.display || clean, count: (prev?.count || 0) + 1 });
      });
    });

    if (counts.size > 0 && openJobs.length > 0) {
      return Array.from(counts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 9)
        .map((item) => {
          const pct = Math.min(98, Math.max(12, Math.round((item.count / openJobs.length) * 100)));
          const lower = item.display.toLowerCase();
          const has =
            candidateSkillSet.has(lower) ||
            Array.from(candidateSkillSet).some((u) => lower.includes(u) || u.includes(lower));
          return {
            name: item.display,
            demandPercentage: pct,
            candidateHas: has,
            category: pct >= 50 ? 'core' : 'recommended',
          };
        });
    }

    const defaultMarketList: SkillDemandItem[] = [
      { name: 'TypeScript', demandPercentage: 94, candidateHas: false, category: 'core' },
      { name: 'React', demandPercentage: 91, candidateHas: false, category: 'core' },
      { name: 'Next.js', demandPercentage: 86, candidateHas: false, category: 'core' },
      { name: 'Node.js', demandPercentage: 82, candidateHas: false, category: 'core' },
      { name: 'Python', demandPercentage: 88, candidateHas: false, category: 'high_growth' },
      { name: 'PostgreSQL', demandPercentage: 79, candidateHas: false, category: 'core' },
    ];

    return defaultMarketList.map((item) => {
      const has =
        candidateSkillSet.has(item.name.toLowerCase()) ||
        Array.from(candidateSkillSet).some(
          (u) => item.name.toLowerCase().includes(u) || u.includes(item.name.toLowerCase())
        );
      return { ...item, candidateHas: has };
    });
  }, [candidateSkillSet, openJobs]);

  const matchedCount = marketSkills.filter((s) => s.candidateHas).length;
  const matchRatio = marketSkills.length > 0 ? Math.round((matchedCount / marketSkills.length) * 100) : 0;

  // Derive compensation bands from real open job salaries when USD figures are available
  const salaryBands = useMemo(() => {
    const midpoints: number[] = [];
    openJobs.forEach((job) => {
      const raw = job.salary_range || '';
      const usdMatches = Array.from(raw.matchAll(/\$\s?(\d+(?:\.\d+)?)\s*([kKmM]?)/g));
      if (usdMatches.length > 0) {
        const nums = usdMatches
          .map((m) => {
            const val = parseFloat(m[1]);
            const suffix = m[2].toLowerCase();
            return suffix === 'k' ? val * 1000 : suffix === 'm' ? val * 1_000_000 : val;
          })
          .filter((n) => n >= 20_000 && n <= 1_000_000);
        if (nums.length > 0) {
          midpoints.push(nums.reduce((a, b) => a + b, 0) / nums.length);
        }
      }
    });

    if (midpoints.length >= 3) {
      midpoints.sort((a, b) => a - b);
      const q = (p: number) => midpoints[Math.min(midpoints.length - 1, Math.floor(p * midpoints.length))];
      const fmt = (n: number) => `$${Math.round(n / 1000) * 1000}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return {
        p25: fmt(q(0.25)),
        p50: fmt(q(0.5)),
        p75: fmt(q(0.75)),
        p90: fmt(q(0.9)),
        isLiveSample: true,
        sampleRolesCount: midpoints.length,
      };
    }

    return {
      p25: '$90,000',
      p50: '$120,000',
      p75: '$145,000',
      p90: '$175,000',
      isLiveSample: false,
      sampleRolesCount: openJobs.length,
    };
  }, [openJobs]);

  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs overflow-hidden flex flex-col justify-between ${className}`}
    >
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-[#E5E7EB] dark:border-[#363636] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="h-4 w-4 text-[#71717A] dark:text-[#9F9F9F]" />
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold">
              Market Salary & Skills Benchmark
            </h2>
          </div>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
            Real-time hiring demand and market compensation brackets for {targetRole}
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center p-1 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('salary')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
              activeTab === 'salary'
                ? 'bg-white dark:bg-[#27272A] text-[#18181B] dark:text-white font-medium shadow-xs'
                : 'text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white'
            }`}
          >
            Salary Ranges
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('skills')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
              activeTab === 'skills'
                ? 'bg-white dark:bg-[#27272A] text-[#18181B] dark:text-white font-medium shadow-xs'
                : 'text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white'
            }`}
          >
            High-Demand Skills
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-5 sm:p-6">
        <AnimatePresence mode="wait">
          {activeTab === 'salary' ? (
            <motion.div
              key="salary-view"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              {/* Primary Compensation Highlight */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B]">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-1">
                    Entry / 25th Percentile
                  </p>
                  <p className="text-xl sm:text-2xl font-bold font-mono text-[#18181B] dark:text-white">
                    {salaryBands.p25}
                  </p>
                  <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-1">
                    Standard foundational range
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-emerald-300 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 relative">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-800 dark:text-emerald-300 font-semibold">
                      Market Median (50th)
                    </p>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 font-bold">
                      Your Target
                    </span>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-200">
                    {salaryBands.p50}
                  </p>
                  <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400 mt-1">
                    {salaryBands.isLiveSample
                      ? `Derived from ${salaryBands.sampleRolesCount} open USD postings`
                      : 'Reference market benchmark range'}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B]">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-1">
                    Top Tier / 90th Percentile
                  </p>
                  <p className="text-xl sm:text-2xl font-bold font-mono text-[#18181B] dark:text-white">
                    {salaryBands.p90}
                  </p>
                  <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-1">
                    Senior & specialized architecture
                  </p>
                </div>
              </div>

              {/* Percentile Spread Bar */}
              <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B]">
                <div className="flex items-center justify-between text-xs font-mono text-[#71717A] dark:text-[#9F9F9F] mb-2">
                  <span>25th: {salaryBands.p25}</span>
                  <span className="font-semibold text-[#18181B] dark:text-white">Median: {salaryBands.p50}</span>
                  <span>90th: {salaryBands.p90}</span>
                </div>
                {/* Visual bar */}
                <div className="relative w-full h-3 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 left-[25%] right-[20%] bg-gradient-to-r from-emerald-500/70 to-emerald-500 rounded-full"
                  />
                  {/* Marker for median */}
                  <div className="absolute top-0 bottom-0 left-[50%] w-1 bg-[#18181B] dark:bg-white z-10" />
                </div>
                <div className="flex items-center justify-between mt-2.5">
                  <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
                    Your profile matches approximately <span className="font-semibold text-[#18181B] dark:text-white">{matchRatio}%</span> of top-tier role requirements.
                  </p>
                  <Link href="/candidate/jobs" className="text-xs font-medium text-[#18181B] dark:text-white inline-flex items-center gap-1 hover:underline">
                    Explore Roles <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="skills-view"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
                  Skills currently requested in hiring criteria. Matched skills bolster your ATS interview rate.
                </p>
                <span className="text-[11px] font-mono text-[#71717A]">
                  {matchedCount} / {marketSkills.length} Matched
                </span>
              </div>

              {/* Skills Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {marketSkills.map((skill) => (
                  <div
                    key={skill.name}
                    className={`p-3.5 rounded-xl border transition-all ${
                      skill.candidateHas
                        ? 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/20'
                        : 'border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        {skill.candidateHas ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                        ) : (
                          <span className="w-3.5 h-3.5 rounded-full border border-dashed border-[#71717A] dark:border-[#A1A1AA] flex-shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-[#18181B] dark:text-white">
                          {skill.name}
                        </span>
                      </div>

                      {skill.salaryUplift && (
                        <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                          {skill.salaryUplift}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F] mb-1.5">
                      <span>Market Demand</span>
                      <span className="font-semibold text-[#18181B] dark:text-white">{skill.demandPercentage}%</span>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          skill.candidateHas ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-600'
                        }`}
                        style={{ width: `${skill.demandPercentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Recommendation Callout */}
              <div className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] flex items-center justify-between gap-4 mt-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#18181B] dark:text-white flex-shrink-0" />
                  <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
                    <strong className="text-[#18181B] dark:text-white font-medium">Growth Tip: </strong>
                    Adding System Architecture and Cloud Containers to your profile can unlock +20% higher compensation bands.
                  </p>
                </div>
                <Link href="/candidate/profile" className="flex-shrink-0">
                  <button
                    type="button"
                    className="text-xs font-medium text-[#18181B] dark:text-white underline hover:no-underline"
                  >
                    Update Profile
                  </button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
