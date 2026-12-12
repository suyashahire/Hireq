'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Building,
  MapPin,
  Clock,
  DollarSign,
  IndianRupee,
  Briefcase,
  Globe,
  Sparkles,
} from 'lucide-react';

export interface JobHeaderData {
  title: string;
  company?: string;
  location?: string;
  salary_range?: string;
  job_type?: string;
  remote?: boolean;
  created_at: string;
  match_score?: number;
  is_external?: boolean;
  source_platform?: string;
}

interface JobHeaderProps {
  job: JobHeaderData;
  formatDate: (date: string) => string;
}

export default function JobHeader({ job, formatDate }: JobHeaderProps) {
  const typeLabel = (job.job_type || 'full-time').replace('-', ' ');

  return (
    <motion.header
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6"
    >
      <Link
        href="/candidate/jobs"
        className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#71717A] hover:text-[#18181B] dark:hover:text-white transition-colors mb-5"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Jobs
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
        <div className="flex items-start gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white">
            <Building className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-normal font-editorial-serif text-[#18181B] dark:text-white mb-1 tracking-tight">
              {job.title}
            </h1>
            {job.company && (
              <div className="flex items-center gap-2 mb-3">
                <p className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">{job.company}</p>
                {job.is_external && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/40">
                    via {job.source_platform ? job.source_platform.charAt(0).toUpperCase() + job.source_platform.slice(1) : 'External'}
                  </span>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#71717A] dark:text-[#9F9F9F]">
              <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-[#18181B] dark:text-white">
                <Briefcase className="h-3.5 w-3.5" />
                {typeLabel}
              </span>
              {job.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {job.location}
                </span>
              )}
              {job.remote && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-white border border-[#E5E7EB] dark:border-[#363636]">
                  <Globe className="h-3 w-3" />
                  Remote
                </span>
              )}
              {job.salary_range && (
                <span className="inline-flex items-center gap-1">
                  {job.salary_range.trim().startsWith('₹') ? (
                    <IndianRupee className="h-3.5 w-3.5" />
                  ) : (
                    <DollarSign className="h-3.5 w-3.5" />
                  )}
                  {job.salary_range}
                </span>
              )}
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <Clock className="h-3.5 w-3.5" />
                Posted {formatDate(job.created_at)}
              </span>
            </div>
            {job.match_score != null && job.match_score > 0 && (
              <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-400 text-xs font-mono">
                <Sparkles className="h-3.5 w-3.5" />
                {Math.round(job.match_score)}% Match
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.header>
  );
}
