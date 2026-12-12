'use client';

import { motion } from 'motion/react';
import { ShieldCheck, Target, FileCheck, Layers } from 'lucide-react';

export interface ATSHealthRibbonProps {
  score?: number | null;
  scoreLabel?: string;
  keywordCoverage?: number | null;
  formattingHealth?: number | null;
  activeVersionLabel?: string;
  isPrimary?: boolean;
  className?: string;
}

export default function ATSHealthRibbon({
  score = null,
  scoreLabel = 'ATS Match Fit',
  keywordCoverage = null,
  formattingHealth = null,
  activeVersionLabel = 'Version 1',
  isPrimary = true,
  className = '',
}: ATSHealthRibbonProps) {
  const getScoreColor = (val: number | null) => {
    if (val === null || val === undefined) return 'text-[#71717A] dark:text-[#9F9F9F]';
    if (val >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (val >= 60) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  const getScoreTier = (val: number | null) => {
    if (val === null || val === undefined) return 'Run analysis to compute';
    if (val >= 80) return 'High Compatibility';
    if (val >= 60) return 'Moderate Fit';
    return 'Action Needed';
  };

  const items = [
    {
      label: scoreLabel,
      value: score != null ? `${Math.round(score)}%` : '—',
      subtitle: getScoreTier(score),
      icon: ShieldCheck,
      colorClass: getScoreColor(score),
    },
    {
      label: 'Keyword Coverage',
      value: keywordCoverage != null ? `${Math.round(keywordCoverage)}%` : '—',
      subtitle: keywordCoverage != null ? 'Technical competencies' : 'Pending analysis',
      icon: Target,
      colorClass: getScoreColor(keywordCoverage),
    },
    {
      label: 'Format Health',
      value: formattingHealth != null ? `${Math.round(formattingHealth)}%` : '—',
      subtitle: formattingHealth != null ? 'Parser readability' : 'Pending analysis',
      icon: FileCheck,
      colorClass: getScoreColor(formattingHealth),
    },
    {
      label: 'Active Version',
      value: activeVersionLabel,
      subtitle: isPrimary ? 'Primary submission file' : 'Secondary version',
      icon: Layers,
      colorClass: 'text-[#18181B] dark:text-white',
      truncateValue: true,
    },
  ];

  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4 ${className}`}>
      {items.map((item, i) => {
        const Icon = item.icon;

        return (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.2 }}
            className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-4 sm:p-5 text-left"
          >
            <div className="w-8 h-8 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white mb-3">
              <Icon className="h-4 w-4" />
            </div>

            <p
              className={`font-bold font-mono tabular-nums leading-none ${item.colorClass} ${
                item.truncateValue ? 'text-lg sm:text-xl truncate' : 'text-2xl sm:text-3xl'
              }`}
            >
              {item.value}
            </p>
            <p className="text-xs font-semibold text-[#18181B] dark:text-white mt-1.5 truncate">
              {item.label}
            </p>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5 truncate">
              {item.subtitle}
            </p>
          </motion.div>
        );
      })}
    </div>
  );
}
