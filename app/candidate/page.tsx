'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  Briefcase,
  FileText,
  MessageSquare,
  Search,
  ArrowRight,
  ChevronRight,
  Target,
  Clock,
  Award,
  TrendingUp,
  Calendar,
  Upload,
  Users,
  Zap,
  Shield,
  Brain,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import {
  getCandidateApplications,
  getOpenJobsFeed,
  getCandidateDashboardStats,
  getCandidateProfile,
  getCandidateResume,
  getUnreadCount,
  type CandidateDashboardStats,
  type CandidateApplication,
  type JobDescriptionResponse,
} from '@/lib/api';
import { useRealtimeUpdates } from '@/hooks/useRealtimeUpdates';
import {
  ShareableProfilePill,
  ApplicationFunnelStepper,
  CuratedJobsShelf,
  RecruiterActivityTicker,
  DailyQuestionCard,
  DeadlinesCalendarWidget,
  MarketSalaryBenchmarkCard,
} from '@/components/candidate/home';

/* ═══════════════════════════════════════════
   Skeleton
   ═══════════════════════════════════════════ */
function CandidateHomeSkeleton() {
  const shimmer =
    'relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.5s_infinite] before:bg-gradient-to-r before:from-transparent before:via-black/5 dark:before:via-white/5 before:to-transparent';
  const bar = (w: string, h = 'h-4') =>
    `${h} ${w} rounded-lg bg-[#E5E7EB] dark:bg-[#363636] ${shimmer}`;

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-10 text-center">
          <div className={`${bar('w-32', 'h-4')} mx-auto`} />
          <div className={`${bar('w-80', 'h-10')} mx-auto mt-4`} />
          <div className={`${bar('w-64', 'h-4')} mx-auto mt-3`} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-[#262626] rounded-2xl p-6 border border-[#E5E7EB] dark:border-[#363636] h-36" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-[#262626] rounded-2xl p-6 border border-[#E5E7EB] dark:border-[#363636] h-80" />
          <div className="lg:col-span-3 bg-white dark:bg-[#262626] rounded-2xl p-6 border border-[#E5E7EB] dark:border-[#363636] h-80" />
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   Greeting helper
   ═══════════════════════════════════════════ */
function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/* ═══════════════════════════════════════════
   Activity item status styling
   ═══════════════════════════════════════════ */
const STATUS_COLORS: Record<string, { dot: string; badge: string }> = {
  applied: {
    dot: 'bg-zinc-500',
    badge: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700',
  },
  screening: {
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40',
  },
  interview: {
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40',
  },
  offer: {
    dot: 'bg-emerald-600',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/50 font-semibold',
  },
  hired: {
    dot: 'bg-emerald-500',
    badge: 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] font-semibold',
  },
  rejected: {
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40',
  },
};

function formatTimeAgo(dateStr?: string): string {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/* ═══════════════════════════════════════════
   Main Page
   ═══════════════════════════════════════════ */
export default function CandidateHomePage() {
  const { user, setUnreadMessagesCount } = useStore();
  const [isLoading, setIsLoading] = useState(true);

  const [dashStats, setDashStats] = useState<CandidateDashboardStats | null>(null);
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [openJobs, setOpenJobs] = useState<JobDescriptionResponse[]>([]);
  const [openJobsTotal, setOpenJobsTotal] = useState<number>(0);
  const [profile, setProfile] = useState<any>(null);
  const [resumeSkills, setResumeSkills] = useState<string[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [stageFilter, setStageFilter] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsRes, appsRes, feedRes, profileRes, resumeRes, unreadRes] = await Promise.all([
        getCandidateDashboardStats().catch(() => null),
        getCandidateApplications().catch(() => ({ applications: [] })),
        getOpenJobsFeed({ page: 1, limit: 24, sort_by: 'match' }).catch(() => null),
        getCandidateProfile().catch(() => null),
        getCandidateResume().catch(() => null),
        getUnreadCount().catch(() => ({ unread_count: 0 })),
      ]);
      if (statsRes) setDashStats(statsRes);
      setApplications(appsRes.applications || []);
      setOpenJobs(feedRes?.jobs || []);
      setOpenJobsTotal(feedRes?.total || (feedRes?.jobs?.length ?? 0));
      if (profileRes) setProfile(profileRes);
      const normResume = resumeRes && ('resume' in resumeRes) ? resumeRes.resume : resumeRes;
      setResumeSkills(normResume?.parsed_data?.skills || []);
      const unread = unreadRes.unread_count || 0;
      setUnreadCount(unread);
      setUnreadMessagesCount(unread);
    } catch (err) {
      console.error('Failed to fetch candidate data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [setUnreadMessagesCount]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useRealtimeUpdates({
    onEvent: (event) => {
      if ([
        'application_update',
        'application_status_changed',
        'pipeline_status_changed',
        'new_message',
        'messages_read',
        'interview_scheduled',
      ].includes(event.type)) {
        fetchData();
      }
    },
  });

  /* ── Derived ── */
  const firstName = (profile?.name || user?.name || 'there').split(' ')[0];
  const totalApps = dashStats?.total ?? applications.length;
  const appliedCount = applications.filter((a) => a.status === 'applied').length;
  const screeningCount = applications.filter((a) => a.status === 'screening').length;
  const interviewCount = dashStats?.interview ?? applications.filter((a) => a.status === 'interview').length;
  const offerCount = dashStats?.offers ?? applications.filter((a) => a.status === 'offer').length;
  const upcomingInterviews = dashStats?.upcoming_interviews ?? [];

  const combinedSkills = useMemo(() => {
    return Array.from(new Set([...(profile?.skills || []), ...resumeSkills].filter(Boolean)));
  }, [profile?.skills, resumeSkills]);

  const appliedJobIds = useMemo(() => {
    return new Map(applications.map((a) => [a.job_id || a.id, a.status || 'applied']));
  }, [applications]);

  const displayedApps = useMemo(() => {
    let list = [...applications];
    if (stageFilter) {
      list = list.filter((a) => a.status === stageFilter);
    }
    return list
      .sort((a, b) => new Date(b.applied_at || b.created_at || 0).getTime() - new Date(a.applied_at || a.created_at || 0).getTime())
      .slice(0, 5);
  }, [applications, stageFilter]);

  if (isLoading) return <CandidateHomeSkeleton />;

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">

        {/* ═══════════════════════════════════
            HERO — Architectural Greeting + Actions
           ═══════════════════════════════════ */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative mb-8"
        >
          <div className="relative rounded-3xl bg-white dark:bg-[#262626] border border-[#E5E7EB] dark:border-[#363636] p-7 sm:p-10 shadow-xs overflow-hidden">
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="flex-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4F4F5] dark:bg-[#2F2F31] border border-[#E5E7EB] dark:border-[#363636] text-[#71717A] dark:text-[#9F9F9F] text-xs font-mono uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {getGreeting()} • Candidate Workspace
                  </div>
                  <ShareableProfilePill
                    userName={profile?.name || user?.name}
                    publicSlug={profile?.public_slug}
                    isPublic={profile?.is_public_profile}
                  />
                </div>
                
                <h1 className="font-editorial-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-[#18181B] dark:text-[#EDEDED] leading-[1.15] mb-3">
                  {firstName !== 'there' ? (
                    <>Hey {firstName}, let&apos;s find your next role.</>
                  ) : (
                    <>Your career trajectory, clearly aligned.</>
                  )}
                </h1>
                
                <p className="text-[#71717A] dark:text-[#9F9F9F] text-sm sm:text-base leading-relaxed mb-6">
                  {totalApps > 0
                    ? `You have ${totalApps} active application${totalApps > 1 ? 's' : ''}${interviewCount > 0 ? ` and ${interviewCount} interview${interviewCount > 1 ? 's' : ''} in progress` : ''}. Review updates, submit materials, and track recruiter feedback.`
                    : 'Explore open jobs, check your ATS resume score, and manage your profile.'}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/candidate/jobs"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-[#EDEDED] dark:text-[#1E1E1E] dark:hover:bg-white transition-colors shadow-xs"
                  >
                    <Search className="h-3.5 w-3.5" />
                    Explore Open Positions
                  </Link>
                  <Link
                    href="/candidate/resume"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Manage Resume
                  </Link>
                </div>
              </div>

              {/* Right side — Architectural Key Metrics */}
              <div className="grid grid-cols-2 gap-3 w-full sm:w-72 flex-shrink-0">
                {[
                  { label: 'Applications', value: totalApps, icon: FileText },
                  { label: 'Interviews', value: interviewCount, icon: Users },
                  { label: 'Offers', value: offerCount, icon: Award },
                  { label: 'Open Jobs', value: openJobsTotal || openJobs.length, icon: Briefcase },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] p-4 transition-colors"
                  >
                    <stat.icon className="h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F] mb-2" />
                    <p className="text-2xl font-bold font-mono tabular-nums text-[#18181B] dark:text-white">{stat.value}</p>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* ═══════════════════════════════════
            APPLICATION FUNNEL STEPPER
           ═══════════════════════════════════ */}
        <div className="mb-8">
          <ApplicationFunnelStepper
            total={totalApps}
            applied={appliedCount}
            screening={screeningCount}
            interview={interviewCount}
            offers={offerCount}
            activeStage={stageFilter}
            onSelectStage={setStageFilter}
          />
        </div>

        {/* ═══════════════════════════════════
            LIVE RECRUITER ACTIVITY SIGNALS
           ═══════════════════════════════════ */}
        <div className="mb-8">
          <RecruiterActivityTicker
            applications={applications}
            upcomingInterviews={upcomingInterviews}
            unreadMessagesCount={unreadCount}
          />
        </div>

        {/* ═══════════════════════════════════
            TODAY'S CURATED MATCHES (TOP 3)
           ═══════════════════════════════════ */}
        <div className="mb-8">
          <CuratedJobsShelf
            jobs={openJobs}
            candidateSkills={combinedSkills}
            appliedJobIds={appliedJobIds}
            onAppliedSuccess={() => fetchData()}
          />
        </div>

        {/* ═══════════════════════════════════
            PAIR 1: RECENT APPLICATIONS & DAILY INTERVIEW PRACTICE
           ═══════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 items-stretch">
          {/* Application Pipeline Activity (Filtered by Stepper) */}
          <div className="bg-white dark:bg-[#262626] border border-[#E5E7EB] dark:border-[#363636] rounded-2xl overflow-hidden shadow-xs h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between p-5 border-b border-[#E5E7EB] dark:border-[#363636]">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#71717A]" />
                  <h2 className="font-semibold text-xs uppercase tracking-wider text-[#18181B] dark:text-white font-mono">
                    Recent Applications
                  </h2>
                  {stageFilter && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]">
                      {stageFilter}
                    </span>
                  )}
                </div>
                <Link
                  href="/candidate/applications"
                  className="text-xs text-[#71717A] hover:text-[#18181B] dark:hover:text-white flex items-center gap-1 transition-colors font-medium"
                >
                  All Applications <ChevronRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="p-4">
                {displayedApps.length > 0 ? (
                  <div className="space-y-2">
                    {displayedApps.map((app, i) => {
                      const colors = STATUS_COLORS[app.status] || STATUS_COLORS.applied;
                      return (
                        <Link
                          key={app.id || i}
                          href={`/candidate/applications/${app.id}`}
                          className="group flex items-start gap-3 p-3 rounded-xl hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors border border-transparent hover:border-[#E5E7EB] dark:hover:border-[#27272A]"
                        >
                          <div className="mt-1 flex-shrink-0">
                            <div className={`w-2 h-2 rounded-full ${colors.dot}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-[#18181B] dark:text-white truncate">
                              {app.job_title || app.title || 'Application'}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider ${colors.badge}`}>
                                {app.status}
                              </span>
                              <span className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] font-mono">
                                {formatTimeAgo(app.applied_at || app.created_at)}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="h-3.5 w-3.5 text-[#A1A1AA] flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-10 text-[#71717A] dark:text-[#9F9F9F]">
                    <FileText className="h-6 w-6 mx-auto mb-2 opacity-30" />
                    <p className="text-xs font-medium">No recent applications in this stage</p>
                    <p className="text-[11px] text-[#A1A1AA] dark:text-[#71717A] mt-0.5">
                      Submitted applications will appear here
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Stage filter footer indicator */}
            <div className="p-3.5 bg-[#F8F9FD] dark:bg-[#18181B] border-t border-[#E5E7EB] dark:border-[#363636] flex items-center justify-between text-xs text-[#71717A] dark:text-[#9F9F9F]">
              <span>Filter: <strong className="text-[#18181B] dark:text-white capitalize">{stageFilter || 'All Stages'}</strong></span>
              {stageFilter && (
                <button
                  type="button"
                  onClick={() => setStageFilter(null)}
                  className="text-[11px] text-[#18181B] dark:text-white underline hover:no-underline font-mono"
                >
                  Reset filter
                </button>
              )}
            </div>
          </div>

          {/* Daily Interview Question of the Day */}
          <DailyQuestionCard
            candidateSkills={combinedSkills}
            className="h-full flex flex-col justify-between"
          />
        </div>

        {/* ═══════════════════════════════════
            PAIR 2: DEADLINES, DRIVES & MARKET BENCHMARKS
           ═══════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 items-stretch">
          {/* Deadlines & Hiring Drives Calendar */}
          <DeadlinesCalendarWidget
            applications={applications}
            upcomingInterviews={upcomingInterviews}
            openJobs={openJobs}
            className="h-full"
          />

          {/* Market Salary & In-Demand Skills Benchmark */}
          <MarketSalaryBenchmarkCard
            candidateSkills={combinedSkills}
            targetRole={profile?.title || profile?.headline || 'Software Engineer'}
            openJobs={openJobs}
            className="h-full"
          />
        </div>

        {/* ═══════════════════════════════════
            CAREER TOOLKIT & QUICK ACCESS
           ═══════════════════════════════════ */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Target className="h-4 w-4 text-[#71717A]" />
            <h2 className="font-semibold text-xs uppercase tracking-wider text-[#18181B] dark:text-white font-mono">
              Career Toolkit
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {[
              {
                title: 'Resume Manager',
                desc: 'Upload and check ATS score',
                icon: FileText,
                href: '/candidate/resume',
                cta: 'Manage',
              },
              {
                title: 'ATS Insights',
                desc: 'Score breakdown and tips',
                icon: Brain,
                href: '/candidate/resume/insights',
                cta: 'View Insights',
              },
              {
                title: 'Messages',
                desc: unreadCount > 0 ? `${unreadCount} unread note` : 'Recruiter channel',
                icon: MessageSquare,
                href: '/candidate/messages',
                badge: unreadCount,
                cta: 'Open Chat',
              },
              {
                title: 'My Profile',
                desc: 'Experience and public link',
                icon: Target,
                href: '/candidate/profile',
                cta: 'Edit Profile',
              },
            ].map((item) => (
              <Link key={item.title} href={item.href} className="group block h-full">
                <div className="relative h-full bg-white dark:bg-[#262626] border border-[#E5E7EB] dark:border-[#363636] rounded-2xl p-4 sm:p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white mb-3">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <p className="font-semibold text-[#18181B] dark:text-white text-xs sm:text-sm">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5 leading-snug">
                      {item.desc}
                    </p>
                  </div>
                  {item.badge ? (
                    <span className="absolute top-4 right-4 min-w-[18px] h-4.5 px-1 rounded-full bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] text-[10px] font-mono font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#18181B] dark:text-white mt-4 group-hover:underline">
                      {item.cta}
                      <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ═══════════════════════════════════
            PLATFORM CAPABILITIES
           ═══════════════════════════════════ */}
        <section>
          <div className="bg-white dark:bg-[#262626] border border-[#E5E7EB] dark:border-[#363636] rounded-2xl p-6 shadow-xs">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { icon: Brain, label: 'Semantic Matching', desc: 'Vector cosine distance against live requirements' },
                { icon: Shield, label: 'Deterministic ATS', desc: 'Strict entity extraction without hallucinatory bias' },
                { icon: TrendingUp, label: 'Pipeline Transparency', desc: 'Real-time recruiter event notifications' },
                { icon: Zap, label: 'Direct Application', desc: 'One-click submission with instant status logging' },
              ].map((feat) => (
                <div key={feat.label} className="text-left">
                  <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white mb-2.5">
                    <feat.icon className="h-3.5 w-3.5" />
                  </div>
                  <p className="font-semibold text-xs text-[#18181B] dark:text-white">{feat.label}</p>
                  <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5 leading-snug">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
