'use client';

import { motion } from 'motion/react';
import { statusFilterOptions } from './statusConfig';

interface FilterTabsProps {
  value: string;
  onChange: (value: string) => void;
  counts: Record<string, number>;
  totalCount: number;
  className?: string;
}

export default function FilterTabs({
  value,
  onChange,
  counts,
  totalCount,
  className = '',
}: FilterTabsProps) {
  return (
    <div
      className={`flex items-center gap-1 p-1 rounded-full bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] ${className}`}
      role="tablist"
    >
      {statusFilterOptions.map((option) => {
        const count = option.value === '' ? totalCount : counts[option.value] ?? 0;
        const isActive = value === option.value;
        return (
          <button
            key={option.value}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={`relative px-3 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider whitespace-nowrap transition-colors duration-150 focus:outline-none ${
              isActive
                ? 'text-white dark:text-[#18181B]'
                : 'text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="applicationsFilterActive"
                className="absolute inset-0 rounded-full bg-[#18181B] dark:bg-white shadow-xs"
                transition={{ type: 'spring', bounce: 0.15, duration: 0.35 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {option.label}
              {count > 0 && (
                <span
                  className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-white/20 dark:bg-[#262626] text-white dark:text-white font-semibold'
                      : 'bg-neutral-200 dark:bg-neutral-800 text-[#71717A] dark:text-[#9F9F9F]'
                  }`}
                >
                  {count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
