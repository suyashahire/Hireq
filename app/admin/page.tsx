'use client';

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { 
  Users, 
  UserCheck, 
  UserX, 
  Briefcase,
  Clock,
  TrendingUp,
  ArrowRight,
  AlertCircle,
  Trash2,
  Loader2,
  Shield,
  Layers,
  RefreshCw,
  Globe,
  Zap
} from 'lucide-react';
import * as api from '@/lib/api';

interface AdminStats {
  total_users: number;
  pending_approval: number;
  active_users: number;
  by_role: {
    hr_managers: number;
    candidates: number;
    admins: number;
  };
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isCleaning, setIsCleaning] = useState(false);
  const [syncStatus, setSyncStatus] = useState<api.JobSyncStatusResponse | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isPruningJobs, setIsPruningJobs] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<'all' | 'india' | 'remote' | 'freelance'>('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [statsData, pendingData, syncData] = await Promise.all([
        api.getAdminStats(),
        api.getPendingUsers(),
        api.getJobSyncStatus().catch(() => null),
      ]);
      setStats(statsData);
      setPendingUsers(pendingData.slice(0, 5));
      if (syncData) setSyncStatus(syncData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncJobs = async () => {
    setIsSyncing(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.syncExternalJobs({
        track: selectedTrack,
        limit_per_company: 45,
        auto_prune: true,
      });
      setSuccess(`Pipeline synced (${res.track}): ${res.new_ingested} new, ${res.existing_updated} updated, ${res.pruned_stale_count} stale pruned.`);
      const updated = await api.getJobSyncStatus();
      setSyncStatus(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Job sync failed');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePruneJobs = async () => {
    if (!confirm('Execute TTL auto-pruning? This will close external job postings that have not been refreshed in the past 30 days.')) return;
    setIsPruningJobs(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.pruneStaleJobs(30);
      setSuccess(`TTL Prune finished: ${res.pruned_count} stale postings transitioned to closed.`);
      const updated = await api.getJobSyncStatus();
      setSyncStatus(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Job prune failed');
    } finally {
      setIsPruningJobs(false);
    }
  };

  const handleApprove = async (userId: string) => {
    try {
      await api.approveUser(userId);
      fetchData();
    } catch (err) {
      console.error('Failed to approve user:', err);
    }
  };

  const handleReject = async (userId: string) => {
    try {
      await api.rejectUser(userId, 'Account rejected by administrator');
      fetchData();
    } catch (err) {
      console.error('Failed to reject user:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-mono text-[#71717A] dark:text-[#A1A1AA]">Loading telemetry...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Accounts',
      value: stats?.total_users || 0,
      icon: Users,
      description: 'System registered identities'
    },
    {
      title: 'Pending Approvals',
      value: stats?.pending_approval || 0,
      icon: Clock,
      urgent: (stats?.pending_approval || 0) > 0,
      description: 'Awaiting administrator audit'
    },
    {
      title: 'Active Accounts',
      value: stats?.active_users || 0,
      icon: UserCheck,
      description: 'Authenticated and verified'
    },
    {
      title: 'Recruiters & HR',
      value: stats?.by_role?.hr_managers || 0,
      icon: Briefcase,
      description: 'Hiring authority permissions'
    },
    {
      title: 'Candidates',
      value: stats?.by_role?.candidates || 0,
      icon: TrendingUp,
      description: 'Applicant portal users'
    },
    {
      title: 'Administrators',
      value: stats?.by_role?.admins || 0,
      icon: Shield,
      description: 'Full system privileges'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#18181B] dark:text-white mb-1">
          System Overview
        </h1>
        <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
          Platform user directory, access approvals, and system telemetry
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-rose-700 dark:text-rose-300">{error}</p>
        </motion.div>
      )}

      {/* Success Alert */}
      {success && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-xl flex items-start gap-2.5"
        >
          <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-700 dark:text-emerald-300">{success}</p>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
            className={`bg-white dark:bg-[#12131A] rounded-2xl border p-5 shadow-xs ${
              stat.urgent 
                ? 'border-amber-300 dark:border-amber-700/60' 
                : 'border-[#E5E7EB] dark:border-[#27272A]'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                  {stat.title}
                </p>
                <p className="font-mono text-3xl font-bold tracking-tight text-[#18181B] dark:text-white mt-1">
                  {stat.value.toLocaleString()}
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white flex-shrink-0">
                <stat.icon className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#71717A] dark:text-[#A1A1AA] pt-2 border-t border-[#E5E7EB]/50 dark:border-[#27272A]/50">
              <span>{stat.description}</span>
              {stat.urgent && (
                <span className="font-mono font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Action Needed
                </span>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Pending Approvals Section */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
              Pending Approvals Queue
            </h2>
            <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
              Recruiter and candidate accounts awaiting administrative verification
            </p>
          </div>
          {pendingUsers.length > 0 && (
            <Link
              href="/admin/users?filter=pending"
              className="text-xs font-semibold text-[#18181B] dark:text-white hover:underline flex items-center gap-1"
            >
              View directory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {pendingUsers.length === 0 ? (
          <div className="py-10 text-center text-[#71717A] dark:text-[#A1A1AA]">
            <div className="w-9 h-9 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#71717A] mx-auto mb-2">
              <UserCheck className="h-4 w-4" />
            </div>
            <p className="text-xs font-semibold text-[#18181B] dark:text-white">No pending approvals</p>
            <p className="text-[11px] mt-0.5">All accounts have been reviewed and verified</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
            {pendingUsers.map((user) => (
              <div
                key={user.id}
                className="px-5 py-3.5 flex items-center justify-between hover:bg-[#F8F9FD]/60 dark:hover:bg-[#18181B]/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center font-bold text-xs text-[#18181B] dark:text-white">
                    {user.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                      {user.name}
                    </p>
                    <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">
                      {user.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] text-[10px] font-mono font-semibold text-[#18181B] dark:text-white rounded-lg">
                    {user.role === 'hr_manager' ? 'Recruiter' : user.role}
                  </span>
                  <button
                    onClick={() => handleApprove(user.id)}
                    className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded-lg transition-colors"
                    title="Approve access"
                  >
                    <UserCheck className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleReject(user.id)}
                    className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors"
                    title="Reject access"
                  >
                    <UserX className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* External Job Ingestion Pipeline & Auto-Pruning Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="p-5 bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">
                External Job Pipeline & Auto-Sync Engine
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#3F3F46]">
                $0 Infra Cost
              </span>
            </div>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-1">
              Automated ingestion across Greenhouse, Lever, Ashby, RemoteOK, Remotive, Jobicy & Hacker News with 30-day TTL auto-pruning.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <select
              value={selectedTrack}
              onChange={(e) => setSelectedTrack(e.target.value as any)}
              className="text-xs font-medium px-2.5 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Tracks</option>
              <option value="india">🇮🇳 India Tech</option>
              <option value="remote">🌍 Worldwide Remote</option>
              <option value="freelance">⚡ Freelance & Gigs</option>
            </select>

            <button
              onClick={handleSyncJobs}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isSyncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{isSyncing ? 'Syncing...' : 'Sync Pipeline'}</span>
            </button>

            <button
              onClick={handlePruneJobs}
              disabled={isPruningJobs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] text-xs font-semibold text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors disabled:opacity-50"
            >
              {isPruningJobs ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>{isPruningJobs ? 'Pruning...' : 'TTL Prune (30d)'}</span>
            </button>
          </div>
        </div>

        {/* Telemetry Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="p-3 rounded-xl bg-[#FAFAFA] dark:bg-[#18181B] border border-[#F4F4F5] dark:border-[#27272A]">
            <div className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] font-medium">Active External Roles</div>
            <div className="text-lg font-semibold text-[#18181B] dark:text-white mt-0.5">
              {syncStatus ? syncStatus.active_external_jobs : '…'}
            </div>
            <div className="text-[10px] text-[#A1A1AA] dark:text-[#71717A] mt-0.5">
              Total Pool: {syncStatus?.total_jobs ?? '—'}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] dark:bg-[#18181B] border border-[#F4F4F5] dark:border-[#27272A]">
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
              <span>🇮🇳</span> India Tech Roles
            </div>
            <div className="text-lg font-semibold text-[#18181B] dark:text-white mt-0.5">
              {syncStatus?.india_tech_jobs ?? '—'}
            </div>
            <div className="text-[10px] text-[#A1A1AA] dark:text-[#71717A] mt-0.5">
              Bengaluru, Hyd, NCR
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] dark:bg-[#18181B] border border-[#F4F4F5] dark:border-[#27272A]">
            <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-1">
              <span>🌍</span> Worldwide Remote
            </div>
            <div className="text-lg font-semibold text-[#18181B] dark:text-white mt-0.5">
              {syncStatus?.worldwide_remote_jobs ?? '—'}
            </div>
            <div className="text-[10px] text-[#A1A1AA] dark:text-[#71717A] mt-0.5">
              Global USD/EUR Roles
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] dark:bg-[#18181B] border border-[#F4F4F5] dark:border-[#27272A]">
            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
              <span>⚡</span> Freelance & Gigs
            </div>
            <div className="text-lg font-semibold text-[#18181B] dark:text-white mt-0.5">
              {syncStatus?.freelance_jobs ?? '—'}
            </div>
            <div className="text-[10px] text-[#A1A1AA] dark:text-[#71717A] mt-0.5">
              Founder & Contract Roles
            </div>
          </div>
        </div>

        {syncStatus?.last_synced_at && (
          <div className="flex items-center justify-between text-[11px] text-[#71717A] dark:text-[#A1A1AA] pt-1 border-t border-[#F4F4F5] dark:border-[#27272A]">
            <span>
              Last Synced:{' '}
              <span className="font-mono text-[#18181B] dark:text-white">
                {new Date(syncStatus.last_synced_at).toLocaleString()}
              </span>
            </span>
            <span className="font-mono text-[10px]">
              Platforms: {Object.keys(syncStatus.source_breakdown || {}).join(', ')}
            </span>
          </div>
        )}
      </motion.div>

      {/* Quick Actions & Maintenance Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Link
          href="/admin/users"
          className="p-5 bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] hover:border-[#18181B] dark:hover:border-white transition-all shadow-xs group"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold text-[#18181B] dark:text-white group-hover:underline">
                User Management Directory
              </h3>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                Audit, toggle permissions, and inspect candidate and recruiter accounts
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-[#71717A] group-hover:text-[#18181B] dark:group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </div>
        </Link>

        {/* Maintenance Box */}
        <div className="p-5 bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-[#18181B] dark:text-white">
              Screening Data Hygiene
            </h3>
            <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
              Purge orphaned screening cache records
            </p>
          </div>
          <button
            onClick={async () => {
              if (!confirm('Clean up orphaned screening results?')) return;
              setIsCleaning(true);
              setError('');
              setSuccess('');
              try {
                const result = await api.cleanupOrphanedScreeningResults();
                setSuccess(result.message || `Cleaned ${result.deleted_count} records`);
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Cleanup failed');
              } finally {
                setIsCleaning(false);
              }
            }}
            disabled={isCleaning}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] text-xs font-semibold text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors disabled:opacity-50"
          >
            {isCleaning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            <span>{isCleaning ? 'Cleaning...' : 'Prune Stale Data'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
