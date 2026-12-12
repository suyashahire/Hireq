'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { Briefcase, Bell, User, Search, ArrowRight } from 'lucide-react';

interface JobsEmptyStateProps {
  hasFilters: boolean;
  onClearFilters?: () => void;
  className?: string;
}

export default function JobsEmptyState({
  hasFilters,
  onClearFilters,
  className = '',
}: JobsEmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`relative ${className}`}
    >
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs overflow-hidden">
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
          {/* Icon squircle */}
          <div className="w-12 h-12 rounded-2xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#71717A] dark:text-[#9F9F9F] mb-4">
            {hasFilters ? (
              <Search className="h-5 w-5" />
            ) : (
              <Briefcase className="h-5 w-5" />
            )}
          </div>

          <h3 className="text-base font-semibold text-[#18181B] dark:text-white mb-1">
            {hasFilters ? 'No jobs match your criteria' : 'No open jobs available'}
          </h3>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-6 max-w-sm leading-relaxed">
            {hasFilters
              ? 'Try widening your keyword search or adjusting your location and job type filters.'
              : 'New jobs are posted regularly. Keep your profile updated to be matched automatically.'}
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            {hasFilters && onClearFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium
                  border border-[#E5E7EB] dark:border-[#363636]
                  bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white
                  hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]
                  transition-colors shadow-xs"
              >
                Clear all filters
              </button>
            ) : (
              <>
                <Link
                  href="/candidate/profile"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium
                    bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100
                    transition-colors shadow-xs"
                >
                  <User className="h-3.5 w-3.5" />
                  Update Profile
                </Link>
                <Link
                  href="/candidate/resume"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium
                    border border-[#E5E7EB] dark:border-[#363636]
                    text-[#18181B] dark:text-white
                    hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]
                    transition-colors shadow-xs"
                >
                  Manage Resume
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
