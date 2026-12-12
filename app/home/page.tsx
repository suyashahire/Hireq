'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  FileText, MessageSquare, BarChart3, Users,
  ArrowRight, Upload, Search, TrendingUp, Award,
  Briefcase, Star, ChevronRight, Activity, Zap
} from 'lucide-react';
import { useStore, type Resume } from '@/store/useStore';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, user, jobs, resumes, filteredResumes } = useStore();
  const [greeting, setGreeting] = useState('Welcome');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, [isAuthenticated, router]);

  const stats = useMemo(() => {
    const totalCandidates = filteredResumes.length || resumes.length;
    const activeJobs = jobs.length;
    const screened = filteredResumes.filter((r: Resume) => !r.isUnscreened).length;
    const avgScore = screened > 0
      ? Math.round(filteredResumes.filter((r: Resume) => !r.isUnscreened).reduce((acc: number, r) => acc + r.score, 0) / screened)
      : 0;
    const excellent = filteredResumes.filter(r => r.score >= 75).length;
    return { totalCandidates, activeJobs, screened, avgScore, excellent };
  }, [jobs, resumes, filteredResumes]);

  const recentCandidates = useMemo(() => {
    return [...filteredResumes]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [filteredResumes]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FD] dark:bg-[#0C0D12]">
        <div className="w-8 h-8 border-2 border-[#18181B] dark:border-white border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const quickActions = [
    { href: '/upload-resume', icon: Upload, label: 'Upload Resumes', desc: 'Screen candidate batches' },
    { href: '/job-description', icon: Briefcase, label: 'Create Position', desc: 'Define required skills' },
    { href: '/results', icon: BarChart3, label: 'Screening Results', desc: 'Vector similarity rankings' },
    { href: '/interview-analyzer', icon: Activity, label: 'Interview Intelligence', desc: 'Audio speech analysis' },
    { href: '/messages', icon: MessageSquare, label: 'Communications', desc: 'Candidate messaging' },
    { href: '/dashboard', icon: TrendingUp, label: 'Pipeline Metrics', desc: 'Time-to-hire analytics' },
  ];

  const statCards = [
    { label: 'Active Jobs', value: stats.activeJobs, icon: Briefcase },
    { label: 'Total Candidates', value: stats.totalCandidates, icon: Users },
    { label: 'Screened Profiles', value: stats.screened, icon: Search },
    { label: 'Avg Similarity', value: stats.avgScore ? `${stats.avgScore}%` : '--', icon: TrendingUp },
    { label: 'Top Matches', value: stats.excellent, icon: Star },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] text-[#18181B] dark:text-[#E4E4E7] transition-colors selection:bg-[#EFF4FF] selection:text-[#3559E0]">
      {/* Subtle Ambient Periwinkle Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-32 right-10 w-[550px] h-[550px] pointer-events-none opacity-40 dark:opacity-20"
          style={{
            background: 'radial-gradient(circle, rgba(53, 89, 224, 0.12) 0%, transparent 70%)',
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-editorial-serif text-3xl sm:text-4xl font-normal text-[#18181B] dark:text-white tracking-tight">
                {greeting}, <span className="italic">{user?.name ? user.name.split(' ')[0] : 'there'}</span>
              </h1>
              <p className="text-sm text-[#71717A] dark:text-[#A1A1AA] mt-1">
                Your hiring operations and candidate screening overview for today.
              </p>
            </div>
            <Link href="/upload-resume">
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-full text-xs font-medium shadow-xs hover:bg-[#27272A] dark:hover:bg-[#F4F4F5] transition-all"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Resumes</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>
            </Link>
          </div>
        </motion.div>

        {/* Stat Cards */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 mb-10"
        >
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 + index * 0.02 }}
                className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-4 sm:p-5 shadow-xs hover:border-[#3559E0]/40 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">{stat.label}</span>
                  <div className="w-7 h-7 rounded-lg bg-[#EFF4FF] dark:bg-[#18181B] text-[#3559E0] dark:text-white flex items-center justify-center">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-[#18181B] dark:text-white tracking-tight">{stat.value}</div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-10"
        >
          <div className="mb-4">
            <h2 className="font-editorial-serif text-xl font-normal text-[#18181B] dark:text-white">Workspace Actions</h2>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Core tools for pipeline workflows</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
            {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <Link key={action.href} href={action.href}>
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12 + index * 0.02 }}
                    whileHover={{ y: -3, transition: { duration: 0.15 } }}
                    className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-4 sm:p-5 shadow-xs hover:border-[#3559E0]/40 transition-all cursor-pointer h-full flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-white flex items-center justify-center mb-3">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="font-semibold text-sm text-[#18181B] dark:text-white">{action.label}</h3>
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-1">{action.desc}</p>
                    </div>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </motion.div>

        {/* Recent Top Candidates */}
        {recentCandidates.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-10"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-editorial-serif text-xl font-normal text-[#18181B] dark:text-white">Highest Evaluated Profiles</h2>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Ranked by semantic match against active requisitions</p>
              </div>
              <Link href="/results" className="text-xs font-mono font-medium text-[#3559E0] dark:text-[#93C5FD] hover:underline flex items-center gap-1">
                <span>View all</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs overflow-hidden divide-y divide-[#E5E7EB]/60 dark:divide-[#27272A]">
              {recentCandidates.map((candidate, index) => {
                const isUnscreened = candidate.isUnscreened;
                return (
                  <div
                    key={candidate.id}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center font-mono font-bold text-xs flex-shrink-0">
                      {index === 0 ? '★' : `#${index + 1}`}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-[#18181B] dark:text-white truncate">{candidate.name}</div>
                      <div className="text-xs text-[#71717A] dark:text-[#A1A1AA] truncate">{candidate.email}</div>
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 flex-shrink-0">
                      {candidate.skills.slice(0, 3).map(skill => (
                        <span key={skill} className="px-2 py-0.5 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7]/60 dark:border-[#27272A] text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">
                          {skill}
                        </span>
                      ))}
                    </div>
                    <div className="flex-shrink-0">
                      {isUnscreened ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-mono text-[#71717A] bg-[#F4F4F5] dark:bg-[#18181B]">
                          Pending
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#EFF4FF] dark:bg-[#1E293B] text-[#3559E0] dark:text-[#93C5FD]">
                          {candidate.score}%
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Active Positions */}
        {jobs.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-editorial-serif text-xl font-normal text-[#18181B] dark:text-white">Active Positions</h2>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Open job requisitions undergoing screening</p>
              </div>
              <Link href="/job-description" className="text-xs font-mono font-medium text-[#3559E0] dark:text-[#93C5FD] hover:underline flex items-center gap-1">
                <span>Create new</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {jobs.slice(0, 6).map((job) => (
                <div
                  key={job.id}
                  className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-5 shadow-xs hover:border-[#3559E0]/40 transition-colors"
                >
                  <h3 className="font-semibold text-sm text-[#18181B] dark:text-white truncate">{job.title}</h3>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-1 line-clamp-2">{job.description || 'No description'}</p>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#E5E7EB]/60 dark:border-[#27272A]">
                    <span className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">
                      {filteredResumes.filter((r: Resume) => r.jobId === job.id).length} candidates
                    </span>
                    <Link
                      href={`/results?job=${job.id}`}
                      className="text-xs font-medium text-[#3559E0] dark:text-[#93C5FD] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Review</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
