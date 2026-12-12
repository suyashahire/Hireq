'use client';

import Link from 'next/link';
import { LucideIcon, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  secondaryHref?: string;
  className?: string;
}

export default function EmptyState({
  icon: Icon,
  title,
  subtitle,
  actionLabel,
  actionHref,
  onAction,
  secondaryLabel,
  secondaryHref,
  className = '',
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`flex flex-col items-center justify-center py-8 px-4 text-center ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#71717A] dark:text-[#9F9F9F] mb-3">
        <Icon className="h-5 w-5" />
      </div>

      <h3 className="text-sm font-semibold text-[#18181B] dark:text-white mb-1">
        {title}
      </h3>
      <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-4 max-w-[280px] leading-relaxed">
        {subtitle}
      </p>

      {actionLabel && (
        onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs"
          >
            {actionLabel}
            <ArrowRight className="h-3 w-3" />
          </button>
        ) : actionHref ? (
          <Link
            href={actionHref}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs"
          >
            {actionLabel}
            <ArrowRight className="h-3 w-3" />
          </Link>
        ) : null
      )}

      {secondaryLabel && secondaryHref && (
        <Link
          href={secondaryHref}
          className="mt-2 text-[11px] text-[#71717A] hover:text-[#18181B] dark:hover:text-white transition-colors"
        >
          {secondaryLabel}
        </Link>
      )}
    </motion.div>
  );
}
