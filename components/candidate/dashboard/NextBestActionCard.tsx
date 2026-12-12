'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  Sparkles,
  Calendar,
  FileText,
  User,
  ArrowRight,
  X,
  Briefcase,
  Play,
} from 'lucide-react';

export interface NextActionData {
  type: 'interview' | 'resume' | 'profile' | 'apply' | 'status';
  title: string;
  subtitle: string;
  badge: string;
  actionLabel: string;
  actionHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  metric?: string;
  metricLabel?: string;
  interviewRole?: string;
  interviewCompany?: string;
}

interface NextBestActionCardProps {
  stats: {
    total: number;
    pending: number;
    screening: number;
    interview: number;
    offers: number;
  };
  upcomingInterviews: any[];
  profile: any;
  resumeData?: any;
  jobsCount: number;
}

export default function NextBestActionCard({
  stats,
  upcomingInterviews,
  profile,
  resumeData,
  jobsCount,
}: NextBestActionCardProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  // 1. Calculate profile completeness
  const checks = [
    !!profile?.name,
    !!profile?.email,
    !!profile?.phone,
    !!profile?.location,
    !!profile?.title,
    !!profile?.bio,
    (profile?.skills?.length || 0) >= 3,
  ];
  const completedChecks = checks.filter(Boolean).length;
  const profileCompleteness = Math.round((completedChecks / checks.length) * 100);

  // 2. Determine Next Best Action
  let action: NextActionData;

  if (upcomingInterviews && upcomingInterviews.length > 0) {
    const nextIv = upcomingInterviews[0];
    const parsedIvDate = nextIv.scheduled_at ? new Date(nextIv.scheduled_at) : null;
    const hasValidSchedule = parsedIvDate && !Number.isNaN(parsedIvDate.getTime());
    const dateFormatted = hasValidSchedule
      ? parsedIvDate.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Upcoming';

    action = {
      type: 'interview',
      title: `Upcoming Round: ${nextIv.job_title || 'Engineering Role'}${nextIv.company ? ` at ${nextIv.company}` : ''}`,
      subtitle: hasValidSchedule
        ? `Scheduled for ${dateFormatted}. Review expected technical questions and practice your core STAR talking points.`
        : 'Interview stage active. Check your Messages inbox for slot confirmation and practice core STAR talking points.',
      badge: 'Interview Scheduled',
      actionLabel: 'Open Messages',
      actionHref: '/candidate/messages',
      secondaryLabel: 'Review Job Details',
      secondaryHref: nextIv.job_id ? `/candidate/jobs/${nextIv.job_id}` : '/candidate/jobs',
      metric: 'Confirmed',
      metricLabel: 'Stage',
      interviewRole: nextIv.job_title || 'Engineering Role',
      interviewCompany: nextIv.company,
    };
  } else if (!resumeData) {
    action = {
      type: 'resume',
      title: 'Upload your resume to activate automated role matching',
      subtitle: 'Hiring teams prioritize candidates with verified ATS compatibility. Upload your PDF or DOCX to inspect keyword matches and unlock instant optimizations.',
      badge: 'Action Required',
      actionLabel: 'Upload Resume',
      actionHref: '/candidate/resume',
      secondaryLabel: 'Browse Open Roles',
      secondaryHref: '/candidate/jobs',
      metric: 'Pending',
      metricLabel: 'Resume Status',
    };
  } else if (typeof resumeData?.parsed_data?.score === 'number' && resumeData.parsed_data.score < 75) {
    action = {
      type: 'resume',
      title: 'Elevate your ATS score to unlock top-cohort placement',
      subtitle: `Your active resume currently scores ${resumeData.parsed_data.score}%. Refining technical keywords and bullet formatting will elevate your applicant ranking.`,
      badge: 'ATS Optimization',
      actionLabel: 'Open ATS Studio',
      actionHref: '/candidate/resume/insights?tab=optimize',
      secondaryLabel: 'View Detailed Breakdown',
      secondaryHref: '/candidate/resume/insights?tab=ats',
      metric: `${resumeData.parsed_data.score}%`,
      metricLabel: 'ATS Score',
    };
  } else if (profileCompleteness < 70) {
    action = {
      type: 'profile',
      title: 'Complete your profile to increase recruiter outreach',
      subtitle: `Your candidate profile is ${profileCompleteness}% complete. Adding your target location, bio, and technical competencies raises visibility by 3.2x.`,
      badge: 'Profile Strength',
      actionLabel: 'Complete Profile',
      actionHref: '/candidate/profile',
      metric: `${profileCompleteness}%`,
      metricLabel: 'Completeness',
    };
  } else if (stats.total === 0) {
    action = {
      type: 'apply',
      title: 'Discover and apply to curated tech opportunities',
      subtitle: `There are ${jobsCount > 0 ? jobsCount : 'multiple'} open positions aligned with your tech stack. Explore opportunities and apply with 1-click ATS matching.`,
      badge: 'Ready to Apply',
      actionLabel: 'Explore Open Jobs',
      actionHref: '/candidate/jobs',
      secondaryLabel: 'Inspect Resume',
      secondaryHref: '/candidate/resume',
      metric: `${jobsCount}`,
      metricLabel: 'Open Roles',
    };
  } else {
    action = {
      type: 'status',
      title: `Tracking ${stats.total} submitted application${stats.total > 1 ? 's' : ''} in pipeline`,
      subtitle: stats.screening > 0
        ? `${stats.screening} application${stats.screening > 1 ? 's' : ''} currently undergoing screening review. Check your inbox for recruiter scheduling updates.`
        : 'Your active submissions are under review with hiring teams. Continue exploring new openings or practice technical interview questions.',
      badge: 'Pipeline Progress',
      actionLabel: 'View Applications',
      actionHref: '/candidate/applications',
      secondaryLabel: 'Discover Jobs',
      secondaryHref: '/candidate/jobs',
      metric: `${stats.total}`,
      metricLabel: 'Active Apps',
    };
  }

  const handlePracticeInterview = () => {
    if (typeof window !== 'undefined') {
      const role = action.interviewRole || 'the role';
      const company = action.interviewCompany ? ` at ${action.interviewCompany}` : '';
      const prompt = `I have an upcoming interview for ${role}${company}. Can you conduct a realistic technical mock interview with me, ask me one question at a time, and provide constructive feedback on my STAR responses?`;
      window.dispatchEvent(
        new CustomEvent('open-candidate-chat', {
          detail: { prompt },
        })
      );
    }
  };

  const getIcon = () => {
    switch (action.type) {
      case 'interview':
        return Calendar;
      case 'resume':
        return FileText;
      case 'profile':
        return User;
      case 'apply':
        return Briefcase;
      default:
        return Sparkles;
    }
  };

  const Icon = getIcon();

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="relative mb-8 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs overflow-hidden"
    >
      {/* Top Hairline Indicator */}
      <div className="h-0.5 w-full bg-[#18181B] dark:bg-white" />

      <div className="p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left Content */}
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
              <Icon className="h-5 w-5" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] border border-[#E5E7EB] dark:border-[#363636]">
                  <Sparkles className="h-3 w-3" />
                  {action.badge}
                </span>

                {action.metric && (
                  <span className="text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                    {action.metricLabel}: <strong className="text-[#18181B] dark:text-[#EDEDED] font-semibold">{action.metric}</strong>
                  </span>
                )}
              </div>

              <h2 className="font-serif text-lg sm:text-xl font-normal text-[#18181B] dark:text-[#EDEDED] tracking-tight leading-snug">
                {action.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#9F9F9F] mt-1 leading-relaxed max-w-2xl">
                {action.subtitle}
              </p>
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5 flex-shrink-0 lg:pl-4 flex-wrap">
            {action.type === 'interview' && (
              <button
                type="button"
                onClick={handlePracticeInterview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium border border-emerald-300 dark:border-emerald-800 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors shadow-xs"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Practice Interview
              </button>
            )}

            {action.secondaryLabel && action.secondaryHref && (
              <Link
                href={action.secondaryHref}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
              >
                {action.secondaryLabel}
              </Link>
            )}

            <Link
              href={action.actionHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white transition-colors shadow-xs"
            >
              {action.actionLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
              title="Dismiss card"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
