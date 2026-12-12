'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar,
  Clock,
  Building,
  ArrowRight,
  Download,
} from 'lucide-react';
import { CandidateApplication, JobDescriptionResponse } from '@/lib/api';

export interface CalendarEventItem {
  id: string;
  type: 'interview' | 'opening';
  title: string;
  company: string;
  date: Date;
  dateLabel: string;
  timeLabel?: string;
  urgency?: 'urgent' | 'upcoming' | 'standard';
  urgencyText?: string;
  link?: string;
  actionLabel?: string;
  location?: string;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

interface DeadlinesCalendarWidgetProps {
  applications?: CandidateApplication[];
  upcomingInterviews?: Array<{
    application_id?: string;
    job_id?: string;
    job_title: string;
    company?: string;
    applied_at?: string;
    updated_at?: string;
  }>;
  openJobs?: JobDescriptionResponse[];
  className?: string;
}

export default function DeadlinesCalendarWidget({
  applications = [],
  upcomingInterviews = [],
  openJobs = [],
  className = '',
}: DeadlinesCalendarWidgetProps) {
  const [filter, setFilter] = useState<'all' | 'interview' | 'opening'>('all');

  // Derive consolidated calendar events strictly from real interview / role data
  const events = useMemo(() => {
    const list: CalendarEventItem[] = [];

    const parseDateSafe = (iso?: string): Date | null => {
      if (!iso) return null;
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? null : d;
    };

    // 1. Real upcoming interview stages (never fabricate timestamps or deadlines)
    if (upcomingInterviews.length > 0) {
      upcomingInterviews.forEach((iv, idx) => {
        const refDate = parseDateSafe(iv.updated_at || iv.applied_at);
        if (!refDate) return;
        list.push({
          id: `iv-${iv.application_id || idx}`,
          type: 'interview',
          title: `Interview Stage: ${iv.job_title}`,
          company: iv.company || 'Hiring Partner',
          date: refDate,
          dateLabel: refDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          timeLabel: 'Check Messages for slot details',
          urgency: 'urgent',
          urgencyText: 'Confirmed Stage',
          link: iv.application_id ? `/candidate/applications/${iv.application_id}` : '/candidate/messages',
          actionLabel: 'View Details',
        });
      });
    } else {
      const interviewApps = applications.filter((a) => a.status === 'interview');
      interviewApps.forEach((app) => {
        const refDate = parseDateSafe(app.updated_at || app.applied_at);
        if (!refDate) return;
        list.push({
          id: `app-iv-${app.id}`,
          type: 'interview',
          title: `Interview Stage: ${app.job_title || 'Open Position'}`,
          company: app.company || 'Hiring Team',
          date: refDate,
          dateLabel: refDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          timeLabel: 'Check Messages for schedule',
          urgency: 'urgent',
          urgencyText: 'In Interview',
          link: `/candidate/applications/${app.id}`,
          actionLabel: 'View Details',
        });
      });
    }

    // 2. Open recommended positions to act on (using real posted dates)
    if (openJobs.length > 0) {
      openJobs.slice(0, 3).forEach((job) => {
        const postedDate = parseDateSafe(job.created_at);
        if (!postedDate) return;
        list.push({
          id: `opening-${job.id}`,
          type: 'opening',
          title: `Active Opening: ${job.title}`,
          company: job.company || 'Hiring Team',
          date: postedDate,
          dateLabel: postedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          timeLabel: job.is_external ? `Via ${job.source_platform || 'External'}` : 'HireQ Direct',
          urgency: 'upcoming',
          urgencyText: 'Accepting Applications',
          link: `/candidate/jobs/${job.id}`,
          actionLabel: 'Review Role',
          location: job.location || (job.remote ? 'Remote' : 'Hybrid'),
        });
      });
    }

    return list.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [applications, upcomingInterviews, openJobs]);

  const filteredEvents = useMemo(() => {
    if (filter === 'all') return events;
    return events.filter((e) => e.type === filter);
  }, [events, filter]);

  // Helper to trigger an .ics calendar download for an event with RFC 5545 escaping
  const downloadCalendarFile = (event: CalendarEventItem) => {
    const formatDate = (d: Date) =>
      d.toISOString().replace(/-|:|\.\d+/g, '');
    const startTime = formatDate(event.date);
    const endTime = formatDate(new Date(event.date.getTime() + 60 * 60 * 1000));

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//HireQ//Candidate Schedule//EN',
      'BEGIN:VEVENT',
      `UID:${escapeIcsText(event.id)}@hireq.io`,
      `DTSTAMP:${formatDate(new Date())}`,
      `DTSTART:${startTime}`,
      `DTEND:${endTime}`,
      `SUMMARY:${escapeIcsText(`${event.title} - ${event.company}`)}`,
      `DESCRIPTION:${escapeIcsText(`Scheduled via HireQ. ${event.urgencyText || ''}`)}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event.title.replace(/\s+/g, '_')}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs overflow-hidden flex flex-col justify-between ${className}`}
    >
      {/* Header with Title and Type Filter Chips */}
      <div className="p-5 sm:p-6 border-b border-[#E5E7EB] dark:border-[#363636] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="h-4 w-4 text-[#71717A] dark:text-[#9F9F9F]" />
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold">
              Interviews &amp; Active Roles
            </h2>
          </div>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">
            Upcoming interview stages and newly posted matching positions
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none [&::-webkit-scrollbar]:hidden flex-shrink-0">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'interview', label: 'Interviews' },
              { key: 'opening', label: 'Open Roles' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors whitespace-nowrap ${
                filter === tab.key
                  ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] font-medium'
                  : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Events List */}
      <div className="divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
        <AnimatePresence mode="popLayout">
          {filteredEvents.length > 0 ? (
            filteredEvents.map((item) => {
              const monthStr = item.date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
              const dayStr = item.date.toLocaleDateString('en-US', { day: 'numeric' });

              const typeBadge = {
                interview: {
                  label: 'Interview Round',
                  style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40',
                },
                opening: {
                  label: 'Posted Date',
                  style: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40',
                },
              }[item.type];

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8F9FD] dark:hover:bg-[#18181B]/50 transition-colors"
                >
                  {/* Left: Date Block + Info */}
                  <div className="flex items-start gap-4 min-w-0">
                    {/* Date Block */}
                    <div className="flex-shrink-0 w-14 h-14 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-mono tracking-wider font-semibold text-[#71717A] dark:text-[#9F9F9F] leading-none">
                        {monthStr}
                      </span>
                      <span className="text-lg font-bold font-mono text-[#18181B] dark:text-white leading-tight mt-0.5">
                        {dayStr}
                      </span>
                    </div>

                    {/* Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded ${typeBadge.style}`}>
                          {typeBadge.label}
                        </span>
                        {item.urgencyText && (
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                              item.urgency === 'urgent'
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40'
                                : 'bg-[#F4F4F5] text-[#71717A] dark:bg-[#27272A] dark:text-[#9F9F9F]'
                            }`}
                          >
                            {item.urgencyText}
                          </span>
                        )}
                      </div>

                      <h3 className="font-semibold text-xs sm:text-sm text-[#18181B] dark:text-white truncate">
                        {item.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-[#71717A] dark:text-[#9F9F9F]">
                        <span className="flex items-center gap-1">
                          <Building className="h-3 w-3" />
                          {item.company}
                        </span>
                        {item.timeLabel && (
                          <span className="flex items-center gap-1 font-mono text-[11px]">
                            <Clock className="h-3 w-3" />
                            {item.timeLabel}
                          </span>
                        )}
                        {item.location && (
                          <span className="text-[11px]">
                            • {item.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => downloadCalendarFile(item)}
                      title="Add to Google / Apple Calendar (.ics)"
                      className="p-2 rounded-lg border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#71717A] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>

                    {item.link && (
                      <Link
                        href={item.link}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs"
                      >
                        <span>{item.actionLabel || 'View'}</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="text-center py-10 text-[#71717A] dark:text-[#9F9F9F]">
              <Calendar className="h-6 w-6 mx-auto mb-2 opacity-30" />
              <p className="text-xs font-medium">No events found in this category</p>
              <p className="text-[11px] text-[#A1A1AA] dark:text-[#71717A] mt-0.5">
                Check back as application dates and interview schedules update
              </p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
