'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { Briefcase, Search, FileText, ArrowRight } from 'lucide-react';

interface ApplicationsEmptyStateProps {
  hasFilter: boolean;
  onClearFilter: () => void;
}

export default function ApplicationsEmptyState({
  hasFilter,
  onClearFilter,
}: ApplicationsEmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="relative"
    >
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs overflow-hidden">
        <div className="flex flex-col items-center justify-center py-14 px-6 text-center max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#71717A] dark:text-[#9F9F9F] mb-4">
            {hasFilter ? (
              <Search className="h-5 w-5" />
            ) : (
              <Briefcase className="h-5 w-5" />
            )}
          </div>
          <h3 className="text-base font-semibold text-[#18181B] dark:text-white mb-1.5">
            {hasFilter ? 'No matching applications' : 'No applications yet'}
          </h3>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-6 leading-relaxed max-w-sm">
            {hasFilter
              ? 'No applications match your search or filter.'
              : 'Browse open roles to apply and track your interview progress.'}
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            {hasFilter ? (
              <button
                type="button"
                onClick={onClearFilter}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs"
              >
                Reset filters
              </button>
            ) : (
              <>
                <Link href="/candidate/jobs">
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs">
                    Find Jobs
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>
                <Link href="/candidate/resume">
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs">
                    <FileText className="h-3.5 w-3.5" />
                    Manage Resume
                  </span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
