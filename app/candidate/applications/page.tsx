'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ChevronDown, ChevronLeft, ChevronRight, X, FileText } from 'lucide-react';
import { getCandidateApplications } from '@/lib/api';
import { useRealtimeUpdates } from '@/hooks/useRealtimeUpdates';
import {
  FilterTabs,
  ApplicationsOverviewRibbon,
  ApplicationListCard,
  ApplicationsEmptyState,
  ApplicationSkeleton,
} from '@/components/candidate/applications';

const sortOptions = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'active', label: 'Active Stages First' },
  { value: 'company', label: 'Company A–Z' },
];

function CandidateApplicationsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialStatus = searchParams.get('status') || searchParams.get('tab') || '';

  const [applications, setApplications] = useState<any[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState(initialStatus);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [sortOpen, setSortOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const fetchApplications = useCallback(
    async (pageNum: number = page) => {
      try {
        setIsLoading(true);
        const data = await getCandidateApplications(pageNum, PAGE_SIZE, {
          status: selectedStatus || undefined,
          search: debouncedSearch || undefined,
          sort: sortBy,
        });
        setApplications(data.applications || []);
        setTotalCount(data.total || 0);
        if (data.status_counts) {
          setStatusCounts(data.status_counts);
        }
      } catch (error) {
        console.error('Failed to fetch applications:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [page, selectedStatus, debouncedSearch, sortBy]
  );

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  useEffect(() => {
    fetchApplications(page);
  }, [fetchApplications, page]);

  useRealtimeUpdates({
    onEvent: (event) => {
      if (['application_status_changed', 'pipeline_status_changed', 'application_update', 'interview_scheduled'].includes(event.type)) {
        fetchApplications(page);
      }
    },
  });

  const handleStatusChange = (status: string) => {
    setSelectedStatus(status);
    setPage(1);
    const params = new URLSearchParams(searchParams.toString());
    params.delete('tab');
    if (status) params.set('status', status);
    else params.delete('status');
    const qs = params.toString();
    router.replace(qs ? `/candidate/applications?${qs}` : '/candidate/applications', { scroll: false });
  };

  const allAppsTotal = Object.values(statusCounts).reduce((a, b) => a + b, 0) || totalCount;
  const inFlightCount = (statusCounts['applied'] || 0) + (statusCounts['screening'] || 0);
  const interviewCount = statusCounts['interview'] || 0;
  const offersCount = (statusCounts['offer'] || 0) + (statusCounts['hired'] || 0);
  const filteredApplications = applications;

  const hasActiveFilter = !!(selectedStatus || searchQuery);
  const clearFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    handleStatusChange('');
  };

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 sm:pt-10 sm:pb-28">

        {/* ═══ HEADER ═══ */}
        <motion.header
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="text-2xl sm:text-3xl font-normal font-editorial-serif tracking-tight text-[#18181B] dark:text-white mb-1">
            My Applications
          </h1>
          <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#9F9F9F]">
            Track your submitted applications, interview stages, and recruiter decisions.
          </p>
        </motion.header>

        {/* ═══ PIPELINE OVERVIEW RIBBON ═══ */}
        <div className="mb-6">
          <ApplicationsOverviewRibbon
            total={allAppsTotal}
            inFlightCount={inFlightCount}
            interviewCount={interviewCount}
            offersCount={offersCount}
            activeFilter={selectedStatus}
            onSelectFilter={handleStatusChange}
          />
        </div>

        {/* ═══ STICKY FILTER BAR ═══ */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="sticky top-20 z-20 mb-6"
        >
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-[#FCFBF9] dark:bg-[#262626] backdrop-blur-xl shadow-xs p-3.5 space-y-3">
            {/* Segmented filter tabs */}
            <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
              <FilterTabs
                value={selectedStatus}
                onChange={handleStatusChange}
                counts={statusCounts}
                totalCount={allAppsTotal}
              />
            </div>

            {/* Search + Sort row */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#A1A1AA] pointer-events-none" />
                <input
                  type="text"
                  placeholder="Filter by company or job title…"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  className="w-full pl-9 pr-9 py-2 rounded-xl text-xs sm:text-sm border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:ring-1 focus:ring-zinc-400 transition-all shadow-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="relative flex-shrink-0 sm:w-44">
                <button
                  type="button"
                  onClick={() => setSortOpen((o) => !o)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-mono uppercase tracking-wider border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-neutral-100 dark:hover:bg-[#27272A] transition-colors shadow-xs"
                >
                  <span>{sortOptions.find((o) => o.value === sortBy)?.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${sortOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                <AnimatePresence>
                  {sortOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        aria-hidden
                        onClick={() => setSortOpen(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-1.5 w-full min-w-[150px] rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#1E1E1E] shadow-xl z-20 overflow-hidden p-1 space-y-0.5"
                      >
                        {sortOptions.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setSortBy(option.value);
                              setSortOpen(false);
                            }}
                            className={`w-full px-3 py-1.5 text-xs text-left rounded-lg transition-colors font-mono ${
                              sortBy === option.value
                                ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                                : 'text-[#71717A] dark:text-[#9F9F9F] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Results count bar */}
        <div className="flex items-center justify-between gap-4 mb-4 text-xs text-[#71717A] dark:text-[#9F9F9F]">
          <p>
            {filteredApplications.length === applications.length
              ? <>Showing <span className="font-mono font-semibold text-[#18181B] dark:text-white">{applications.length}</span> of <span className="font-mono">{totalCount}</span> application{totalCount !== 1 ? 's' : ''}{totalPages > 1 ? ` (page ${page} of ${totalPages})` : ''}</>
              : <>Showing <span className="font-mono font-semibold text-[#18181B] dark:text-white">{filteredApplications.length}</span> of <span className="font-mono">{applications.length}</span> applications</>}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[#18181B] dark:text-white hover:underline transition-colors focus:outline-none"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          {isLoading ? (
            <div className="space-y-3.5">
              {[1, 2, 3].map((i) => (
                <ApplicationSkeleton key={i} />
              ))}
            </div>
          ) : filteredApplications.length > 0 ? (
            <ul className="space-y-3.5 list-none p-0 m-0">
              {filteredApplications.map((app, index) => (
                <li key={app.id}>
                  <ApplicationListCard
                    application={app}
                    index={index}
                    onWithdrawn={() => fetchApplications(page)}
                    onStatusUpdated={(id, updated) =>
                      setApplications((prev) =>
                        prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
                      )
                    }
                  />
                </li>
              ))}
            </ul>
          ) : (
            <ApplicationsEmptyState
              hasFilter={hasActiveFilter}
              onClearFilter={clearFilters}
            />
          )}

          {/* Pagination */}
          {!isLoading && totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-mono border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors shadow-xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .reduce<(number | string)[]>((acc, p, idx, arr) => {
                    if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push('...');
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((item, idx) =>
                    typeof item === 'string' ? (
                      <span key={`dots-${idx}`} className="px-2 text-[#71717A] text-xs font-mono">...</span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setPage(item)}
                        className={`w-8 h-8 rounded-lg text-xs font-mono transition-colors ${
                          page === item
                            ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] shadow-xs'
                            : 'text-[#71717A] dark:text-[#9F9F9F] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
              </div>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-mono border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors shadow-xs"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

export default function CandidateApplicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-3.5">
          {[1, 2, 3].map((i) => (
            <ApplicationSkeleton key={i} />
          ))}
        </div>
      }
    >
      <CandidateApplicationsContent />
    </Suspense>
  );
}
