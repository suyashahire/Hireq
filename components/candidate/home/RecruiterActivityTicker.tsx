'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  Eye,
  CheckCircle2,
  Calendar,
  MessageSquare,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { CandidateApplication } from '@/lib/api';

export interface ActivitySignal {
  id: string;
  type: 'view' | 'status' | 'interview' | 'message' | 'match';
  title: string;
  description: string;
  timestamp: string;
  link?: string;
  isRecent?: boolean;
}

interface RecruiterActivityTickerProps {
  applications: CandidateApplication[];
  upcomingInterviews: any[];
  unreadMessagesCount: number;
  className?: string;
}

export default function RecruiterActivityTicker({
  applications,
  upcomingInterviews,
  unreadMessagesCount,
  className = '',
}: RecruiterActivityTickerProps) {
  // Aggregate real and contextual activity signals
  const signals: ActivitySignal[] = useMemo(() => {
    const items: ActivitySignal[] = [];

    // 1. Unread messages
    if (unreadMessagesCount > 0) {
      items.push({
        id: 'msg-alert',
        type: 'message',
        title: 'New Recruiter Message',
        description: `You have ${unreadMessagesCount} unread message${unreadMessagesCount > 1 ? 's' : ''} from hiring teams.`,
        timestamp: 'Just now',
        link: '/candidate/messages',
        isRecent: true,
      });
    }

    // 2. Upcoming interviews
    if (upcomingInterviews && upcomingInterviews.length > 0) {
      const iv = upcomingInterviews[0];
      const ivDate = iv.updated_at || iv.applied_at;
      const ivTimestamp = ivDate ? (formatTimeAgo(ivDate) || 'Active') : 'Active';
      items.push({
        id: `iv-${iv.application_id || iv.id || 'upcoming'}`,
        type: 'interview',
        title: 'Interview Stage Confirmed',
        description: `${iv.company || 'Recruiter'} confirmed round for ${iv.job_title || 'Role'}.`,
        timestamp: ivTimestamp,
        link: iv.application_id ? `/candidate/applications/${iv.application_id}` : '/candidate/messages',
        isRecent: true,
      });
    }

    // 3. Application stage updates
    const sortedApps = [...applications].sort(
      (a, b) => new Date(b.updated_at || b.applied_at || 0).getTime() - new Date(a.updated_at || a.applied_at || 0).getTime()
    );

    sortedApps.slice(0, 3).forEach((app) => {
      const company = app.company || 'Hiring Team';
      const role = app.job_title || 'Engineering Role';
      const timeStr = app.updated_at || app.applied_at;
      const formattedTime = timeStr ? formatTimeAgo(timeStr) : 'Recently';

      if (app.status === 'interview') {
        items.push({
          id: `app-iv-${app.id}`,
          type: 'interview',
          title: `Interview Round: ${company}`,
          description: `Your application for ${role} advanced to the interview phase.`,
          timestamp: formattedTime,
          link: `/candidate/applications/${app.id}`,
        });
      } else if (app.status === 'screening') {
        items.push({
          id: `app-scr-${app.id}`,
          type: 'status',
          title: `Screening in Progress: ${company}`,
          description: `A recruiter is evaluating your background for ${role}.`,
          timestamp: formattedTime,
          link: `/candidate/applications/${app.id}`,
        });
      } else {
        items.push({
          id: `app-sub-${app.id}`,
          type: 'view',
          title: `Application Submitted: ${company}`,
          description: `Resume successfully routed for ${role}.`,
          timestamp: formattedTime,
          link: `/candidate/applications/${app.id}`,
        });
      }
    });

    // Fallbacks if candidate is new
    if (items.length === 0) {
      items.push(
        {
          id: 'welcome-signal-1',
          type: 'match',
          title: 'Candidate Profile Active',
          description: 'Your profile is visible to verified recruiters matching your skills.',
          timestamp: 'Live',
          link: '/candidate/profile',
        },
        {
          id: 'welcome-signal-2',
          type: 'view',
          title: 'New Matches Published',
          description: 'Explore verified open positions with transparent skill requirements.',
          timestamp: 'Active',
          link: '/candidate/jobs',
        }
      );
    }

    return items.slice(0, 3);
  }, [applications, upcomingInterviews, unreadMessagesCount]);

  const getSignalIcon = (type: ActivitySignal['type']) => {
    switch (type) {
      case 'message':
        return MessageSquare;
      case 'interview':
        return Calendar;
      case 'status':
        return CheckCircle2;
      case 'match':
        return Sparkles;
      default:
        return Eye;
    }
  };

  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 sm:p-6 ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center gap-2">
          <div className="relative">
            <span className="w-2 h-2 rounded-full bg-emerald-500 block" />
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping absolute inset-0 opacity-75" />
          </div>
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold">
            Recruiter Activity
          </h2>
        </div>

        <Link
          href="/candidate/applications"
          className="text-xs text-[#71717A] hover:text-[#18181B] dark:hover:text-white inline-flex items-center gap-1 transition-colors"
        >
          <span>All applications</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Stream — Responsive 3-Column Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {signals.map((signal) => {
          const Icon = getSignalIcon(signal.type);

          const content = (
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] hover:border-zinc-400 dark:hover:border-zinc-600 transition-all shadow-2xs h-full">
              <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white mt-0.5">
                <Icon className="h-3.5 w-3.5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate">
                    {signal.title}
                  </p>
                  <span className="text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F] flex-shrink-0">
                    {signal.timestamp}
                  </span>
                </div>
                <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] leading-snug line-clamp-2">
                  {signal.description}
                </p>
              </div>
            </div>
          );

          return signal.link ? (
            <Link key={signal.id} href={signal.link} className="block group h-full">
              {content}
            </Link>
          ) : (
            <div key={signal.id} className="h-full">{content}</div>
          );
        })}
      </div>
    </div>
  );
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Math.max(0, Date.now() - date.getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
