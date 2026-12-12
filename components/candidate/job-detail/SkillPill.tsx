'use client';

import { motion } from 'motion/react';

interface SkillPillProps {
  label: string;
  category?: 'frontend' | 'backend' | 'databases' | 'soft' | 'other';
  matchPercent?: number;
}

export default function SkillPill({ label, matchPercent }: SkillPillProps) {
  return (
    <motion.span
      whileHover={{ scale: 1.02 }}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-white border border-[#E5E7EB] dark:border-[#363636] transition-colors"
    >
      <span>{label}</span>
      {matchPercent != null && matchPercent > 0 && (
        <span className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] font-bold">({matchPercent}%)</span>
      )}
    </motion.span>
  );
}
