'use client';

import { Suspense, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Search, SlidersHorizontal, Bell, Lock } from 'lucide-react';
import { useStore } from '@/store/useStore';
import {
  getOpenJobsFeed,
  getCandidateApplications,
  getSavedJobs,
  saveJob,
  unsaveJob,
  getCandidateProfile,
  getCandidateResume,
  getJobAlerts,
  type JobDescriptionResponse,
  type JobAlertItem,
  type PaginatedJobsFeedResponse,
} from '@/lib/api';
import {
  SearchBar,
  FilterSidebar,
  JobCard,
  JobsEmptyState,
  JobCardSkeleton,
  JobAlertModal,
  JobAlertRibbon,
  type JobFilters,
  type JobFacetCounts,
} from '@/components/candidate/jobs';

export type JobSortOption = 'match' | 'newest' | 'salary_high' | 'company';
export type QuickFilterKey =
  | 'all'
  | 'high_match'
  | 'india'
  | 'worldwide_remote'
  | 'intern_fresher'
  | 'freelance'
  | 'remote'
  | 'saved'
  | 'applied';

function CandidateJobsContent() {
  const PAGE_SIZE = 24;
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isAuthenticated } = useStore();
  const initialPage = Math.max(1, Number(searchParams.get('page') || '1') || 1);
  const initialSearch = searchParams.get('search') || '';
  const initialSort = (searchParams.get('sort') as JobSortOption) || 'match';
  const initialQuick = (searchParams.get('quick') as QuickFilterKey) || 'all';
  const initialSource = (searchParams.get('source') as 'all' | 'direct' | 'external') || 'all';
  const initialFilters: JobFilters = {
    jobType: searchParams.get('jobType') || '',
    location: searchParams.get('location') || '',
    experience: searchParams.get('experience') || '',
    workMode: (searchParams.get('workMode') as JobFilters['workMode']) || 'all',
    salaryRange: searchParams.get('salaryRange') || '',
    savedOnly: searchParams.get('savedOnly') === 'true',
  };

  const [jobs, setJobs] = useState<JobDescriptionResponse[]>([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [serverCounts, setServerCounts] = useState<PaginatedJobsFeedResponse['counts']>({
    all: 0,
    high_match: 0,
    india: 0,
    worldwide_remote: 0,
    intern_fresher: 0,
    freelance: 0,
    remote: 0,
    saved: 0,
    applied: 0,
  });
  const [serverFacets, setServerFacets] = useState<PaginatedJobsFeedResponse['facets']>({
    locations: [],
    experience_options: [],
    salary_options: [],
    job_types: {},
    work_modes: {},
    location_counts: {},
    experience_counts: {},
    salary_counts: {},
  });
  const [appliedJobIds, setAppliedJobIds] = useState<Map<string, string>>(new Map());
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [candidateSkills, setCandidateSkills] = useState<string[]>([]);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [alerts, setAlerts] = useState<JobAlertItem[]>([]);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isFeedFetching, setIsFeedFetching] = useState(false);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [sortBy, setSortBy] = useState<JobSortOption>(initialSort);
  const [quickFilter, setQuickFilter] = useState<QuickFilterKey>(initialQuick);
  const [sourceTab, setSourceTab] = useState<'all' | 'direct' | 'external'>(initialSource);
  const [filters, setFilters] = useState<JobFilters>(initialFilters);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const didMountFiltersRef = useRef(false);
  const skillsKeyRef = useRef('');

  const fetchCandidateMetadata = useCallback(async () => {
    if (!isAuthenticated) {
      setProfileLoaded(true);
      return;
    }
    try {
      const [applicationsData, savedData, profileData, resumeRes, alertsData] = await Promise.all([
        getCandidateApplications(),
        getSavedJobs().catch(() => ({ saved_jobs: [] })),
        getCandidateProfile().catch(() => null),
        getCandidateResume().catch(() => null),
        getJobAlerts().catch(() => []),
      ]);
      setAlerts(alertsData || []);
      const appliedMap = new Map(
        (applicationsData.applications || []).map((a: { job_id: string; status?: string }) => [a.job_id, a.status || 'applied'])
      );
      setAppliedJobIds(appliedMap);
      setSavedJobIds(new Set(savedData.saved_jobs || []));

      const resume = resumeRes && ('resume' in resumeRes) ? resumeRes.resume : resumeRes;
      const combinedSkills = Array.from(
        new Set<string>([
          ...(profileData?.skills || []),
          ...(resume?.parsed_data?.skills || []),
        ])
      ).sort();
      const nextKey = JSON.stringify(combinedSkills);
      if (nextKey !== skillsKeyRef.current) {
        skillsKeyRef.current = nextKey;
        setCandidateSkills(combinedSkills);
      }
    } catch (error) {
      console.error('Failed to fetch candidate metadata:', error);
    } finally {
      setProfileLoaded(true);
    }
  }, [isAuthenticated]);

  const effectiveSourceTab = isAuthenticated ? sourceTab : 'external';
  const effectiveQuickFilter: QuickFilterKey =
    !isAuthenticated && (quickFilter === 'saved' || quickFilter === 'applied' || quickFilter === 'high_match')
      ? 'all'
      : quickFilter;

  const fetchPaginatedFeed = useCallback(async () => {
    if (!profileLoaded) return;
    try {
      setIsFeedFetching(true);
      const feed = await getOpenJobsFeed({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch,
        quick_filter: effectiveQuickFilter,
        source_type: effectiveSourceTab,
        job_type: filters.jobType,
        location: filters.location,
        experience: filters.experience,
        work_mode: filters.workMode,
        salary_range: filters.salaryRange,
        saved_only: isAuthenticated ? filters.savedOnly : false,
        sort_by: isAuthenticated || sortBy !== 'match' ? sortBy : 'newest',
        skills: isAuthenticated ? candidateSkills : [],
      });
      setJobs(feed.jobs || []);
      setTotalFiltered(feed.total || 0);
      setTotalPages(feed.total_pages || 1);
      if (feed.counts) setServerCounts(feed.counts);
      if (feed.facets) setServerFacets(feed.facets);
    } catch (error) {
      console.error('Failed to fetch paginated jobs:', error);
    } finally {
      setIsLoading(false);
      setIsFeedFetching(false);
    }
  }, [profileLoaded, page, debouncedSearch, effectiveQuickFilter, effectiveSourceTab, filters, sortBy, candidateSkills, isAuthenticated]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 250);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    if (!didMountFiltersRef.current) {
      didMountFiltersRef.current = true;
      return;
    }
    setPage(1);
  }, [debouncedSearch, filters, quickFilter, sourceTab, sortBy]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (page > 1) params.set('page', String(page));
    if (sourceTab !== 'all') params.set('source', sourceTab);
    if (quickFilter !== 'all') params.set('quick', quickFilter);
    if (sortBy !== 'match') params.set('sort', sortBy);
    if (filters.jobType) params.set('jobType', filters.jobType);
    if (filters.location) params.set('location', filters.location);
    if (filters.experience) params.set('experience', filters.experience);
    if (filters.workMode !== 'all') params.set('workMode', filters.workMode);
    if (filters.salaryRange) params.set('salaryRange', filters.salaryRange);
    if (filters.savedOnly) params.set('savedOnly', 'true');
    const qs = params.toString();
    router.replace(qs ? `/candidate/jobs?${qs}` : '/candidate/jobs', { scroll: false });
  }, [debouncedSearch, page, sourceTab, quickFilter, sortBy, filters, router]);

  useEffect(() => {
    fetchCandidateMetadata();
  }, [fetchCandidateMetadata]);

  useEffect(() => {
    fetchPaginatedFeed();
  }, [fetchPaginatedFeed]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchCandidateMetadata();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchCandidateMetadata]);

  const quickCounts = useMemo(
    () => ({
      all: serverCounts.all,
      highMatch: serverCounts.high_match,
      india: serverCounts.india,
      worldwideRemote: serverCounts.worldwide_remote,
      internFresher: serverCounts.intern_fresher ?? 0,
      freelance: serverCounts.freelance,
      remote: serverCounts.remote,
      saved: savedJobIds.size || serverCounts.saved,
      applied: appliedJobIds.size || serverCounts.applied,
    }),
    [serverCounts, savedJobIds.size, appliedJobIds.size]
  );

  const facetCounts: JobFacetCounts = useMemo(
    () => ({
      jobTypes: serverFacets.job_types || {},
      workModes: serverFacets.work_modes || {},
      locations: serverFacets.location_counts || {},
      experience: serverFacets.experience_counts || {},
      salary: serverFacets.salary_counts || {},
    }),
    [serverFacets]
  );

  const filteredAndSortedJobs = jobs;

  const handleToggleSave = useCallback(async (jobId: string) => {
    if (!isAuthenticated) {
      router.push(`/candidate/login?redirect=${encodeURIComponent('/candidate/jobs')}`);
      return;
    }
    const wasSaved = savedJobIds.has(jobId);
    setSavedJobIds((prev) => {
      const next = new Set(prev);
      wasSaved ? next.delete(jobId) : next.add(jobId);
      return next;
    });
    try {
      if (wasSaved) {
        await unsaveJob(jobId);
      } else {
        await saveJob(jobId);
      }
    } catch {
      setSavedJobIds((prev) => {
        const next = new Set(prev);
        wasSaved ? next.add(jobId) : next.delete(jobId);
        return next;
      });
    }
  }, [savedJobIds, isAuthenticated, router]);

  const hasActiveFilters =
    !!filters.jobType ||
    !!filters.location ||
    !!filters.experience ||
    filters.workMode !== 'all' ||
    !!filters.salaryRange ||
    !!filters.savedOnly ||
    quickFilter !== 'all';

  const clearFilters = () => {
    setFilters({
      jobType: '',
      location: '',
      experience: '',
      workMode: 'all',
      salaryRange: '',
      savedOnly: false,
    });
    setQuickFilter('all');
    setSearchTerm('');
  };

  const locations = serverFacets.locations || [];
  const experienceOptions = serverFacets.experience_options || [];
  const salaryOptions = serverFacets.salary_options || [];

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">

        {/* ═══ HEADER ═══ */}
        <motion.header
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mb-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-normal font-editorial-serif tracking-tight text-[#18181B] dark:text-[#EDEDED]">
                Discover Positions
              </h1>
              <p className="text-xs sm:text-sm text-[#787570] dark:text-[#9F9F9F] mt-1">
                {quickCounts.all > 0 ? (
                  <>Explore <strong className="text-[#18181B] dark:text-[#EDEDED] font-mono">{quickCounts.all.toLocaleString()}</strong> open roles tailored to your background and skills.</>
                ) : (
                  'Explore open roles tailored to your background and skills.'
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    router.push('/candidate/login?redirect=/candidate/jobs');
                    return;
                  }
                  setIsAlertModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#2F2F31] text-xs font-mono text-[#18181B] dark:text-[#EDEDED] hover:bg-[#F4F4F5] dark:hover:bg-[#363638] transition-colors shadow-xs"
              >
                <Bell className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{isAuthenticated ? 'Job Alerts' : 'Sign in for Job Alerts'}</span>
                {isAuthenticated && alerts.filter((a) => a.is_active).length > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </button>

              {candidateSkills.length > 0 && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#2F2F31] text-xs font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="text-[#787570] dark:text-[#9F9F9F]">Profile Skills:</span>
                  <span className="font-semibold text-[#18181B] dark:text-[#EDEDED]">{candidateSkills.length} active</span>
                </div>
              )}
            </div>
          </div>
        </motion.header>

        {/* ═══ STICKY SEARCH & QUICK FILTER BAR ═══ */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="sticky top-20 z-20 mb-6"
        >
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-[#FCFBF9] dark:bg-[#262626] backdrop-blur-xl shadow-xs p-3 sm:p-4 space-y-3">
            {/* ═══ OPTION 1: SEGMENTED CATALOG TIER SWITCH ═══ */}
            {isAuthenticated ? (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EDEAE5] dark:bg-[#1E1E1E] border border-[#EBE8E1] dark:border-[#363636] w-fit">
              <button
                type="button"
                onClick={() => setSourceTab('all')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  sourceTab === 'all'
                    ? 'bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#1E1E1E] font-medium shadow-xs'
                    : 'text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] hover:bg-[#E5E1D8]/60 dark:hover:bg-[#2F2F31]'
                }`}
              >
                <span>All Roles</span>
                <span
                  className={`text-[10px] tabular-nums font-mono ${
                    sourceTab === 'all'
                      ? 'text-white/80 dark:text-[#1E1E1E]/80 font-bold'
                      : 'text-[#787570] dark:text-[#9F9F9F]'
                  }`}
                >
                  ({serverCounts.all ?? 0})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSourceTab('direct')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  sourceTab === 'direct'
                    ? 'bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#1E1E1E] font-medium shadow-xs'
                    : 'text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] hover:bg-[#E5E1D8]/60 dark:hover:bg-[#2F2F31]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>✦ HireQ Direct</span>
                <span
                  className={`text-[10px] tabular-nums font-mono ${
                    sourceTab === 'direct'
                      ? 'text-white/80 dark:text-[#1E1E1E]/80 font-bold'
                      : 'text-[#787570] dark:text-[#9F9F9F]'
                  }`}
                >
                  ({(serverCounts as any).direct ?? 0})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSourceTab('external')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  sourceTab === 'external'
                    ? 'bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#1E1E1E] font-medium shadow-xs'
                    : 'text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] hover:bg-[#E5E1D8]/60 dark:hover:bg-[#2F2F31]'
                }`}
              >
                <span>🌐 External Curated</span>
                <span
                  className={`text-[10px] tabular-nums font-mono ${
                    sourceTab === 'external'
                      ? 'text-white/80 dark:text-[#1E1E1E]/80 font-bold'
                      : 'text-[#787570] dark:text-[#9F9F9F]'
                  }`}
                >
                  ({(serverCounts as any).external ?? 0})
                </span>
              </button>
            </div>
            ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EDEAE5] dark:bg-[#1E1E1E] border border-[#EBE8E1] dark:border-[#363636] text-xs font-mono text-[#18181B] dark:text-[#EDEDED]">
                <span>🌐 External Curated</span>
                <span className="text-[10px] tabular-nums text-[#787570] dark:text-[#9F9F9F]">
                  ({(serverCounts as any).external ?? serverCounts.all ?? 0})
                </span>
              </div>
              <Link
                href="/candidate/login?redirect=/candidate/jobs"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EBE8E1] dark:border-[#363636] bg-white dark:bg-[#1E1E1E] text-[11px] font-mono text-[#787570] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#EDEDED] transition-colors"
              >
                <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Sign in to access HireQ Direct, Resume ATS & Saved Jobs</span>
              </Link>
            </div>
            )}

            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search by title, technical skills, or company name…"
            />

            {/* Quick Filter Stream Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none [&::-webkit-scrollbar]:hidden pt-0.5">
              {[
                { key: 'all', label: 'All Roles', count: quickCounts.all },
                {
                  key: 'india',
                  label: '🇮🇳 India Tech',
                  count: quickCounts.india,
                  highlight: true,
                },
                {
                  key: 'intern_fresher',
                  label: '🎓 Internships & Fresher',
                  count: quickCounts.internFresher,
                  highlight: true,
                },
                {
                  key: 'worldwide_remote',
                  label: '🌍 Worldwide Remote',
                  count: quickCounts.worldwideRemote,
                  highlight: true,
                },
                {
                  key: 'freelance',
                  label: '⚡ Freelance & Gigs',
                  count: quickCounts.freelance,
                  highlight: true,
                },
                ...(isAuthenticated
                  ? [
                      {
                        key: 'high_match',
                        label: '80%+ Match',
                        count: quickCounts.highMatch,
                        highlight: true,
                      },
                    ]
                  : []),
                { key: 'remote', label: 'All Remote', count: quickCounts.remote },
                ...(isAuthenticated
                  ? [
                      { key: 'saved', label: 'Saved', count: quickCounts.saved },
                      { key: 'applied', label: 'Applied', count: quickCounts.applied },
                    ]
                  : []),
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setQuickFilter(pill.key as QuickFilterKey)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono transition-colors whitespace-nowrap flex-shrink-0 ${
                    quickFilter === pill.key
                      ? 'bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#1E1E1E] font-medium shadow-xs'
                      : 'bg-[#F4F4F5] dark:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#EDEDED] border border-[#E5E7EB] dark:border-[#363636]'
                  }`}
                >
                  {pill.highlight && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  )}
                  <span>{pill.label}</span>
                  <span
                    className={`text-[10px] tabular-nums font-mono ${
                      quickFilter === pill.key
                        ? 'text-white/80 dark:text-[#1E1E1E]/80 font-bold'
                        : 'text-[#787570] dark:text-[#9F9F9F]'
                    }`}
                  >
                    ({pill.count})
                  </span>
                </button>
              ))}
            </div>

            {/* Mobile filters toggle */}
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((o) => !o)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl
                  border border-[#E5E7EB] dark:border-[#363636]
                  bg-[#F8F9FD] dark:bg-[#18181B]
                  text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white
                  transition-colors hover:bg-neutral-100 dark:hover:bg-[#27272A]"
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#18181B] dark:text-white" />
                  Filters
                  {hasActiveFilters && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] text-[10px] font-mono">
                      Active
                    </span>
                  )}
                </span>
                {mobileFiltersOpen ? (
                  <ChevronUp className="h-3.5 w-3.5 text-[#A1A1AA]" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-[#A1A1AA]" />
                )}
              </button>
              <AnimatePresence>
                {mobileFiltersOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden mt-3"
                  >
                    <FilterSidebar
                      className="max-h-[65vh]"
                      filters={filters}
                      onChange={setFilters}
                      locations={locations}
                      experienceOptions={experienceOptions}
                      salaryOptions={salaryOptions}
                      hasActiveFilters={hasActiveFilters}
                      onClearFilters={clearFilters}
                      savedCount={savedJobIds.size}
                      facetCounts={facetCounts}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* ═══ JOB ALERT DISCOVERY / STATUS RIBBON ═══ */}
        {isAuthenticated && (
          <div className="mb-5">
            <JobAlertRibbon
              alerts={alerts}
              onOpenModal={() => setIsAlertModalOpen(true)}
            />
          </div>
        )}

        {/* ═══ RESULT COUNT & SORT BAR ═══ */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 text-xs text-[#71717A] dark:text-[#9F9F9F]">
          <div className="flex items-center gap-3">
            <p>
              Showing{' '}
              <span className="font-semibold text-[#18181B] dark:text-white font-mono">
                {totalFiltered > 0 ? `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, totalFiltered)}` : 0}
              </span>{' '}
              of <span className="font-mono">{totalFiltered.toLocaleString()}</span> open position{totalFiltered !== 1 ? 's' : ''}
              {totalPages > 1 ? ` (page ${page} of ${totalPages})` : ''}
              {isFeedFetching && !isLoading ? ' • Updating…' : ''}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[#18181B] dark:text-white hover:underline transition-colors focus:outline-none font-mono text-[11px]"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
              Sort:
            </span>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as JobSortOption)}
                aria-label="Sort positions by"
                className="appearance-none pl-3 pr-8 py-1.5 rounded-lg text-xs font-mono
                  border border-[#E5E7EB] dark:border-[#363636]
                  bg-white dark:bg-[#262626] text-[#18181B] dark:text-white
                  hover:border-zinc-400 dark:hover:border-zinc-600 focus:outline-none transition-colors cursor-pointer"
              >
                <option value="match">Best Match % (Recommended)</option>
                <option value="newest">Newest First</option>
                <option value="salary_high">Highest Salary</option>
                <option value="company">Company (A-Z)</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#71717A] pointer-events-none" />
            </div>
          </div>
        </div>

        {/* ═══ TWO-COLUMN LAYOUT ═══ */}
        <div className="lg:grid lg:grid-cols-12 lg:gap-8">
          {/* Left: Filters (desktop) */}
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3">
            <div className="lg:sticky lg:top-56">
              <FilterSidebar
                filters={filters}
                onChange={setFilters}
                locations={locations}
                experienceOptions={experienceOptions}
                salaryOptions={salaryOptions}
                hasActiveFilters={hasActiveFilters}
                onClearFilters={clearFilters}
                savedCount={savedJobIds.size}
                facetCounts={facetCounts}
              />
            </div>
          </aside>

          {/* Right: Job results */}
          <main className="lg:col-span-8 xl:col-span-9">
            {isLoading ? (
              <div className="space-y-3.5">
                {[1, 2, 3, 4].map((i) => (
                  <JobCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredAndSortedJobs.length > 0 ? (
              <>
                <ul className="space-y-3.5 list-none p-0 m-0">
                  {filteredAndSortedJobs.map((job, index) => (
                    <li key={job.id}>
                      <JobCard
                        job={job}
                        hasApplied={appliedJobIds.has(job.id)}
                        applicationStatus={appliedJobIds.get(job.id)}
                        onAppliedSuccess={(id) =>
                          setAppliedJobIds((prev) => new Map(prev).set(id, 'applied'))
                        }
                        index={index}
                        isSaved={savedJobIds.has(job.id)}
                        onToggleSave={handleToggleSave}
                        candidateSkills={candidateSkills}
                      />
                    </li>
                  ))}
                </ul>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <button
                      type="button"
                      onClick={() => {
                        setPage((p) => Math.max(1, p - 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      disabled={page <= 1 || isFeedFetching}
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
                              disabled={isFeedFetching}
                              onClick={() => {
                                setPage(item);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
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
                      onClick={() => {
                        setPage((p) => Math.min(totalPages, p + 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      disabled={page >= totalPages || isFeedFetching}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-mono border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors shadow-xs"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <JobsEmptyState
                hasFilters={!!(searchTerm.trim() || hasActiveFilters)}
                onClearFilters={clearFilters}
              />
            )}
          </main>
        </div>
      </div>

      {/* Candidate Job Alerts Modal */}
      <JobAlertModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        candidateSkills={candidateSkills}
        onAlertCreated={(newAlert) => setAlerts((prev) => [newAlert, ...prev])}
      />
    </div>
  );
}

export default function CandidateJobsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      }
    >
      <CandidateJobsContent />
    </Suspense>
  );
}
