'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  FileText,
  Clock,
  Search,
  Users,
  Gift,
  XCircle,
  ChevronRight,
  Upload,
  Target,
  Building,
  Calendar,
  Lightbulb,
  BookOpen,
  Sparkles,
  MessageSquare,
  Zap,
  ArrowRight,
  Briefcase,
  ShieldCheck,
  Play,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import {
  getCandidateApplications,
  getOpenJobsFeed,
  getCandidateProfile,
  getCandidateDashboardStats,
  getCandidateResume,
  getCandidateResumes,
  getResumeInsights,
  type CandidateApplication,
  type CandidateDashboardStats,
} from '@/lib/api';
import { useRealtimeUpdates } from '@/hooks/useRealtimeUpdates';
import {
  KpiCard,
  DashboardSection,
  EmptyState,
  PipelineStepper,
  ApplicationListItem,
  SkeletonDashboard,
  NextBestActionCard,
  DashboardMetricsRibbon,
  DashboardProfileStrip,
  type ProfileTabId,
} from '@/components/candidate/dashboard';

/* ────────────────────────────────────────────
 *  Types & config
 * ──────────────────────────────────────────── */

interface DashboardStats {
  total: number;
  pending: number;
  screening: number;
  interview: number;
  offers: number;
  hired: number;
  rejected: number;
}

const kpiConfig = [
  { key: 'total', label: 'Total', icon: FileText },
  { key: 'pending', label: 'Under Review', icon: Clock },
  { key: 'screening', label: 'Screening', icon: Search },
  { key: 'interview', label: 'Interview', icon: Users },
  { key: 'offers', label: 'Offers', icon: Gift },
  { key: 'hired', label: 'Hired', icon: Target },
  { key: 'rejected', label: 'Declined', icon: XCircle },
];

const pipelineStages = [
  { key: 'applied', label: 'Applied', icon: FileText },
  { key: 'screening', label: 'Screening', icon: Search },
  { key: 'interview', label: 'Interview', icon: Users },
  { key: 'offer', label: 'Offer', icon: Gift },
];



/* ────────────────────────────────────────────
 *  SVG Progress Ring component
 * ──────────────────────────────────────────── */

function ProfileRing({ percent }: { percent: number }) {
  const r = 40;
  const circ = 2 * Math.PI * r;
  const offset = circ - (circ * percent) / 100;

  return (
    <div className="relative w-24 h-24 mx-auto">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        {/* Track */}
        <circle
          cx="50" cy="50" r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          className="text-[#E5E7EB] dark:text-[#27272A]"
        />
        {/* Progress */}
        <motion.circle
          cx="50" cy="50" r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.7, ease: 'easeOut', delay: 0.2 }}
          strokeDasharray={circ}
          className="text-[#18181B] dark:text-white"
        />
      </svg>
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold font-mono text-[#18181B] dark:text-white tabular-nums">{percent}%</span>
        <span className="text-[9px] font-mono text-[#71717A] dark:text-[#9F9F9F] uppercase tracking-wider font-medium">Ready</span>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────
 *  Main Dashboard Page
 * ──────────────────────────────────────────── */

export default function CandidateDashboardPage() {
  const { user, setUser, primaryAtsScore, setPrimaryAtsScore } = useStore();
  const [stats, setStats] = useState<DashboardStats>({
    total: 0, pending: 0, screening: 0, interview: 0, offers: 0, hired: 0, rejected: 0,
  });
  const [recommendedJobs, setRecommendedJobs] = useState<any[]>([]);
  const [recentApplications, setRecentApplications] = useState<any[]>([]);
  const [upcomingInterviews, setUpcomingInterviews] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [resumeData, setResumeData] = useState<any>(null);
  const [atsScore, setAtsScore] = useState<number | null>(primaryAtsScore);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [activeProfileTab, setActiveProfileTab] = useState<ProfileTabId>('overview');
  const [isProfileExpanded, setIsProfileExpanded] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [statsData, appsData, feedData, profileData, resumeRes, resumesList] = await Promise.all([
        getCandidateDashboardStats().catch(() => null),
        getCandidateApplications(),
        getOpenJobsFeed({ page: 1, limit: 8, sort_by: 'match' }).catch(() => null),
        getCandidateProfile().catch(() => null),
        getCandidateResume().catch(() => null),
        getCandidateResumes().catch(() => []),
      ]);

      let activeResumeObj: any = null;
      if (resumesList && resumesList.length > 0) {
        activeResumeObj = resumesList.find((r) => r.is_primary) || resumesList[0];
      } else if (resumeRes) {
        activeResumeObj = ('resume' in resumeRes && resumeRes.resume) ? resumeRes.resume : resumeRes;
      }
      setResumeData(activeResumeObj);

      if (activeResumeObj?.id) {
        getResumeInsights(activeResumeObj.id)
          .then((ins) => {
            const avg = Math.round((ins.match_score + ins.keyword_coverage + ins.formatting_health) / 3);
            setAtsScore(avg);
            setPrimaryAtsScore(avg);
          })
          .catch(() => {});
      } else {
        setAtsScore(null);
      }

      // Use backend stats if available, fallback to client-side computation
      if (statsData) {
        setStats(statsData);
        setUpcomingInterviews(statsData.upcoming_interviews || []);
      } else {
        const apps = appsData.applications || [];
        const total = apps.length;
        const pending = apps.filter((a: CandidateApplication) => a.status === 'applied').length;
        const screening = apps.filter((a: CandidateApplication) => a.status === 'screening').length;
        const interview = apps.filter((a: CandidateApplication) => a.status === 'interview').length;
        const offers = apps.filter((a: CandidateApplication) => a.status === 'offer').length;
        const hired = apps.filter((a: CandidateApplication) => a.status === 'hired').length;
        const rejected = apps.filter((a: CandidateApplication) => a.status === 'rejected').length;
        setStats({ total, pending, screening, interview, offers, hired, rejected });
      }

      const apps = appsData.applications || [];
      setRecommendedJobs(feedData?.jobs || []);
      setRecentApplications(apps.slice(0, 5));
      setProfile(profileData);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setIsLoading(true);
    fetchData();
  }, [fetchData]);

  // Re-fetch when application status changes via WebSocket
  useRealtimeUpdates({
    onEvent: (event) => {
      if ([
        'application_status_changed',
        'pipeline_status_changed',
        'application_update',
        'interview_scheduled',
      ].includes(event.type)) {
        fetchData();
      }
    },
  });

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') fetchData();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchData]);

  /* ── Derived data ── */
  const profileChecks = [
    { key: 'name', label: 'Full name verified', done: !!(profile?.name || user?.name) },
    { key: 'email', label: 'Primary email verified', done: !!(profile?.email || user?.email) },
    { key: 'phone', label: 'Direct phone contact', done: !!profile?.phone },
    { key: 'resume', label: 'Resume on file', done: !!(resumeData?.id || profile?.resume_url) },
  ];

  const skillGapAnalytics = useMemo(() => {
    const candSkills = new Set<string>(
      [...(profile?.skills || []), ...(resumeData?.parsed_data?.skills || [])]
        .map((s: string) => s.toLowerCase().trim())
        .filter(Boolean)
    );
    const freq = new Map<string, { name: string; count: number; matched: boolean }>();
    recommendedJobs.forEach((job) => {
      const reqs = job.required_skills || job.skills || [];
      reqs.forEach((skill: string) => {
        const clean = (skill || '').trim();
        const key = clean.toLowerCase();
        if (!clean) return;
        const matched = candSkills.has(key);
        const prev = freq.get(key);
        freq.set(key, { name: prev?.name || clean, count: (prev?.count || 0) + 1, matched });
      });
    });
    const all = Array.from(freq.values()).sort((a, b) => b.count - a.count);
    return {
      missing: all.filter((s) => !s.matched).slice(0, 6),
      matched: all.filter((s) => s.matched).slice(0, 6),
      coveragePct: all.length > 0 ? Math.round((all.filter((s) => s.matched).length / all.length) * 100) : 0,
    };
  }, [recommendedJobs, profile?.skills, resumeData?.parsed_data?.skills]);
  const completedChecks = profileChecks.filter((c) => c.done).length;
  const profilePercent = profileChecks.length ? Math.round((completedChecks / profileChecks.length) * 100) : 0;
  const maxStat = Math.max(stats.total, 1);

  const pipelineCounts = pipelineStages.map((s) => ({
    ...s,
    count:
      s.key === 'offer' ? stats.offers :
        s.key === 'applied' ? stats.pending :
          stats[s.key as keyof DashboardStats] as number,
  }));

  const contextTip = (() => {
    if (stats.total === 0) return 'Submit applications to populate your real-time stage progression';
    if (stats.interview > 0) return `You have ${stats.interview} active interview${stats.interview > 1 ? 's' : ''} scheduled`;
    if (stats.screening > 0) return 'Screening review in progress by hiring teams';
    if (stats.pending > 0) return `${stats.pending} application${stats.pending > 1 ? 's' : ''} pending initial evaluation`;
    return 'Explore open jobs to find your next opportunity';
  })();

  const filteredApplications = useMemo(() => {
    if (!selectedStage) return recentApplications;
    return recentApplications.filter((app: CandidateApplication) => {
      if (selectedStage === 'applied') return app.status === 'applied';
      if (selectedStage === 'screening') return app.status === 'screening';
      if (selectedStage === 'interview') return app.status === 'interview';
      if (selectedStage === 'offer') return app.status === 'offer' || app.status === 'hired';
      return true;
    });
  }, [recentApplications, selectedStage]);

  const firstName = (profile?.name || user?.name || 'there').split(' ')[0];

  /* ── Loading state ── */
  if (isLoading) return <SkeletonDashboard />;

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">

        {/* ═══ HEADER ═══ */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-8"
        >
          <div className="lg:col-span-8">
            <h1 className="text-2xl sm:text-3xl font-normal font-serif text-[#18181B] dark:text-[#EDEDED] tracking-tight">
              Welcome back, {firstName}
            </h1>
            <p className="text-xs sm:text-sm text-[#787570] dark:text-[#9F9F9F] mt-1">
              Real-time pipeline monitoring, ATS compatibility analytics, and stage expectations.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap items-center gap-2.5 lg:justify-end">
            <Link
              href="/candidate/resume"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#2F2F31] text-[#18181B] dark:text-[#EDEDED] hover:bg-[#F4F4F5] dark:hover:bg-[#363638] transition-colors shadow-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              Update Resume
            </Link>
            <Link
              href="/candidate/jobs"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-[#EDEDED] dark:text-[#1E1E1E] dark:hover:bg-white transition-colors shadow-xs"
            >
              Explore Roles
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>

        {/* ═══ HORIZONTALLY SCROLLABLE PROFILE TABS (VIEW & INLINE EDIT) ═══ */}
        <DashboardProfileStrip
          profile={profile}
          fallbackUser={user}
          activeTab={activeProfileTab}
          onActiveTabChange={setActiveProfileTab}
          isExpanded={isProfileExpanded}
          onExpandedChange={setIsProfileExpanded}
          onProfileUpdated={(updated) => {
            setProfile(updated);
            if (user && updated.name && updated.name !== user.name) {
              setUser({ ...user, name: updated.name });
            }
          }}
        />

        {/* ═══ NEXT BEST ACTION CARD ═══ */}
        <NextBestActionCard
          stats={stats}
          upcomingInterviews={upcomingInterviews}
          profile={profile}
          resumeData={resumeData}
          jobsCount={recommendedJobs.length}
        />

        {/* ═══ EXECUTIVE METRICS RIBBON ═══ */}
        <DashboardMetricsRibbon
          stats={stats}
          atsScore={atsScore}
          upcomingCount={upcomingInterviews.length}
        />

        {/* ═══ ROW 1: Operations & Pipeline ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch mb-6 lg:mb-8">
          <div className="lg:col-span-7">
            <PipelineStepper
              stages={pipelineCounts}
              contextTip={contextTip}
              selectedStage={selectedStage}
              onSelectStage={setSelectedStage}
              className="h-full"
            />
          </div>
          <div className="lg:col-span-5">
            <DashboardSection title="Scheduled Interviews" icon={Calendar} card divider className="h-full">
              {upcomingInterviews.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="No interviews scheduled"
                  subtitle="Invitations and confirmed rounds with hiring teams will appear here."
                  actionLabel="View Applications"
                  actionHref="/candidate/applications"
                />
              ) : (
                <div className="space-y-2.5">
                  {upcomingInterviews.map((interview: CandidateDashboardStats['upcoming_interviews'][number]) => (
                    <div
                      key={interview.application_id}
                      className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
                            <Calendar className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <Link href={`/candidate/applications/${interview.application_id}`}>
                              <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate hover:underline">
                                {interview.job_title}
                              </p>
                            </Link>
                            {interview.company && (
                              <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] truncate mt-0.5">
                                {interview.company}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-700 dark:text-emerald-400 uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-800/40 rounded px-1.5 py-0.5 flex-shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Confirmed
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-[#E5E7EB] dark:border-[#363636] mt-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof window !== 'undefined') {
                              const prompt = `I am preparing for an interview for ${interview.job_title}${interview.company ? ` at ${interview.company}` : ''}. Can you conduct a technical mock interview with me and give me real-time feedback?`;
                              window.dispatchEvent(
                                new CustomEvent('open-candidate-chat', {
                                  detail: { prompt },
                                })
                              );
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium border border-emerald-300 dark:border-emerald-800 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors shadow-2xs"
                        >
                          <Play className="h-2.5 w-2.5 fill-current" />
                          Practice Interview
                        </button>
                        <Link
                          href={`/candidate/applications/${interview.application_id}`}
                          className="text-[11px] font-medium text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white transition-colors"
                        >
                          Details →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </DashboardSection>
          </div>
        </div>

        {/* ═══ ROW 2: Applications & Profile Status ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch mb-6 lg:mb-8">
          <div className="lg:col-span-7">
            <DashboardSection
              title={
                selectedStage
                  ? `Applications (${selectedStage.toUpperCase()})`
                  : 'Recent Applications'
              }
              icon={FileText}
              actionLabel="View All"
              actionHref="/candidate/applications"
              card
              divider
              className="h-full"
            >
              {filteredApplications.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title={selectedStage ? `No ${selectedStage} applications` : 'No active applications'}
                  subtitle={
                    selectedStage
                      ? `You do not have any applications currently in the ${selectedStage} stage.`
                      : 'Explore open positions and submit your profile.'
                  }
                  actionLabel={selectedStage ? 'Show All Applications' : 'Browse Jobs'}
                  actionHref={selectedStage ? undefined : '/candidate/jobs'}
                  onAction={selectedStage ? () => setSelectedStage(null) : undefined}
                />
              ) : (
                <div className="space-y-1">
                  {filteredApplications.map((app: CandidateApplication, i: number) => (
                    <ApplicationListItem
                      key={app.id}
                      id={app.id}
                      jobTitle={app.job_title || 'Application'}
                      company={app.company}
                      status={app.status}
                      updatedAt={app.updated_at || app.applied_at}
                      index={i}
                    />
                  ))}
                </div>
              )}
            </DashboardSection>
          </div>

          <div className="lg:col-span-5">
            <DashboardSection title="Profile Completeness" icon={Target} card divider className="h-full">
              <ProfileRing percent={profilePercent} />

              <ul className="mt-5 space-y-2">
                {profileChecks.map((check) => (
                  <li key={check.key} className="flex items-center gap-2.5 text-xs">
                    {check.done ? (
                      <span className="flex-shrink-0 w-4.5 h-4.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </span>
                    ) : (
                      <span className="flex-shrink-0 w-4.5 h-4.5 rounded-full border border-[#E5E7EB] dark:border-[#363636]" />
                    )}
                    <span className={check.done ? 'text-[#18181B] dark:text-white font-medium' : 'text-[#71717A] dark:text-[#9F9F9F]'}>
                      {check.label}
                    </span>
                  </li>
                ))}
              </ul>

              <Link
                href="/candidate/profile"
                className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs"
              >
                Configure Profile
                <ArrowRight className="h-3 w-3" />
              </Link>
            </DashboardSection>
          </div>
        </div>

        {/* ═══ ROW 3: Recommended Roles & Market Skill Gap Analytics (Compact) ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-7">
            <DashboardSection
              title="Recommended Roles"
              icon={Sparkles}
              actionLabel="Explore All"
              actionHref="/candidate/jobs"
              card
              divider
              className="h-full"
            >
              {recommendedJobs.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No matched positions"
                  subtitle="Upload your resume to get personalized recommendations."
                  actionLabel="Upload Resume"
                  actionHref="/candidate/resume"
                  secondaryLabel="Browse all open jobs"
                  secondaryHref="/candidate/jobs"
                />
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {recommendedJobs.slice(0, 4).map((job) => (
                    <div
                      key={job.id}
                      className="group p-3 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] hover:border-zinc-400 dark:hover:border-zinc-600 transition-all shadow-xs flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
                            <Building className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0">
                            <Link href={`/candidate/jobs/${job.id}`}>
                              <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate hover:underline">
                                {job.title}
                              </p>
                            </Link>
                            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] truncate">
                              {[job.company, job.location].filter(Boolean).join(' · ') || 'Open Role'}
                            </p>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-800/40 rounded px-1.5 py-0.5 flex-shrink-0">
                          {job.match_score && job.match_score > 0
                            ? `${job.match_score}%`
                            : job.is_india
                            ? 'India'
                            : 'Match'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0 overflow-hidden">
                          {(job.skills || []).slice(0, 2).map((skill: string) => (
                            <span
                              key={skill}
                              className="text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F] bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded px-1.5 py-0.5 truncate max-w-[90px]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Link
                            href={`/candidate/resume/insights?tab=job-match&jobId=${job.id}`}
                            className="text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white"
                          >
                            ATS Fit
                          </Link>
                          <Link
                            href={`/candidate/jobs/${job.id}`}
                            className="text-[11px] font-medium text-[#18181B] dark:text-white inline-flex items-center gap-0.5 hover:translate-x-0.5 transition-transform"
                          >
                            View <ChevronRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </DashboardSection>
          </div>

          <div className="lg:col-span-5">
            <DashboardSection
              title="Market Skill Gap Analytics"
              icon={Target}
              actionLabel="ATS Studio"
              actionHref="/candidate/resume/insights"
              card
              divider
              className="h-full"
            >
              <div className="space-y-3">
                <div className="px-3 py-2.5 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <p className="text-lg font-bold font-mono text-[#18181B] dark:text-white">
                      {skillGapAnalytics.coveragePct}%
                    </p>
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                      Skill Coverage
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                    {skillGapAnalytics.matched.length} matched · {skillGapAnalytics.missing.length} gaps
                  </span>
                </div>

                {skillGapAnalytics.missing.length > 0 && (
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-1.5">
                      Top Requested Skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {skillGapAnalytics.missing.slice(0, 4).map((s) => (
                        <span
                          key={s.name}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-mono bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40"
                        >
                          + {s.name} ({s.count})
                        </span>
                      ))}
                      {skillGapAnalytics.missing.length > 4 && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                          +{skillGapAnalytics.missing.length - 4} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E5E7EB] dark:border-[#363636]">
                  <Link
                    href="/candidate/resume/insights"
                    className="flex items-center justify-between px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors text-xs font-medium"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <ShieldCheck className="h-3.5 w-3.5 flex-shrink-0" />
                      <span className="truncate">
                        {atsScore !== null ? `ATS: ${atsScore}%` : 'ATS Studio'}
                      </span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#A1A1AA] flex-shrink-0" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProfileTab('skills');
                      setIsProfileExpanded(true);
                      document.getElementById('dashboard-profile-strip')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors text-xs font-medium text-left"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Zap className="h-3.5 w-3.5 flex-shrink-0" />
                      <span className="truncate">Edit Skills</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#A1A1AA] flex-shrink-0" />
                  </button>
                </div>
              </div>
            </DashboardSection>
          </div>
        </div>
      </div>
    </div>
  );
}
