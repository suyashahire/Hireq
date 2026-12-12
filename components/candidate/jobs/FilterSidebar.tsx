'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Briefcase,
  MapPin,
  TrendingUp,
  Globe,
  IndianRupee,
  X,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Bookmark,
} from 'lucide-react';

export interface JobFilters {
  jobType: string;
  location: string;
  experience: string;
  workMode: string; // 'all' | 'remote' | 'onsite'
  salaryRange: string;
  savedOnly?: boolean;
}

export interface JobFacetCounts {
  jobTypes?: Record<string, number>;
  workModes?: Record<string, number>;
  locations?: Record<string, number>;
  experience?: Record<string, number>;
  salary?: Record<string, number>;
}

const JOB_TYPES = [
  { value: '', label: 'All types' },
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
];

const WORK_MODES = [
  { value: 'all', label: 'All' },
  { value: 'remote', label: 'Remote' },
  { value: 'onsite', label: 'On-site' },
];

interface FilterSidebarProps {
  filters: JobFilters;
  onChange: (filters: JobFilters) => void;
  locations: string[];
  experienceOptions: string[];
  salaryOptions: string[];
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  savedCount?: number;
  facetCounts?: JobFacetCounts;
  className?: string;
}

/* ── Collapsible filter section ── */
function FilterSection({
  title,
  icon: Icon,
  children,
  defaultOpen = false,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[#E5E7EB] dark:border-[#363636] last:border-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 py-3 text-left group"
      >
        <span className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white">
          <span className="flex-shrink-0 w-6 h-6 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
            <Icon className="h-3 w-3" />
          </span>
          {title}
        </span>
        <span className="text-[#A1A1AA] group-hover:text-[#18181B] dark:group-hover:text-white transition-colors">
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="pb-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Pill option ── */
function PillOption({
  label,
  count,
  isActive,
  onClick,
}: {
  label: string;
  count?: number;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono uppercase tracking-wider transition-colors ${
        isActive
          ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] shadow-xs'
          : 'bg-[#F8F9FD] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#363636]'
      }`}
    >
      <span>{label}</span>
      {count !== undefined && (
        <span
          className={`text-[10px] tabular-nums font-mono ${
            isActive ? 'text-white/80 dark:text-[#18181B]/80 font-bold' : 'text-[#A1A1AA] dark:text-[#71717A]'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

/* ── Main sidebar ── */
export default function FilterSidebar({
  filters,
  onChange,
  locations,
  experienceOptions,
  salaryOptions,
  hasActiveFilters,
  onClearFilters,
  savedCount = 0,
  facetCounts,
  className = '',
}: FilterSidebarProps) {
  const update = (key: keyof JobFilters, value: string | boolean) => {
    onChange({ ...filters, [key]: value });
  };

  const activeCount = [
    filters.jobType,
    filters.location,
    filters.experience,
    filters.workMode !== 'all' ? filters.workMode : '',
    filters.salaryRange,
    filters.savedOnly ? 'saved' : '',
  ].filter(Boolean).length;

  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-5 shadow-xs flex flex-col max-h-[calc(100vh-15.5rem)] ${className}`}
    >
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between pb-3.5 mb-1 border-b border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#18181B] dark:text-white" />
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold">
            Filters
          </h2>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]">
              {activeCount}
            </span>
          )}
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="text-[11px] font-mono text-[#71717A] hover:text-[#18181B] dark:hover:text-white transition-colors"
          >
            Reset
          </button>
        )}
      </div>

      {/* Scrollable Filter Body */}
      <div className="flex-1 overflow-y-auto pr-1 -mr-1 space-y-0.5">
        {/* Saved Jobs Toggle */}
        {savedCount > 0 && (
          <div className="py-2.5 border-b border-[#E5E7EB] dark:border-[#363636]">
            <button
              type="button"
              onClick={() => update('savedOnly', !filters.savedOnly)}
              className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-mono transition-colors ${
                filters.savedOnly
                  ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                  : 'bg-[#F8F9FD] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636]'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Bookmark className="h-3.5 w-3.5" />
                Saved Roles
              </span>
              <span className="text-[10px] tabular-nums font-bold">({savedCount})</span>
            </button>
          </div>
        )}

      {/* Work Mode */}
      <FilterSection title="Work Mode" icon={Globe}>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {WORK_MODES.map((mode) => (
            <PillOption
              key={mode.value}
              label={mode.label}
              count={mode.value ? facetCounts?.workModes?.[mode.value] : undefined}
              isActive={filters.workMode === mode.value}
              onClick={() => update('workMode', mode.value)}
            />
          ))}
        </div>
      </FilterSection>

      {/* Job Type */}
      <FilterSection title="Job Type" icon={Briefcase}>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {JOB_TYPES.map((type) => (
            <PillOption
              key={type.value}
              label={type.label}
              count={type.value ? facetCounts?.jobTypes?.[type.value] : undefined}
              isActive={filters.jobType === type.value}
              onClick={() => update('jobType', type.value)}
            />
          ))}
        </div>
      </FilterSection>

      {/* Location */}
      {locations.length > 0 && (
        <FilterSection title="Location" icon={MapPin}>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <PillOption
              label="All"
              isActive={!filters.location}
              onClick={() => update('location', '')}
            />
            {locations.map((loc) => (
              <PillOption
                key={loc}
                label={loc}
                count={facetCounts?.locations?.[loc]}
                isActive={filters.location === loc}
                onClick={() => update('location', loc)}
              />
            ))}
          </div>
        </FilterSection>
      )}

      {/* Experience */}
      <FilterSection title="Experience" icon={TrendingUp}>
        <div className="flex flex-wrap gap-1.5 pt-1">
          <PillOption
            label="All"
            isActive={!filters.experience}
            onClick={() => update('experience', '')}
          />
          {experienceOptions.map((exp) => (
            <PillOption
              key={exp}
              label={exp === '0 years' ? '0 years (Fresher)' : exp}
              count={facetCounts?.experience?.[exp]}
              isActive={
                filters.experience === exp ||
                (exp === '0 years' && filters.experience.toLowerCase() === 'fresher')
              }
              onClick={() => update('experience', filters.experience === exp ? '' : exp)}
            />
          ))}
        </div>
      </FilterSection>

      {/* Compensation (in ₹) */}
      {salaryOptions.length > 0 && (
        <FilterSection title="Compensation (₹)" icon={IndianRupee}>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <PillOption
              label="All"
              isActive={!filters.salaryRange}
              onClick={() => update('salaryRange', '')}
            />
            {salaryOptions.map((sal) => (
              <PillOption
                key={sal}
                label={sal}
                count={facetCounts?.salary?.[sal]}
                isActive={filters.salaryRange === sal}
                onClick={() => update('salaryRange', filters.salaryRange === sal ? '' : sal)}
              />
            ))}
          </div>
        </FilterSection>
      )}
      </div>
    </div>
  );
}
