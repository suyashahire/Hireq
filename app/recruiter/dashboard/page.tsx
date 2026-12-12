'use client';

import { useMemo, useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import Link from 'next/link';
import { Users, FileText, MessageSquare, TrendingUp, Award, Calendar, Cloud, HardDrive, RefreshCw, BarChart3, Sparkles, ArrowRight, Crown, Briefcase, Clock, Timer, CheckCircle2 } from 'lucide-react';
import { SkillsDistributionChart, ScoreDistributionChart, PerformanceTrendChart } from '@/components/features/Charts';
import { useStore, type Resume } from '@/store/useStore';
import * as api from '@/lib/api';
import RealtimeIndicator from '@/components/features/RealtimeIndicator';
import { DashboardSkeleton } from '@/components/ui/Skeleton';

export default function DashboardPage() {
  const router = useRouter();
  const { user, resumes, filteredResumes, interviews, useRealApi, isAuthenticated, setResumes, setFilteredResumes, jobs, candidateJobAssignments, assignCandidateToJob, hasFetchedSessionData, setHasFetchedSessionData } = useStore();
  const [apiStats, setApiStats] = useState<api.DashboardStats | null>(null);

  useEffect(() => {
    if (user && user.role === 'candidate') {
      router.replace('/candidate/dashboard');
    }
  }, [user, router]);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [isLoadingResumes, setIsLoadingResumes] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Fetch screening results from all jobs (with proper scores)
  const candidateJobAssignmentsRef = useRef(candidateJobAssignments);
  candidateJobAssignmentsRef.current = candidateJobAssignments;
  const assignCandidateToJobRef = useRef(assignCandidateToJob);
  assignCandidateToJobRef.current = assignCandidateToJob;

  const fetchScreeningResultsFromApi = useCallback(async () => {
    setIsLoadingResumes(true);
    try {
      // Fetch all jobs first
      const jobsData = await api.getJobDescriptions();
      
      if (jobsData && jobsData.length > 0) {
        const allScreenedResumes: Resume[] = [];
        const allResumes: Resume[] = [];
        
        // Fetch screening results for all jobs in parallel
        const screeningPromises = jobsData.map(job =>
          api.getScreeningResults(job.id).catch(() => [])
        );
        const allResults = await Promise.all(screeningPromises);
        
        allResults.forEach((screeningResults, index) => {
          const job = jobsData[index];
          if (screeningResults && screeningResults.length > 0) {
            const resultsWithJob = screeningResults.map((r: api.ResumeWithScore) => ({
              id: r.id,
              name: r.name || 'Unknown',
              email: r.email || '',
              phone: r.phone || '',
              skills: r.skills || [],
              education: r.education || '',
              experience: r.experience || '',
              score: r.score || 0,
              skillMatches: r.skill_matches || [],
              jobId: job.id
            }));
            allScreenedResumes.push(...resultsWithJob);
          }
        });
        
        // Also fetch all resumes for total count
        const resumesData = await api.getResumes();
        if (resumesData && resumesData.length > 0) {
          const mappedResumes = resumesData.map((r: api.ResumeResponse) => ({
            id: r.id,
            name: r.parsed_data?.name || 'Unknown',
            email: r.parsed_data?.email || '',
            phone: r.parsed_data?.phone || '',
            skills: r.parsed_data?.skills || [],
            education: r.parsed_data?.education || '',
            experience: r.parsed_data?.experience || '',
            score: 0,
            skillMatches: []
          }));
          allResumes.push(...mappedResumes);
        }
        
        // Merge: use screened resume data if available, otherwise use raw resume data
        const resumeMap = new Map();
        allResumes.forEach(r => resumeMap.set(r.id, r));
        allScreenedResumes.forEach(r => resumeMap.set(r.id, r)); // Screened overrides
        
        const mergedResumes = Array.from(resumeMap.values());
        const screenedOnly = mergedResumes.filter(r => r.score > 0);
        
        setResumes(mergedResumes);
        setFilteredResumes(screenedOnly);

        // Auto-create candidateJobAssignments for screening results that don't have one
        allScreenedResumes.forEach((r) => {
          if (r.jobId) {
            const existing = candidateJobAssignmentsRef.current.some(
              a => a.candidateId === r.id && a.jobId === r.jobId
            );
            if (!existing) {
              assignCandidateToJobRef.current(r.id, r.jobId, r.score || 0);
            }
          }
        });
      } else {
        // No jobs found - still fetch raw resumes for total count
        const resumesData = await api.getResumes();
        if (resumesData && resumesData.length > 0) {
          const mappedResumes = resumesData.map((r: api.ResumeResponse) => ({
            id: r.id,
            name: r.parsed_data?.name || 'Unknown',
            email: r.parsed_data?.email || '',
            phone: r.parsed_data?.phone || '',
            skills: r.parsed_data?.skills || [],
            education: r.parsed_data?.education || '',
            experience: r.parsed_data?.experience || '',
            score: 0,
            skillMatches: []
          }));
          setResumes(mappedResumes);
        } else {
          setResumes([]);
        }
        setFilteredResumes([]);
      }
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoadingResumes(false);
    }
  }, [setResumes, setFilteredResumes]);

  const fetchApiStats = useCallback(async () => {
    setIsLoadingStats(true);
    try {
      const stats = await api.getDashboardStats();
      setApiStats(stats);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  // Clear API stats when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      setApiStats(null);
      setLastUpdated(null);
    }
  }, [isAuthenticated]);

  // Fetch from backend on login to populate local store (only once per session)
  // This ensures users see their data on any device/browser on first login
  // All mutations (delete, add) sync to backend, so local store is source of truth after initial load
  useEffect(() => {
    if (user?.role === 'candidate') return;
    if (useRealApi && isAuthenticated && !hasFetchedSessionData) {
      setHasFetchedSessionData(true);
      fetchScreeningResultsFromApi();
      fetchApiStats();
    }
  }, [useRealApi, isAuthenticated, hasFetchedSessionData, setHasFetchedSessionData, fetchScreeningResultsFromApi, fetchApiStats, user?.role]);

  const stats = useMemo(() => {
    // Calculate jobs count from local store (always use local since jobs are managed locally)
    const activeJobs = jobs.filter(j => j.status === 'open').length;
    const totalJobs = jobs.length;

    // Always use local store data to ensure deletions are reflected
    // Local store is the source of truth after any user modifications
    const totalCandidates = resumes.length;
    const screenedCandidates = filteredResumes.length;
    const totalInterviews = interviews.length;
    const avgScore = screenedCandidates > 0
      ? Math.round(filteredResumes.reduce((acc, r) => acc + r.score, 0) / screenedCandidates)
      : 0;
    const topCandidates = filteredResumes.filter(r => r.score >= 75).length;

    return { totalCandidates, screenedCandidates, totalInterviews, avgScore, topCandidates, activeJobs, totalJobs };
  }, [resumes, filteredResumes, interviews, jobs]);

  const skillsData = useMemo(() => {
    // Always calculate from local store - it's the source of truth
    // This ensures deletions are immediately reflected in the UI
    const skillCount: Record<string, number> = {};
    resumes.forEach(resume => {
      resume.skills.forEach(skill => {
        skillCount[skill] = (skillCount[skill] || 0) + 1;
      });
    });

    return Object.entries(skillCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([skill, count]) => ({ skill, count }));
  }, [resumes]);

  const scoreDistributionData = useMemo(() => {
    // Always calculate from local store - it's the source of truth
    // This ensures deletions are immediately reflected in the UI
    return [
      { range: '0-44', count: filteredResumes.filter(r => r.score < 45).length },
      { range: '45-59', count: filteredResumes.filter(r => r.score >= 45 && r.score < 60).length },
      { range: '60-74', count: filteredResumes.filter(r => r.score >= 60 && r.score < 75).length },
      { range: '75-100', count: filteredResumes.filter(r => r.score >= 75).length },
    ];
  }, [filteredResumes]);

  const performanceTrendData = useMemo(() => {
    // Always calculate from local store - it's the source of truth
    // This ensures deletions are immediately reflected in the UI
    return filteredResumes.slice(0, 10).map((resume) => ({
      name: resume.name.split(' ')[0],
      score: resume.score
    }));
  }, [filteredResumes]);

  const topCandidatesList = useMemo(() => {
    // Always calculate from local store - it's the source of truth
    // This ensures deletions are immediately reflected in the UI
    return filteredResumes.slice(0, 5).map(r => ({
      id: r.id,
      name: r.name,
      email: r.email,
      score: r.score
    }));
  }, [filteredResumes]);

  const statCards = [
    { icon: <Briefcase className="h-4 w-4" />, label: 'Active Jobs', value: stats.activeJobs },
    { icon: <Users className="h-4 w-4" />, label: 'Total Candidates', value: stats.totalCandidates },
    { icon: <FileText className="h-4 w-4" />, label: 'Screened', value: stats.screenedCandidates },
    { icon: <MessageSquare className="h-4 w-4" />, label: 'Interviews', value: stats.totalInterviews },
    { icon: <TrendingUp className="h-4 w-4" />, label: 'Avg Score', value: `${stats.avgScore}%` },
    { icon: <Award className="h-4 w-4" />, label: 'Top Matches', value: stats.topCandidates }
  ];

  // Time-to-Hire Metrics
  const timeToHireMetrics = useMemo(() => {
    const hiredCandidates = candidateJobAssignments.filter(a => a.status === 'hired');
    const screeningCandidates = candidateJobAssignments.filter(a => a.status === 'screening');
    const interviewCandidates = candidateJobAssignments.filter(a => a.status === 'interview');
    const offerCandidates = candidateJobAssignments.filter(a => a.status === 'offer');
    
    // Calculate time in pipeline for each job
    const jobMetrics = jobs.map(job => {
      const jobHires = hiredCandidates.filter(h => h.jobId === job.id);
      const jobAssignments = candidateJobAssignments.filter(a => a.jobId === job.id);
      const jobCreatedDate = new Date(job.createdAt);
      const daysSinceCreation = Math.floor((Date.now() - jobCreatedDate.getTime()) / (1000 * 60 * 60 * 24));
      
      return {
        jobId: job.id,
        jobTitle: job.title,
        status: job.status,
        daysOpen: daysSinceCreation,
        totalCandidates: jobAssignments.length,
        hiredCount: jobHires.length,
        inPipeline: jobAssignments.filter(a => ['screening', 'interview', 'offer'].includes(a.status)).length
      };
    });
    
    // Average days to fill (for jobs with at least one hire)
    const filledJobs = jobMetrics.filter(j => j.hiredCount > 0);
    const avgDaysToFill = filledJobs.length > 0
      ? Math.round(filledJobs.reduce((acc, j) => acc + j.daysOpen, 0) / filledJobs.length)
      : 0;
    
    // Current pipeline breakdown
    const pipelineBreakdown = {
      new: candidateJobAssignments.filter(a => a.status === 'new').length,
      screening: screeningCandidates.length,
      interview: interviewCandidates.length,
      offer: offerCandidates.length,
      hired: hiredCandidates.length,
      rejected: candidateJobAssignments.filter(a => a.status === 'rejected').length
    };
    
    // Oldest open job
    const openJobs = jobMetrics.filter(j => j.status === 'open' && j.hiredCount === 0);
    const oldestOpenJob = openJobs.sort((a, b) => b.daysOpen - a.daysOpen)[0];
    
    return {
      avgDaysToFill,
      totalHired: hiredCandidates.length,
      openPositions: jobs.filter(j => j.status === 'open').length,
      pipelineBreakdown,
      oldestOpenJob,
      jobMetrics: jobMetrics.slice(0, 5)
    };
  }, [jobs, candidateJobAssignments]);

  if (isLoadingStats || isLoadingResumes) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] text-[#18181B] dark:text-[#E4E4E7] transition-colors selection:bg-[#EFF4FF] selection:text-[#3559E0]">
      {/* Subtle Sarvam ambient specular glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-40 right-0 w-[500px] h-[500px] pointer-events-none opacity-40 dark:opacity-20"
          style={{
            background: 'radial-gradient(circle, rgba(53, 89, 224, 0.12) 0%, transparent 70%)',
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EDEAE5] dark:bg-[#2F2F31] text-[#1A1915] dark:text-[#EDEDED] text-[11px] font-mono uppercase tracking-[0.16em] font-medium mb-3 border border-[#EBE8E1] dark:border-[#363636]">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Analytics & Pipeline Overview</span>
              </div>
              <h1 className="font-editorial-serif text-3xl sm:text-4xl font-normal text-[#18181B] dark:text-white tracking-tight mb-2">
                Recruitment Dashboard
              </h1>
              <div className="flex items-center gap-2 text-[13px] text-[#71717A] dark:text-[#A1A1AA] font-mono">
                <Calendar className="h-4 w-4" />
                <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* API Status */}
              <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono border ${
                useRealApi && isAuthenticated
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                  : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border-[#E4E4E7] dark:border-[#27272A]'
              }`}>
                {useRealApi && isAuthenticated ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Live Database</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3.5 w-3.5" />
                    <span>Local Workspace</span>
                  </>
                )}
              </div>
              
              {useRealApi && isAuthenticated && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    fetchApiStats();
                    fetchScreeningResultsFromApi();
                  }}
                  disabled={isLoadingStats || isLoadingResumes}
                  className="px-3.5 py-1.5 bg-white dark:bg-[#18181B] rounded-full text-xs font-medium text-[#18181B] dark:text-white border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors flex items-center gap-1.5"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isLoadingStats || isLoadingResumes ? 'animate-spin' : ''}`} />
                  Refresh
                </motion.button>
              )}
              
              {lastUpdated && useRealApi && isAuthenticated && (
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#A1A1AA] font-mono">
                  <Clock className="h-3 w-3" />
                  <span>{lastUpdated.toLocaleTimeString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Active Jobs Banner */}
          {jobs.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-white dark:bg-[#12131A] rounded-2xl p-4 border border-[#E5E7EB] dark:border-[#27272A] shadow-xs flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center shadow-xs">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                    {jobs.length === 1 ? 'Target Requisition' : `${jobs.length} Active Requisitions`}
                  </p>
                  <p className="font-semibold text-sm text-[#18181B] dark:text-white">
                    {jobs.length === 1 ? jobs[0].title : jobs.map(j => j.title).join(', ')}
                  </p>
                </div>
              </div>
              <Link
                href="/jobs"
                className="text-xs font-medium text-[#1A1915] dark:text-[#EDEDED] hover:underline flex items-center gap-1"
              >
                <span>Manage Jobs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </motion.div>
          )}
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4 mb-8"
        >
          {statCards.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(0.08 + index * 0.02, 0.25) }}
              whileHover={{ y: -3, transition: { duration: 0.15 } }}
              className="bg-white dark:bg-[#12131A] rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-xs hover:border-[#3559E0]/40 transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#787570] dark:text-[#9F9F9F]">{stat.label}</span>
                <div className="w-7 h-7 rounded-lg bg-[#EDEAE5] dark:bg-[#2F2F31] text-[#1A1915] dark:text-[#EDEDED] flex items-center justify-center">
                  {stat.icon}
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-bold font-mono text-[#18181B] dark:text-white tracking-tight">{stat.value}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Time-to-Hire Analytics Section */}
        {(jobs.length > 0 || candidateJobAssignments.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="mb-8"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-editorial-serif text-xl font-normal text-[#18181B] dark:text-white">Time-to-Hire Velocity</h2>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Requisition duration and candidate throughput</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
              {/* Average Days to Fill */}
              <div className="bg-white dark:bg-[#12131A] rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">Avg Days to Fill</span>
                  <Clock className="h-4 w-4 text-[#3559E0]" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-[#18181B] dark:text-white">
                  {timeToHireMetrics.avgDaysToFill > 0 ? timeToHireMetrics.avgDaysToFill : '—'}
                </p>
                <p className="text-[11px] text-[#A1A1AA] mt-1 font-mono">
                  {timeToHireMetrics.totalHired > 0 ? `Based on ${timeToHireMetrics.totalHired} hires` : 'No hires recorded'}
                </p>
              </div>

              {/* Open Positions */}
              <div className="bg-white dark:bg-[#12131A] rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">Open Positions</span>
                  <Briefcase className="h-4 w-4 text-[#3559E0]" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-[#18181B] dark:text-white">
                  {timeToHireMetrics.openPositions}
                </p>
                <p className="text-[11px] text-[#A1A1AA] mt-1 font-mono">
                  {timeToHireMetrics.oldestOpenJob ? `Oldest: ${timeToHireMetrics.oldestOpenJob.daysOpen} days open` : 'All positions filled'}
                </p>
              </div>

              {/* Total Hired */}
              <div className="bg-white dark:bg-[#12131A] rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">Total Hired</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {timeToHireMetrics.totalHired}
                </p>
                <p className="text-[11px] text-[#A1A1AA] mt-1 font-mono">
                  Cumulative hires
                </p>
              </div>

              {/* Pipeline Breakdown */}
              <div className="bg-white dark:bg-[#12131A] rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">Active Funnel</span>
                  <TrendingUp className="h-4 w-4 text-[#3559E0]" />
                </div>
                <div className="space-y-1 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-[#71717A] dark:text-[#A1A1AA]">Screening</span>
                    <span className="font-bold text-[#18181B] dark:text-white">{timeToHireMetrics.pipelineBreakdown.screening}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#71717A] dark:text-[#A1A1AA]">Interview</span>
                    <span className="font-bold text-[#18181B] dark:text-white">{timeToHireMetrics.pipelineBreakdown.interview}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#71717A] dark:text-[#A1A1AA]">Offer</span>
                    <span className="font-bold text-[#18181B] dark:text-white">{timeToHireMetrics.pipelineBreakdown.offer}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white dark:bg-[#12131A] rounded-2xl shadow-xs border border-[#E5E7EB] dark:border-[#27272A] p-6"
          >
            <h2 className="font-editorial-serif text-xl font-normal text-[#18181B] dark:text-white mb-4">Top Skills Distribution</h2>
            {skillsData.length > 0 ? (
              <SkillsDistributionChart data={skillsData} />
            ) : (
              <div className="h-[280px] flex flex-col items-center justify-center text-[#A1A1AA] text-sm">
                <BarChart3 className="h-10 w-10 mb-2 opacity-40" />
                <p>Upload resumes to populate skills distribution</p>
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="bg-white dark:bg-[#12131A] rounded-2xl shadow-xs border border-[#E5E7EB] dark:border-[#27272A] p-6"
          >
            <h2 className="font-editorial-serif text-xl font-normal text-[#18181B] dark:text-white mb-4">Score Distribution</h2>
            {scoreDistributionData.some(d => d.count > 0) ? (
              <ScoreDistributionChart data={scoreDistributionData} />
            ) : (
              <div className="h-[280px] flex flex-col items-center justify-center text-[#A1A1AA] text-sm">
                <TrendingUp className="h-10 w-10 mb-2 opacity-40" />
                <p>Screen candidates to display score spectrum</p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Performance Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white dark:bg-[#12131A] rounded-2xl shadow-xs border border-[#E5E7EB] dark:border-[#27272A] p-6 mb-8"
        >
          <h2 className="font-editorial-serif text-xl font-normal text-[#18181B] dark:text-white mb-4">Top Candidates Performance</h2>
          {performanceTrendData.length > 0 ? (
            <PerformanceTrendChart data={performanceTrendData} />
          ) : (
            <div className="h-[280px] flex flex-col items-center justify-center text-[#A1A1AA] text-sm">
              <Award className="h-10 w-10 mb-2 opacity-40" />
              <p>Candidate ranking trends will appear after screening</p>
            </div>
          )}
        </motion.div>

        {/* Top Candidates List */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="bg-white dark:bg-[#12131A] rounded-2xl shadow-xs border border-[#E5E7EB] dark:border-[#27272A] p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-editorial-serif text-xl font-normal text-[#18181B] dark:text-white">Top Evaluated Candidates</h2>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Highest dense-vector similarity rankings</p>
            </div>
            {topCandidatesList.length > 0 && (
              <Link href="/results">
                <button
                  className="text-xs font-mono font-medium text-[#3559E0] dark:text-[#93C5FD] hover:underline flex items-center gap-1"
                >
                  <span>View All Results</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Link>
            )}
          </div>
          
          {topCandidatesList.length > 0 ? (
            <div className="space-y-2.5">
              {topCandidatesList.map((candidate, index) => (
                <div
                  key={candidate.id}
                  className="flex items-center justify-between p-3.5 sm:p-4 bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl border border-[#E5E7EB]/60 dark:border-[#27272A] hover:border-[#3559E0]/40 transition-colors group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-8 h-8 rounded-lg bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center font-mono font-bold text-xs">
                      {index === 0 ? <Crown className="h-4 w-4 text-amber-400" /> : `#${index + 1}`}
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-[#18181B] dark:text-white">{candidate.name}</p>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">{candidate.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/50">
                        {candidate.score}% Match
                      </span>
                    </div>
                    <Link href={`/reports/${candidate.id}`}>
                      <button
                        className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#18181B] hover:bg-[#27272A] dark:bg-white dark:hover:bg-[#F4F4F5] text-white dark:text-[#18181B] transition-colors shadow-xs"
                      >
                        Audit Report
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <div className="w-12 h-12 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] flex items-center justify-center mx-auto mb-3 text-[#A1A1AA]">
                <Users className="h-6 w-6" />
              </div>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-4">No candidates evaluated yet</p>
              <Link href="/upload-resume">
                <button
                  className="px-4 py-2 bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-full text-xs font-medium shadow-xs"
                >
                  Upload Resumes to Begin
                </button>
              </Link>
            </div>
          )}
        </motion.div>
      </div>
      
      {/* Real-time Updates Indicator */}
      <RealtimeIndicator 
        showNotifications={true}
        onEvent={(event) => {
          // Refresh data when relevant events occur
          if (['resume_uploaded', 'candidate_scored', 'job_created', 'job_deleted'].includes(event.type)) {
            fetchScreeningResultsFromApi();
          }
        }}
      />
    </div>
  );
}
