'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardSectionProps {
  title: string;
  icon: LucideIcon;
  actionLabel?: string;
  actionHref?: string;
  children: ReactNode;
  className?: string;
  card?: boolean;
  divider?: boolean;
}

export default function DashboardSection({
  title,
  icon: Icon,
  actionLabel,
  actionHref,
  children,
  className = '',
  card = true,
  divider = true,
}: DashboardSectionProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`h-full flex flex-col ${className}`}
    >
      <div
        className={`h-full flex flex-col ${
          card
            ? 'rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs'
            : ''
        }`}
      >
        <div className={`h-full flex flex-col ${card ? 'p-5 sm:p-6' : ''}`}>
          {/* Section header */}
          <div className="flex items-center justify-between gap-3 mb-4 flex-shrink-0">
            <h2 className="text-xs font-semibold text-[#18181B] dark:text-white uppercase font-mono tracking-wider flex items-center gap-2">
              <span className="flex-shrink-0 w-7 h-7 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
                <Icon className="h-3.5 w-3.5" />
              </span>
              {title}
            </h2>
            {actionLabel && actionHref && (
              <Link
                href={actionHref}
                className="text-xs text-[#71717A] hover:text-[#18181B] dark:hover:text-white font-medium transition-colors focus:outline-none focus-visible:underline rounded"
              >
                {actionLabel} →
              </Link>
            )}
          </div>
          {divider && (
            <div className="mb-4 h-px bg-[#E5E7EB] dark:bg-[#363636] flex-shrink-0" aria-hidden />
          )}
          <div className="flex-1 flex flex-col justify-between">
            {children}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
