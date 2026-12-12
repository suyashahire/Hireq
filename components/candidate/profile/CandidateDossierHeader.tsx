'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Sparkles, Check, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import ShareableProfilePill from '@/components/candidate/home/ShareableProfilePill';

export type AvailabilityStatus = 'active' | 'open' | 'unavailable';

interface CandidateDossierHeaderProps {
  userName?: string;
  availabilityStatus?: AvailabilityStatus;
  onStatusChange?: (status: AvailabilityStatus) => void;
  atsScore?: number | null;
  publicSlug?: string | null;
  isPublicProfile?: boolean;
}

const statusOptions: Array<{
  id: AvailabilityStatus;
  label: string;
  dotColor: string;
  description: string;
}> = [
  {
    id: 'active',
    label: 'Actively Looking for Roles',
    dotColor: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]',
    description: 'Recruiters see you as top match for immediate hiring pipelines',
  },
  {
    id: 'open',
    label: 'Open to Opportunities',
    dotColor: 'bg-amber-500',
    description: 'Open to relevant recruiter outreach and inquiries',
  },
  {
    id: 'unavailable',
    label: 'Not Looking',
    dotColor: 'bg-zinc-400',
    description: 'Profile hidden from active recruiter outreach',
  },
];

export default function CandidateDossierHeader({
  userName = 'Candidate',
  availabilityStatus = 'active',
  onStatusChange,
  atsScore = null,
  publicSlug,
  isPublicProfile = false,
}: CandidateDossierHeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const selectedConfig =
    statusOptions.find((opt) => opt.id === availabilityStatus) || statusOptions[0];

  const handleSelectStatus = (status: AvailabilityStatus) => {
    setDropdownOpen(false);
    onStatusChange?.(status);
  };

  return (
    <div className="mb-8">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] font-mono text-[10px] tracking-wider uppercase text-[#71717A] dark:text-[#9F9F9F] mb-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Candidate Profile
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#18181B] dark:text-[#EDEDED]">
            My Profile
          </h1>
          <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#9F9F9F] mt-1 max-w-xl">
            Manage your background, skills, and work preferences for hiring teams and job matches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Availability Status Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors shadow-2xs font-mono text-xs text-[#18181B] dark:text-[#EDEDED]"
            >
              <span className={`w-2 h-2 rounded-full ${selectedConfig.dotColor}`} />
              <span className="font-medium">{selectedConfig.label}</span>
              <ChevronDown className="h-3 w-3 text-[#71717A] ml-0.5" />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setDropdownOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-1.5 z-50 w-72 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xl p-1.5"
                  >
                    <div className="px-3 py-2 border-b border-[#E5E7EB] dark:border-[#363636] mb-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                        Search Availability
                      </p>
                    </div>
                    {statusOptions.map((opt) => {
                      const isSelected = opt.id === availabilityStatus;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectStatus(opt.id)}
                          className={`w-full text-left p-2.5 rounded-xl transition-all flex items-start gap-2.5 ${
                            isSelected
                              ? 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED]'
                              : 'text-[#71717A] dark:text-[#9F9F9F] hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${opt.dotColor}`}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED]">
                                {opt.label}
                              </span>
                              {isSelected && (
                                <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                              )}
                            </div>
                            <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5 leading-snug">
                              {opt.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Shareable Profile Pill */}
          <ShareableProfilePill
            userName={userName}
            publicSlug={publicSlug}
            isPublic={isPublicProfile}
          />

          {/* Mini ATS Health Strip */}
          <Link
            href="/candidate/resume/insights"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors shadow-2xs font-mono text-xs text-[#18181B] dark:text-[#EDEDED] group"
            title="Open ATS Diagnostic Studio"
          >
            <Sparkles className="h-3 w-3 text-amber-500" />
            <span>{atsScore !== null ? `ATS: ${atsScore}%` : 'ATS Studio'}</span>
            <span className="text-[10px] text-[#71717A] group-hover:text-[#18181B] dark:group-hover:text-[#FAFAFA] flex items-center">
              Studio <ArrowUpRight className="h-2.5 w-2.5 ml-0.5" />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
