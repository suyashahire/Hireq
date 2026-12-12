'use client';

import { Check, Shield, ChevronRight, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

export interface CompletenessItemData {
  id: string;
  label: string;
  completed: boolean;
  targetSectionId: string;
}

interface ProfileReadinessGaugeProps {
  items: CompletenessItemData[];
  onItemClick?: (targetSectionId: string) => void;
}

export default function ProfileReadinessGauge({
  items,
  onItemClick,
}: ProfileReadinessGaugeProps) {
  const completedCount = items.filter((item) => item.completed).length;
  const percentage = Math.round((completedCount / (items.length || 1)) * 100);

  const getTierLabel = (pct: number) => {
    if (pct >= 85) return 'Complete Profile';
    if (pct >= 60) return 'Strong Progress';
    return 'Needs Details';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <Shield className="h-3.5 w-3.5" />
          </div>
          <div>
            <h3 className="font-serif text-sm font-normal text-[#18181B] dark:text-[#EDEDED]">
              Profile Completeness
            </h3>
            <p className="text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
              {getTierLabel(percentage)}
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="font-mono text-base font-semibold text-[#18181B] dark:text-[#EDEDED]">
            {percentage}%
          </span>
          <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F]">
            {completedCount}/{items.length} criteria
          </p>
        </div>
      </div>

      {/* Hairline Progress Gauge */}
      <div className="h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden mb-4">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="h-full bg-[#18181B] dark:bg-[#FAFAFA]"
        />
      </div>

      {/* Checklist items */}
      <div className="space-y-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onItemClick?.(item.targetSectionId)}
            className="w-full flex items-center gap-2.5 py-1.5 px-2 rounded-xl text-left hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-all group"
          >
            {item.completed ? (
              <div className="w-4 h-4 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                <Check className="h-2.5 w-2.5" />
              </div>
            ) : (
              <div className="w-4 h-4 rounded-full border border-[#D4D4D8] dark:border-[#3F3F46] flex-shrink-0 group-hover:border-[#18181B] dark:group-hover:border-[#FAFAFA]" />
            )}

            <span
              className={`text-xs flex-1 truncate ${
                item.completed
                  ? 'text-[#71717A] line-through decoration-[#A1A1AA]'
                  : 'text-[#18181B] dark:text-[#EDEDED] font-medium'
              }`}
            >
              {item.label}
            </span>

            {item.completed ? (
              <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            ) : (
              <ChevronRight className="h-3 w-3 text-[#A1A1AA] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
            )}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
