'use client';

import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Link from 'next/link';
import { Briefcase, Plus, Edit3, Trash2, Users, CheckCircle, Clock, Archive, Search, X, ChevronRight, Sparkles, Target, Calendar, MoreVertical, Play, Pause, Settings, Eye, FileText, Filter, BarChart3, Loader2, Zap, ShieldCheck } from 'lucide-react';
import { useStore, Job } from '@/store/useStore';
import { deleteJobDescription, getJobDescriptions, createJobDescription } from '@/lib/api';

export default function JobsPage() {
  const {
    jobs,
    addJob,
    updateJob,
    deleteJob,
    setJobs,
    currentJobId,
    setCurrentJobId,
    setJobDescription,
    candidateJobAssignments,
    filteredResumes,
    isAuthenticated,
    useRealApi,
  } = useStore();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed' | 'draft'>('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [jobsLoading, setJobsLoading] = useState(true);

  // Load jobs from API so HR list matches backend (and delete affects candidate portal)
  useEffect(() => {
    if (!isAuthenticated || !useRealApi) {
      setJobsLoading(false);
      return;
    }
    let cancelled = false;
    setJobsLoading(true);
    getJobDescriptions()
      .then((data) => {
        if (cancelled) return;
        const mapped: Job[] = (data || []).map((j: { id: string; title: string; description: string; required_skills: string[]; experience_required?: string; is_active?: boolean; created_at: string; candidates_screened?: number }) => ({
          id: j.id,
          title: j.title,
          description: j.description,
          requiredSkills: j.required_skills || [],
          experience: j.experience_required || '',
          status: j.is_active ? 'open' : 'closed',
          createdAt: j.created_at,
          candidateCount: j.candidates_screened ?? 0,
        }));
        setJobs(mapped);
      })
      .catch(() => {
        if (!cancelled) setJobsLoading(false);
      })
      .finally(() => {
        if (!cancelled) setJobsLoading(false);
      });
    return () => { cancelled = true; };
  }, [isAuthenticated, useRealApi, setJobs]);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requiredSkills: '',
    experience: ''
  });
  const [applicationMode, setApplicationMode] = useState<'auto_include' | 'require_approval'>('require_approval');

  // Filter jobs
  const displayedJobs = useMemo(() => {
    let filtered = [...jobs];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(j =>
        j.title.toLowerCase().includes(query) ||
        j.description.toLowerCase().includes(query) ||
        j.requiredSkills.some(s => s.toLowerCase().includes(query))
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(j => j.status === statusFilter);
    }

    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [jobs, searchQuery, statusFilter]);

  // Stats
  const stats = useMemo(() => ({
    total: jobs.length,
    open: jobs.filter(j => j.status === 'open').length,
    closed: jobs.filter(j => j.status === 'closed').length,
    draft: jobs.filter(j => j.status === 'draft').length,
    totalCandidates: candidateJobAssignments.length
  }), [jobs, candidateJobAssignments]);

  const resetForm = () => {
    setFormData({ title: '', description: '', requiredSkills: '', experience: '' });
    setApplicationMode('require_approval');
    setEditingJob(null);
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (job: Job) => {
    setFormData({
      title: job.title,
      description: job.description,
      requiredSkills: job.requiredSkills.join(', '),
      experience: job.experience
    });
    setEditingJob(job);
    setShowCreateModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const skills = formData.requiredSkills
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    if (editingJob) {
      updateJob(editingJob.id, {
        title: formData.title,
        description: formData.description,
        requiredSkills: skills,
        experience: formData.experience
      });
    } else {
      try {
        if (useRealApi && isAuthenticated) {
          // Create in backend so it appears on candidate portal
          const jobResponse = await createJobDescription({
            title: formData.title,
            description: formData.description,
            experience_required: formData.experience,
            application_mode: applicationMode,
          });

          const newJob: Job = {
            id: jobResponse.id,
            title: jobResponse.title,
            description: jobResponse.description,
            requiredSkills: jobResponse.required_skills || skills,
            experience: jobResponse.experience_required || formData.experience,
            status: 'open',
            createdAt: jobResponse.created_at,
            candidateCount: 0,
          };
          addJob(newJob);
        } else {
          // Offline / local-only mode
          const newJob: Job = {
            id: `job_${Date.now()}`,
            title: formData.title,
            description: formData.description,
            requiredSkills: skills,
            experience: formData.experience,
            status: 'open',
            createdAt: new Date().toISOString(),
            candidateCount: 0
          };
          addJob(newJob);
        }
      } catch (error) {
        console.error('Error creating job:', error);
        const msg = error instanceof Error ? error.message : 'Failed to create job';
        alert(msg);
        return;
      }
    }

    setShowCreateModal(false);
    resetForm();
  };

  const handleSetActive = (job: Job) => {
    setCurrentJobId(job.id);
    // Also update the legacy jobDescription for compatibility
    setJobDescription({
      id: job.id,
      title: job.title,
      description: job.description,
      requiredSkills: job.requiredSkills,
      experience: job.experience
    });
    // Update job status to open
    if (job.status !== 'open') {
      updateJob(job.id, { status: 'open' });
    }
  };

  const handleDelete = async (id: string) => {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteJobDescription(id);
      deleteJob(id);
      setShowDeleteConfirm(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete job';
      setDeleteError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusBadge = (status: Job['status']) => {
    switch (status) {
      case 'open':
        return { label: 'Open', color: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60', icon: <Play className="h-3 w-3" /> };
      case 'closed':
        return { label: 'Closed', color: 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A]', icon: <Pause className="h-3 w-3" /> };
      case 'draft':
        return { label: 'Draft', color: 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60', icon: <Edit3 className="h-3 w-3" /> };
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] text-[#18181B] dark:text-[#FAFAFA] font-sans antialiased transition-colors">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5E7EB] dark:border-[#27272A]">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDEAE5] dark:bg-[#2F2F31] text-[#1A1915] dark:text-[#EDEDED] border border-[#EBE8E1] dark:border-[#363636] text-xs font-medium mb-3">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Job Requisitions</span>
              </div>

              <h1 className="text-3xl lg:text-4xl font-semibold tracking-tight text-[#18181B] dark:text-white mb-2">
                Open Positions
              </h1>
              <p className="text-sm text-[#71717A] dark:text-[#A1A1AA]">
                Configure job requisitions, evaluate candidate alignment, and manage hiring pipelines.
              </p>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={openCreateModal}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#18181B] text-white hover:bg-black dark:bg-[#EDEDED] dark:text-[#1E1E1E] dark:hover:bg-white rounded-xl text-sm font-medium transition-all shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Create Position
            </motion.button>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8"
        >
          {[
            { label: 'Total Requisitions', value: stats.total, icon: <Briefcase className="h-4 w-4" /> },
            { label: 'Active Open', value: stats.open, icon: <Play className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> },
            { label: 'Closed', value: stats.closed, icon: <Pause className="h-4 w-4 text-[#71717A]" /> },
            { label: 'Drafts', value: stats.draft, icon: <Edit3 className="h-4 w-4 text-amber-600" /> },
            { label: 'Total Assigned', value: stats.totalCandidates, icon: <Users className="h-4 w-4 text-[#1A1915] dark:text-[#EDEDED]" /> },
          ].map((stat, index) => (
            <div
              key={index}
              className="bg-white dark:bg-[#12131A] rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-sm hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider">{stat.label}</span>
                <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] dark:bg-[#1C1D24] flex items-center justify-center text-[#18181B] dark:text-white">
                  {stat.icon}
                </div>
              </div>
              <p className="text-2xl font-bold font-mono tracking-tight text-[#18181B] dark:text-white">{stat.value}</p>
            </div>
          ))}
        </motion.div>

        {/* Search & Filter */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-sm p-4 sm:p-5 mb-8"
        >
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex-1 relative group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA] group-focus-within:text-[#18181B] dark:group-focus-within:text-white transition-colors" />
              <input
                type="text"
                placeholder="Search positions by title, description, or skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-sm text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white transition-all"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {(['all', 'open', 'closed', 'draft'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${statusFilter === status
                    ? 'bg-[#18181B] dark:bg-[#EDEDED] text-white dark:text-[#1E1E1E] shadow-sm font-medium'
                    : 'bg-[#FCFBF9] dark:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] border border-[#EBE8E1] dark:border-[#363636] hover:bg-[#EDEAE5] dark:hover:bg-[#363638] dark:hover:text-[#EDEDED]'
                    }`}
                >
                  {status === 'all' ? 'All Roles' : status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Jobs List */}
        {displayedJobs.length === 0 ? (
          <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-16 text-center shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-[#F4F4F5] dark:bg-[#1C1D24] flex items-center justify-center mx-auto mb-5 text-[#71717A] dark:text-[#A1A1AA]">
              <Briefcase className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-semibold text-[#18181B] dark:text-white mb-2">
              {jobs.length === 0 ? 'No Positions Created' : 'No Matching Positions'}
            </h3>
            <p className="text-sm text-[#71717A] dark:text-[#A1A1AA] mb-6 max-w-md mx-auto">
              {jobs.length === 0
                ? 'Create a position to start screening candidate resumes against targeted role requirements.'
                : 'Adjust your search terms or status filter to see other positions.'}
            </p>
            {jobs.length === 0 && (
              <button
                onClick={openCreateModal}
                className="px-5 py-2.5 bg-[#18181B] text-white hover:bg-black dark:bg-[#EDEDED] dark:text-[#1E1E1E] dark:hover:bg-white rounded-xl text-sm font-medium transition-all shadow-sm inline-flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Create First Position
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {displayedJobs.map((job) => (
              <div
                key={job.id}
                className={`group bg-white dark:bg-[#12131A] rounded-2xl border transition-all duration-200 overflow-hidden shadow-sm ${currentJobId === job.id
                  ? 'border-[#18181B] dark:border-white ring-1 ring-[#18181B] dark:ring-white'
                  : 'border-[#E5E7EB] dark:border-[#27272A] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]'
                  }`}
              >
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                    <div className="flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-lg font-bold text-[#18181B] dark:text-white">{job.title}</h3>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(job.status).color}`}>
                          {getStatusBadge(job.status).icon}
                          {getStatusBadge(job.status).label}
                        </span>
                        {currentJobId === job.id && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF4FF] dark:bg-[#1E2235] text-[#3559E0] dark:text-[#93B4FF] border border-[#D5E2FF]/70 dark:border-[#2D3748] text-xs font-medium">
                            <Target className="h-3 w-3" />
                            Active Context
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#A1A1AA] line-clamp-2 leading-relaxed">{job.description}</p>

                      <div className="flex flex-wrap gap-1.5">
                        {job.requiredSkills.slice(0, 6).map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] rounded-lg text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A]"
                          >
                            {skill}
                          </span>
                        ))}
                        {job.requiredSkills.length > 6 && (
                          <span className="px-2.5 py-1 bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] rounded-lg text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A]">
                            +{job.requiredSkills.length - 6} more
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#71717A] dark:text-[#A1A1AA] pt-1">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#A1A1AA]" />
                          {new Date(job.createdAt).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1.5 font-mono">
                          <Users className="h-3.5 w-3.5 text-[#A1A1AA]" />
                          {job.candidateCount} candidates evaluated
                        </span>
                        {job.experience && (
                          <span className="flex items-center gap-1.5">
                            <Briefcase className="h-3.5 w-3.5 text-[#A1A1AA]" />
                            {job.experience}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap lg:flex-col gap-2 pt-2 lg:pt-0">
                      {currentJobId !== job.id && (
                        <button
                          onClick={() => handleSetActive(job)}
                          className="px-3.5 py-2 bg-[#18181B] text-white hover:bg-black dark:bg-white dark:text-[#18181B] dark:hover:bg-[#F4F4F5] rounded-xl text-xs font-medium transition-all shadow-sm flex items-center justify-center gap-1.5"
                        >
                          <Target className="h-3.5 w-3.5" />
                          Set as Active
                        </button>
                      )}

                      <Link href={`/results?jobId=${job.id}`}>
                        <button
                          className="w-full px-3.5 py-2 bg-[#EFF4FF] dark:bg-[#1E2235] text-[#3559E0] dark:text-[#93B4FF] border border-[#D5E2FF]/70 dark:border-[#2D3748] hover:opacity-90 rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-1.5"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Candidates
                        </button>
                      </Link>

                      <button
                        onClick={() => openEditModal(job)}
                        className="px-3.5 py-2 bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1D24] rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-1.5"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#71717A]" />
                        Edit
                      </button>

                      <button
                        onClick={() => setShowDeleteConfirm(job.id)}
                        className="px-3.5 py-2 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200/60 dark:border-rose-900/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-1.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quick Actions */}
        {jobs.length > 0 && (
          <div className="mt-12 flex flex-col sm:flex-row justify-center gap-3 pt-6 border-t border-[#E5E7EB] dark:border-[#27272A]">
            <Link href="/job-description">
              <button
                className="px-6 py-3 bg-white dark:bg-[#12131A] text-[#18181B] dark:text-white rounded-xl text-sm font-medium border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <FileText className="h-4 w-4 text-[#71717A]" />
                Job Description Assistant
              </button>
            </Link>
            <Link href="/results">
              <button
                className="px-6 py-3 bg-[#18181B] text-white hover:bg-black dark:bg-white dark:text-[#18181B] dark:hover:bg-[#F4F4F5] rounded-xl text-sm font-medium transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <Users className="h-4 w-4" />
                View All Evaluations
                <ChevronRight className="h-4 w-4" />
              </button>
            </Link>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-white dark:bg-[#12131A] rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-auto border border-[#E5E7EB] dark:border-[#27272A]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="sticky top-0 bg-white dark:bg-[#12131A] border-b border-[#E5E7EB] dark:border-[#27272A] p-5 flex items-center justify-between z-10">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center shadow-sm">
                    {editingJob ? <Edit3 className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#18181B] dark:text-white tracking-tight">
                      {editingJob ? 'Edit Job Requisition' : 'Create Job Requisition'}
                    </h2>
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                      {editingJob ? 'Update requisition criteria and settings' : 'Define role requirements and ingestion behavior'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-2 rounded-lg hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA] transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Senior Full-Stack Engineer"
                    className="w-full px-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-sm text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                    Job Description *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Outline key responsibilities, team scope, and primary deliverables..."
                    className="w-full px-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-sm text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                    Required Skills *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.requiredSkills}
                    onChange={(e) => setFormData(prev => ({ ...prev, requiredSkills: e.target.value }))}
                    placeholder="e.g., React, TypeScript, Python, FastAPI, PostgreSQL"
                    className="w-full px-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-sm text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                  />
                  <p className="mt-1 text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                    Separate target skills with commas for matching
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                    Experience Level
                  </label>
                  <input
                    type="text"
                    value={formData.experience}
                    onChange={(e) => setFormData(prev => ({ ...prev, experience: e.target.value }))}
                    placeholder="e.g., 4+ years, Senior level"
                    className="w-full px-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-sm text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                  />
                </div>

                {/* Application Mode Toggle */}
                {!editingJob && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1">
                      Candidate Portal Applications
                    </label>
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-2.5">
                      Configure how incoming applications are triaged into the pipeline.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {/* Auto-include */}
                      <button
                        type="button"
                        onClick={() => setApplicationMode('auto_include')}
                        className={`relative p-3 rounded-xl border text-left transition-all ${
                          applicationMode === 'auto_include'
                            ? 'border-[#18181B] dark:border-white bg-[#F4F4F5]/70 dark:bg-[#1F202B]'
                            : 'border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-[#D1D5DB] dark:hover:border-[#3F3F46]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            applicationMode === 'auto_include'
                              ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                              : 'bg-white dark:bg-[#27272A] text-[#71717A] border border-[#E5E7EB] dark:border-[#27272A]'
                          }`}>
                            <Zap className="h-3.5 w-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-[#18181B] dark:text-white">Auto-Include</p>
                            <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">Direct into pipeline</p>
                          </div>
                        </div>
                        {applicationMode === 'auto_include' && (
                          <div className="absolute top-2.5 right-2.5">
                            <CheckCircle className="h-3.5 w-3.5 text-[#18181B] dark:text-white" />
                          </div>
                        )}
                      </button>

                      {/* Require Approval */}
                      <button
                        type="button"
                        onClick={() => setApplicationMode('require_approval')}
                        className={`relative p-3 rounded-xl border text-left transition-all ${
                          applicationMode === 'require_approval'
                            ? 'border-[#18181B] dark:border-white bg-[#F4F4F5]/70 dark:bg-[#1F202B]'
                            : 'border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-[#D1D5DB] dark:hover:border-[#3F3F46]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            applicationMode === 'require_approval'
                              ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                              : 'bg-white dark:bg-[#27272A] text-[#71717A] border border-[#E5E7EB] dark:border-[#27272A]'
                          }`}>
                            <ShieldCheck className="h-3.5 w-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-[#18181B] dark:text-white">Require Approval</p>
                            <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">Triage before ranking</p>
                          </div>
                        </div>
                        {applicationMode === 'require_approval' && (
                          <div className="absolute top-2.5 right-2.5">
                            <CheckCircle className="h-3.5 w-3.5 text-[#18181B] dark:text-white" />
                          </div>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 px-4 py-2.5 bg-[#F4F4F5] dark:bg-[#27272A] text-[#18181B] dark:text-white rounded-xl text-xs font-semibold hover:bg-[#E4E4E7] dark:hover:bg-[#3F3F46] transition-all"
                  >
                    Cancel
                  </button>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.005 }}
                    whileTap={{ scale: 0.995 }}
                    className="flex-1 px-4 py-2.5 bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] rounded-xl text-xs font-semibold shadow-sm transition-all"
                  >
                    {editingJob ? 'Update Requisition' : 'Create Requisition'}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
            onClick={() => setShowDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="bg-white dark:bg-[#12131A] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#E5E7EB] dark:border-[#27272A]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-900/40 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="h-5 w-5 text-rose-600 dark:text-rose-400" />
              </div>
              <h3 className="text-base font-bold text-[#18181B] dark:text-white text-center mb-1.5">
                Delete Requisition?
              </h3>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] text-center mb-6 leading-relaxed">
                This action will permanently delete this job requisition and detach associated candidate scores. This operation cannot be undone.
              </p>
              {deleteError && (
                <p className="text-rose-600 dark:text-rose-400 text-xs text-center mb-4">
                  {deleteError}
                </p>
              )}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => { setShowDeleteConfirm(null); setDeleteError(null); }}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2.5 bg-[#F4F4F5] dark:bg-[#27272A] text-[#18181B] dark:text-white rounded-xl text-xs font-semibold hover:bg-[#E4E4E7] dark:hover:bg-[#3F3F46] transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={!isDeleting ? { scale: 1.005 } : undefined}
                  whileTap={!isDeleting ? { scale: 0.995 } : undefined}
                  onClick={() => handleDelete(showDeleteConfirm)}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all disabled:opacity-70 flex items-center justify-center gap-2"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    'Delete Requisition'
                  )}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
