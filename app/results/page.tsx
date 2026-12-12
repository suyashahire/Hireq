'use client';

import { useState, useMemo, useEffect, useRef, useCallback, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Trophy, Mail, Phone, FileText, MessageSquare, AlertCircle, CheckCircle, Trash2, ArrowRight, Crown, Star, Users, TrendingUp, Search, X, Filter, SlidersHorizontal, Square, CheckSquare, Loader2, Download, GitCompare, Briefcase, GraduationCap, Award, BarChart3, Heart, Sparkles, Eye, ChevronRight, Zap, Target, Shield, FolderPlus, Tags, Plus, RefreshCw, StickyNote, Tag, ChevronDown, UserCheck, Clock, Send, XCircle, CircleDot, HelpCircle, Copy, Lightbulb, LayoutGrid, GripVertical } from 'lucide-react';
import Button from '@/components/ui/Button';
import { useStore, Job, CandidateJobAssignment, type Resume } from '@/store/useStore';
import * as api from '@/lib/api';
import RealtimeIndicator from '@/components/features/RealtimeIndicator';
import PendingApplicationsBanner from '@/components/features/PendingApplicationsBanner';
import { ResultsSkeleton } from '@/components/ui/Skeleton';

function ResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { 
    filteredResumes, 
    jobDescription, 
    useRealApi, 
    isAuthenticated, 
    removeResume,
    setResumes,
    setFilteredResumes,
    shortlistedIds, 
    toggleShortlist,
    // Multi-job support
    jobs,
    currentJobId,
    setCurrentJobId,
    candidateJobAssignments,
    assignCandidateToJob,
    unassignCandidateFromJob,
    getCandidatesForJob,
    getJobsForCandidate,
    updateCandidateJobStatus,
    // Notes & Tags
    candidateNotes,
    candidateTags,
    availableTags,
    addCandidateNote,
    addTagToCandidate,
    removeTagFromCandidate,
    // Activity
    addActivity,
    // Session fetch tracking
    hasFetchedSessionData,
    setHasFetchedSessionData,
    // Results refresh trigger
    resultsVersion,
    bumpResultsVersion
  } = useStore();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);
  
  // Job filter state (from URL or current job)
  const [selectedJobFilter, setSelectedJobFilter] = useState<string | 'all'>('all');
  const [showAssignModal, setShowAssignModal] = useState<string | null>(null);
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [scoreFilter, setScoreFilter] = useState<'all' | 'excellent' | 'good' | 'fair' | 'low' | 'unscreened'>('all');
  const [minScore, setMinScore] = useState(0);
  const [maxScore, setMaxScore] = useState(100);
  const [showFilters, setShowFilters] = useState(false);
  
  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  
  // Comparison modal state
  const [showComparison, setShowComparison] = useState(false);
  
  // Shortlist filter state
  const [showShortlistOnly, setShowShortlistOnly] = useState(false);
  
  // Hover state for cards
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  
  // Notes & Tags state
  const [showNotesModal, setShowNotesModal] = useState<string | null>(null);
  const [showTagsDropdown, setShowTagsDropdown] = useState<string | null>(null);
  const [showStatusDropdown, setShowStatusDropdown] = useState<string | null>(null);
  const [newNoteText, setNewNoteText] = useState('');
  
  // Bulk status change state
  const [showBulkStatusDropdown, setShowBulkStatusDropdown] = useState(false);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  
  // Interview Questions Generator state
  const [showQuestionsModal, setShowQuestionsModal] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState<{ category: string; questions: string[] }[]>([]);
  const [copiedQuestion, setCopiedQuestion] = useState<string | null>(null);
  
  // Kanban board modal state
  const [showKanbanModal, setShowKanbanModal] = useState(false);
  
  // Email popup for non-portal candidates
  const [showEmailPopup, setShowEmailPopup] = useState<{ name: string; email: string } | null>(null);
  
  // Drag and drop state for Kanban
  const [draggedCandidate, setDraggedCandidate] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

  // Pipeline status config
  const pipelineStatuses: { value: CandidateJobAssignment['status']; label: string; color: string; icon: React.ReactNode }[] = [
    { value: 'new', label: 'New', color: 'bg-gray-500', icon: <CircleDot className="h-3 w-3" /> },
    { value: 'screening', label: 'Screening', color: 'bg-blue-500', icon: <Search className="h-3 w-3" /> },
    { value: 'interview', label: 'Interview', color: 'bg-purple-500', icon: <MessageSquare className="h-3 w-3" /> },
    { value: 'offer', label: 'Offer', color: 'bg-amber-500', icon: <Send className="h-3 w-3" /> },
    { value: 'hired', label: 'Hired', color: 'bg-emerald-500', icon: <UserCheck className="h-3 w-3" /> },
    { value: 'rejected', label: 'Rejected', color: 'bg-red-500', icon: <XCircle className="h-3 w-3" /> },
  ];

  // Interview question templates
  const generateInterviewQuestions = useCallback((job: Job) => {
    const questions: { category: string; questions: string[] }[] = [];
    
    // Technical Skills Questions
    if (job.requiredSkills && job.requiredSkills.length > 0) {
      const skillQuestions = job.requiredSkills.slice(0, 5).flatMap(skill => [
        `Can you describe your experience with ${skill}?`,
        `What projects have you completed using ${skill}?`,
        `How would you rate your proficiency in ${skill} and why?`,
      ]);
      questions.push({
        category: 'Technical Skills',
        questions: skillQuestions.slice(0, 8)
      });
    }
    
    // Experience Questions
    const experienceQuestions = [
      `Tell me about your most challenging project and how you overcame obstacles.`,
      `Describe a situation where you had to learn a new technology quickly.`,
      `How do you stay updated with the latest industry trends?`,
      `Can you walk me through your typical approach to solving complex problems?`,
    ];
    if (job.experience) {
      experienceQuestions.unshift(
        `You mentioned ${job.experience} of experience is required. Can you highlight relevant experience that matches this?`
      );
    }
    questions.push({
      category: 'Experience & Background',
      questions: experienceQuestions
    });
    
    // Behavioral Questions
    questions.push({
      category: 'Behavioral',
      questions: [
        `Tell me about a time you had a disagreement with a team member. How did you handle it?`,
        `Describe a situation where you had to meet a tight deadline. What was your approach?`,
        `Give an example of when you received constructive criticism. How did you respond?`,
        `Tell me about a time you failed and what you learned from it.`,
        `How do you prioritize tasks when you have multiple deadlines?`,
      ]
    });
    
    // Role-Specific Questions
    const roleTitle = job.title.toLowerCase();
    const roleQuestions: string[] = [];
    
    if (roleTitle.includes('senior') || roleTitle.includes('lead') || roleTitle.includes('manager')) {
      roleQuestions.push(
        `How do you mentor junior team members?`,
        `Describe your leadership style and how you motivate your team.`,
        `How do you handle underperforming team members?`,
      );
    }
    if (roleTitle.includes('frontend') || roleTitle.includes('ui') || roleTitle.includes('ux')) {
      roleQuestions.push(
        `How do you ensure cross-browser compatibility in your projects?`,
        `What's your approach to responsive design?`,
        `How do you optimize frontend performance?`,
      );
    }
    if (roleTitle.includes('backend') || roleTitle.includes('api')) {
      roleQuestions.push(
        `How do you design scalable API architectures?`,
        `What's your approach to database optimization?`,
        `How do you handle security in backend systems?`,
      );
    }
    if (roleTitle.includes('fullstack') || roleTitle.includes('full stack')) {
      roleQuestions.push(
        `How do you balance frontend and backend development in your projects?`,
        `What's your preferred tech stack and why?`,
        `How do you ensure consistency between frontend and backend?`,
      );
    }
    if (roleTitle.includes('data') || roleTitle.includes('analyst')) {
      roleQuestions.push(
        `How do you approach data cleaning and preprocessing?`,
        `Describe a data-driven decision you helped make.`,
        `What tools do you use for data visualization?`,
      );
    }
    if (roleTitle.includes('devops') || roleTitle.includes('sre') || roleTitle.includes('infrastructure')) {
      roleQuestions.push(
        `How do you approach CI/CD pipeline design?`,
        `Describe your experience with container orchestration.`,
        `How do you handle incident response?`,
      );
    }
    
    if (roleQuestions.length > 0) {
      questions.push({
        category: `Role-Specific (${job.title})`,
        questions: roleQuestions
      });
    }
    
    // Culture Fit Questions
    questions.push({
      category: 'Culture & Fit',
      questions: [
        `Why are you interested in this role?`,
        `What type of work environment do you thrive in?`,
        `Where do you see yourself in 5 years?`,
        `What motivates you to do your best work?`,
        `Do you have any questions for us?`,
      ]
    });
    
    return questions;
  }, []);

  // Handle copy question to clipboard
  const handleCopyQuestion = (question: string) => {
    navigator.clipboard.writeText(question);
    setCopiedQuestion(question);
    setTimeout(() => setCopiedQuestion(null), 2000);
  };

  // Fetch screening results from API (proper endpoint with scores)
  const candidateJobAssignmentsRef = useRef(candidateJobAssignments);
  candidateJobAssignmentsRef.current = candidateJobAssignments;
  const assignCandidateToJobRef = useRef(assignCandidateToJob);
  assignCandidateToJobRef.current = assignCandidateToJob;

  const fetchScreeningResultsFromApi = useCallback(async () => {
    setIsLoadingData(true);
    try {
      // Fetch jobs + uploaded resumes in parallel
      const [jobsData, uploadedResumes] = await Promise.all([
        api.getJobDescriptions().catch(() => [] as api.JobDescriptionResponse[]),
        api.getResumes().catch(() => [] as api.ResumeResponse[]),
      ]);
      
      const allScreenedResumes: Resume[] = [];
      
      // Fetch screening results for each job
      if (jobsData && jobsData.length > 0) {
        for (const job of jobsData) {
          try {
            const screeningResults = await api.getScreeningResults(job.id);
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
                jobId: job.id,
                jobTitle: job.title,
                source: r.source || 'hr_upload',
                applicationId: r.application_id,
                candidateUserId: r.candidate_user_id || undefined,
              }));
              allScreenedResumes.push(...resultsWithJob);
            }
          } catch {
            // No screening results for this job
          }
        }
      }
      
      // Deduplicate screened results by resume+job combo
      const uniqueResumes = new Map();
      allScreenedResumes.forEach(r => {
        const key = `${r.id}-${r.jobId}`;
        const existing = uniqueResumes.get(key);
        if (!existing || r.score > existing.score) {
          uniqueResumes.set(key, r);
        }
      });
      
      // Merge in uploaded resumes that haven't been screened yet
      // Track both IDs and emails of already-screened candidates to avoid duplicates
      const screenedResumeIds = new Set(allScreenedResumes.map(r => r.id));
      const screenedEmails = new Set(
        allScreenedResumes.map(r => r.email?.toLowerCase()).filter(Boolean)
      );
      if (uploadedResumes && uploadedResumes.length > 0) {
        const seenUnscreenedEmails = new Set<string>();
        for (const resume of uploadedResumes) {
          if (!screenedResumeIds.has(resume.id) && resume.is_parsed && resume.parsed_data) {
            const pd = resume.parsed_data;
            const email = (pd.email || '').toLowerCase();
            // Skip if this person already appears in screened results (by email)
            // or if we've already added an unscreened entry for this email
            if ((email && screenedEmails.has(email)) || (email && seenUnscreenedEmails.has(email))) {
              continue;
            }
            if (email) seenUnscreenedEmails.add(email);
            uniqueResumes.set(`${resume.id}-unscreened`, {
              id: resume.id,
              name: pd.name || resume.file_name || 'Unknown',
              email: pd.email || '',
              phone: pd.phone || '',
              skills: pd.skills || [],
              education: pd.education || '',
              experience: pd.experience || '',
              score: 0,
              skillMatches: [],
              jobId: '',
              jobTitle: '',
              source: 'hr_upload',
              applicationId: null,
              candidateUserId: null,
              isUnscreened: true,
            });
          }
        }
      }

      const dedupedResumes = Array.from(uniqueResumes.values());
      
      if (dedupedResumes.length > 0) {
        setFilteredResumes(dedupedResumes);
        setResumes(dedupedResumes);
        
        // Auto-create candidateJobAssignments for screened candidates
        dedupedResumes.forEach((r) => {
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
        setFilteredResumes([]);
        setResumes([]);
      }
    } catch (error) {
      console.error('Failed to fetch screening results:', error);
    } finally {
      setIsLoadingData(false);
    }
  }, [setResumes, setFilteredResumes]);

  // Fetch from API on mount when connected (only once per session)
  useEffect(() => {
    if (useRealApi && isAuthenticated && !hasFetchedSessionData) {
      setHasFetchedSessionData(true);
      fetchScreeningResultsFromApi();
    }
  }, [useRealApi, isAuthenticated, hasFetchedSessionData, setHasFetchedSessionData, fetchScreeningResultsFromApi]);

  // Re-fetch when results version changes (after approval/rejection)
  const lastResultsVersionRef = useRef(resultsVersion);
  useEffect(() => {
    if (resultsVersion > lastResultsVersionRef.current && useRealApi && isAuthenticated) {
      lastResultsVersionRef.current = resultsVersion;
      fetchScreeningResultsFromApi();
    }
  }, [resultsVersion, useRealApi, isAuthenticated, fetchScreeningResultsFromApi]);

  // Re-fetch when URL timestamp changes (after new upload/assignment)
  const lastTimestampRef = useRef<string | null>(null);
  useEffect(() => {
    const timestamp = searchParams.get('t');
    if (timestamp && timestamp !== lastTimestampRef.current && useRealApi && isAuthenticated) {
      lastTimestampRef.current = timestamp;
      fetchScreeningResultsFromApi();
    }
  }, [searchParams, useRealApi, isAuthenticated, fetchScreeningResultsFromApi]);

  // Note: hasFetchedSessionData is reset automatically by the store's logout function

  // Initialize job filter from URL
  useEffect(() => {
    const jobIdParam = searchParams.get('jobId');
    if (jobIdParam) {
      setSelectedJobFilter(jobIdParam);
    } else if (currentJobId) {
      setSelectedJobFilter(currentJobId);
    }
  }, [searchParams, currentJobId]);

  // Memoize stats BEFORE any early returns (Rules of Hooks)
  const stats = useMemo(() => {
    const unscreenedCount = filteredResumes.filter(r => r.isUnscreened).length;
    const screenedResumes = filteredResumes.filter(r => !r.isUnscreened);
    const excellentCount = screenedResumes.filter(r => r.score >= 75).length;
    const goodCount = screenedResumes.filter(r => r.score >= 60 && r.score < 75).length;
    const fairCount = screenedResumes.filter(r => r.score >= 45 && r.score < 60).length;
    const lowCount = screenedResumes.filter(r => r.score < 45).length;
    const avgScore = screenedResumes.length > 0
      ? Math.round(screenedResumes.reduce((acc, r) => acc + r.score, 0) / screenedResumes.length)
      : 0;
    
    return { total: filteredResumes.length, excellent: excellentCount, good: goodCount, fair: fairCount, low: lowCount, unscreened: unscreenedCount, avgScore };
  }, [filteredResumes]);

  // Filter candidates based on search and filters
  const displayedCandidates = useMemo(() => {
    let candidates = [...filteredResumes];
    
    // Job assignment filter
    if (selectedJobFilter !== 'all') {
      // Filter by the resume's jobId (set during screening) OR by manual candidateJobAssignments
      const assignedCandidateIds = candidateJobAssignments
        .filter(a => a.jobId === selectedJobFilter)
        .map(a => a.candidateId);
      candidates = candidates.filter(c => 
        c.jobId === selectedJobFilter || assignedCandidateIds.includes(c.id)
      );
    }
    
    // Shortlist filter
    if (showShortlistOnly) {
      candidates = candidates.filter(c => shortlistedIds.has(c.id));
    }
    
    // Text search (name, email, skills)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      candidates = candidates.filter(c => 
        c.name.toLowerCase().includes(query) ||
        c.email.toLowerCase().includes(query) ||
        c.skills.some(skill => skill.toLowerCase().includes(query))
      );
    }
    
    // Quick score filter
    if (scoreFilter !== 'all') {
      candidates = candidates.filter(c => {
        if (scoreFilter === 'unscreened') return c.isUnscreened === true;
        if (scoreFilter === 'excellent') return c.score >= 75 && !c.isUnscreened;
        if (scoreFilter === 'good') return c.score >= 60 && c.score < 75 && !c.isUnscreened;
        if (scoreFilter === 'fair') return c.score >= 45 && c.score < 60 && !c.isUnscreened;
        if (scoreFilter === 'low') return c.score < 45 && !c.isUnscreened;
        return true;
      });
    }
    
    // Custom score range
    candidates = candidates.filter(c => c.score >= minScore && c.score <= maxScore);
    
    return candidates;
  }, [filteredResumes, searchQuery, scoreFilter, minScore, maxScore, showShortlistOnly, shortlistedIds, selectedJobFilter, candidateJobAssignments]);

  // Get all unique skills for suggestions
  const allSkills = useMemo(() => {
    const skills = new Set<string>();
    filteredResumes.forEach(r => r.skills.forEach(s => skills.add(s)));
    return Array.from(skills).slice(0, 20);
  }, [filteredResumes]);

  const clearFilters = () => {
    setSearchQuery('');
    setScoreFilter('all');
    setMinScore(0);
    setMaxScore(100);
    setShowShortlistOnly(false);
    setSelectedJobFilter('all');
  };

  const hasActiveFilters = searchQuery || scoreFilter !== 'all' || minScore > 0 || maxScore < 100 || showShortlistOnly || selectedJobFilter !== 'all';

  // Selection handlers
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === displayedCandidates.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(displayedCandidates.map(c => c.id)));
    }
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  // Get candidates for comparison (2-3 selected)
  const comparisonCandidates = useMemo(() => {
    return displayedCandidates.filter(c => selectedIds.has(c.id)).slice(0, 3);
  }, [displayedCandidates, selectedIds]);

  const canCompare = selectedIds.size >= 2 && selectedIds.size <= 3;

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    
    const count = selectedIds.size;
    if (!confirm(`Are you sure you want to delete ${count} candidate${count > 1 ? 's' : ''}? This action cannot be undone.`)) {
      return;
    }

    setIsBulkDeleting(true);
    const idsToDelete = Array.from(selectedIds);
    let backendFailures = 0;

    for (const id of idsToDelete) {
      try {
        if (useRealApi && isAuthenticated) {
          await api.deleteResume(id);
        }
      } catch (error) {
        console.error(`Error deleting candidate ${id} from backend:`, error);
        backendFailures++;
      }
      // Always remove from local store regardless of backend success
      removeResume(id);
    }

    setSelectedIds(new Set());
    setIsBulkDeleting(false);

    if (backendFailures > 0) {
      alert(`Deleted ${idsToDelete.length} candidates locally. ${backendFailures} may not have synced with server.`);
    }
  };

  const handleBulkStatusChange = async (newStatus: CandidateJobAssignment['status']) => {
    if (selectedIds.size === 0 || selectedJobFilter === 'all') return;
    const count = selectedIds.size;
    const statusLabel = pipelineStatuses.find(s => s.value === newStatus)?.label || newStatus;
    if (!confirm(`Move ${count} candidate${count > 1 ? 's' : ''} to "${statusLabel}"?`)) return;

    setIsBulkUpdating(true);
    const ids = Array.from(selectedIds);

    for (const id of ids) {
      const candidate = displayedCandidates.find(c => c.id === id);
      if (!candidate) continue;

      // Optimistic update
      updateCandidateJobStatus(id, selectedJobFilter, newStatus);
      addActivity({
        type: 'status_changed',
        description: `${candidate.name} moved to ${statusLabel}`,
        candidateId: id,
        jobId: selectedJobFilter,
        metadata: { newStatus },
      });

      // Persist to backend
      if (candidate.applicationId) {
        try {
          await api.updateApplicationStatus(candidate.applicationId, newStatus);
        } catch (err) {
          console.error(`Failed to update status for ${id}:`, err);
        }
      }
    }

    setIsBulkUpdating(false);
    setShowBulkStatusDropdown(false);
    clearSelection();
  };

  const handleBulkMessage = () => {
    // Navigate to messages with first selected candidate pre-loaded
    const firstId = Array.from(selectedIds)[0];
    const candidate = displayedCandidates.find(c => c.id === firstId);
    if (candidate?.email) {
      router.push(`/messages?candidate=${firstId}`);
    } else {
      router.push('/messages');
    }
  };

  // CSV Export function
  const exportToCSV = () => {
    const candidatesToExport = selectedIds.size > 0 
      ? displayedCandidates.filter(c => selectedIds.has(c.id))
      : displayedCandidates;

    if (candidatesToExport.length === 0) {
      alert('No candidates to export');
      return;
    }

    const headers = ['Rank', 'Name', 'Email', 'Phone', 'Score', 'Match Level', 'Skills', 'Matched Skills', 'Experience', 'Education'];

    const rows = candidatesToExport.map((candidate, index) => {
      const matchLevel = candidate.score >= 75 ? 'Excellent' 
        : candidate.score >= 60 ? 'Good' 
        : candidate.score >= 45 ? 'Fair' 
        : 'Low';

      return [
        index + 1,
        `"${candidate.name.replace(/"/g, '""')}"`,
        candidate.email,
        candidate.phone || '',
        `${candidate.score}%`,
        matchLevel,
        `"${candidate.skills.join(', ').replace(/"/g, '""')}"`,
        `"${(candidate.skillMatches || []).join(', ').replace(/"/g, '""')}"`,
        `"${(candidate.experience || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
        `"${(candidate.education || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const timestamp = new Date().toISOString().split('T')[0];
    const jobTitle = jobDescription?.title?.replace(/[^a-z0-9]/gi, '_') || 'candidates';
    link.download = `${jobTitle}_candidates_${timestamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeleteCandidate = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}? This action cannot be undone.`)) {
      return;
    }

    setDeletingId(id);
    try {
      // Always try to delete from backend first when connected
      if (useRealApi && isAuthenticated) {
        await api.deleteResume(id);
      }
      // Only remove from local store after successful backend deletion
      removeResume(id);
    } catch (error) {
      console.error('Error deleting candidate:', error);
      // If backend delete failed, still remove from local store to maintain consistency
      // The candidate may already be deleted on backend or the error was transient
      removeResume(id);
      // Show warning instead of error since we still removed locally
      alert('Candidate removed. Note: There may have been an issue syncing with the server.');
    } finally {
      setDeletingId(null);
    }
  };

  const [reparsingId, setReparsingId] = useState<string | null>(null);

  const handleReparseResume = async (id: string) => {
    if (!useRealApi || !isAuthenticated) return;
    setReparsingId(id);
    try {
      const result = await api.reparseResume(id);
      // Update local store with re-parsed data
      const reparsed = {
        id: result.id,
        name: result.parsed_data?.name || 'Unknown',
        email: result.parsed_data?.email || '',
        phone: result.parsed_data?.phone || '',
        skills: result.parsed_data?.skills || [],
        education: result.parsed_data?.education || '',
        experience: result.parsed_data?.experience || '',
        score: 0,
      };
      // Refresh the results to get updated data
      fetchScreeningResultsFromApi();
    } catch (err) {
      console.error('Failed to reparse resume:', err);
      alert('Failed to reparse resume');
    } finally {
      setReparsingId(null);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-emerald-700 dark:text-emerald-400';
    if (score >= 60) return 'text-[#3559E0] dark:text-[#93B4FF]';
    if (score >= 45) return 'text-amber-700 dark:text-amber-400';
    return 'text-rose-700 dark:text-rose-400';
  };

  const getScoreRingColor = (score: number) => {
    if (score >= 75) return 'stroke-emerald-600 dark:stroke-emerald-400';
    if (score >= 60) return 'stroke-[#3559E0] dark:stroke-[#93B4FF]';
    if (score >= 45) return 'stroke-amber-600 dark:stroke-amber-400';
    return 'stroke-rose-600 dark:stroke-rose-400';
  };

  const getScoreGlow = (_score: number) => {
    return '';
  };

  const getScoreBadge = (score: number) => {
    if (score >= 75) return { 
      label: 'Strong Alignment', 
      color: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60', 
      icon: <Sparkles className="h-3.5 w-3.5" /> 
    };
    if (score >= 60) return { 
      label: 'Good Fit', 
      color: 'bg-[#EFF4FF] dark:bg-[#1E2235] text-[#3559E0] dark:text-[#93B4FF] border border-[#D5E2FF]/70 dark:border-[#2D3748]', 
      icon: <CheckCircle className="h-3.5 w-3.5" /> 
    };
    if (score >= 45) return { 
      label: 'Partial Match', 
      color: 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60', 
      icon: <Target className="h-3.5 w-3.5" /> 
    };
    return { 
      label: 'Review Needed', 
      color: 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/60', 
      icon: <Eye className="h-3.5 w-3.5" /> 
    };
  };

  const filterButtons = [
    { value: 'all', label: 'All', count: stats.total },
    { value: 'excellent', label: 'Strong Fit', count: stats.excellent },
    { value: 'good', label: 'Good Fit', count: stats.good },
    { value: 'fair', label: 'Partial', count: stats.fair },
    { value: 'low', label: 'Review', count: stats.low },
    { value: 'unscreened', label: 'Unscreened', count: stats.unscreened },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] text-[#18181B] dark:text-[#FAFAFA] font-sans antialiased transition-colors">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5E7EB] dark:border-[#27272A]">
            <div>
              {filteredResumes.length > 0 && (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 text-xs font-medium mb-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Evaluation Complete</span>
                </div>
              )}
              
              <h1 className="text-3xl lg:text-4xl font-semibold tracking-tight text-[#18181B] dark:text-white mb-2">
                Candidate Evaluation
              </h1>
              <p className="text-sm text-[#71717A] dark:text-[#A1A1AA]">
                {filteredResumes.length > 0 ? (
                  <>
                    <span className="font-semibold text-[#18181B] dark:text-white">{filteredResumes.length}</span> candidates evaluated
                    {(selectedJobFilter !== 'all' ? jobs.find(j => j.id === selectedJobFilter)?.title : jobDescription?.title) && (
                      <> for{' '}
                        <span className="font-medium text-[#18181B] dark:text-white underline decoration-[#D4D4D8] dark:decoration-[#3F3F46] underline-offset-4">
                          {selectedJobFilter !== 'all' ? jobs.find(j => j.id === selectedJobFilter)?.title : jobDescription?.title}
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  'Screen resumes against active positions to view candidate rankings and match insights'
                )}
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#12131A] text-[#18181B] dark:text-[#FAFAFA] rounded-xl text-sm font-medium border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-all shadow-sm"
              >
                <Download className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]" />
                {selectedIds.size > 0 ? `Export Selected (${selectedIds.size})` : 'Export CSV'}
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Pending Applications Banner */}
        {useRealApi && isAuthenticated && selectedJobFilter !== 'all' && (
          <PendingApplicationsBanner
            jobId={selectedJobFilter}
            onActionComplete={() => {
              bumpResultsVersion();
            }}
          />
        )}

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          {[
            { label: 'Total Candidates', value: stats.total, icon: <Users className="h-4 w-4" /> },
            { label: 'Strong Alignment', value: stats.excellent, icon: <Star className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> },
            { label: 'Good Fit', value: stats.good, icon: <CheckCircle className="h-4 w-4 text-[#3559E0] dark:text-[#93B4FF]" /> },
            { label: 'Avg Match Score', value: `${stats.avgScore}%`, icon: <TrendingUp className="h-4 w-4 text-slate-600 dark:text-slate-400" /> },
          ].map((stat, index) => (
            <div
              key={index}
              className="bg-white dark:bg-[#12131A] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-sm hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider">{stat.label}</span>
                <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] dark:bg-[#1C1D24] flex items-center justify-center text-[#18181B] dark:text-[#FAFAFA]">
                  {stat.icon}
                </div>
              </div>
              <p className="text-2xl lg:text-3xl font-bold font-mono tracking-tight text-[#18181B] dark:text-white">{stat.value}</p>
            </div>
          ))}
        </motion.div>

        {/* Search & Filter Section */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-sm p-5 mb-8"
        >
          {/* Search Bar */}
          <div className="flex flex-col lg:flex-row gap-3 mb-4">
            <div className="flex-1 relative group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA] group-focus-within:text-[#18181B] dark:group-focus-within:text-white transition-colors" />
              <input
                type="text"
                placeholder="Search by candidate name, email, or skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-sm text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white hover:bg-[#E5E7EB]/50 dark:hover:bg-[#27272A] transition-all"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                showFilters || hasActiveFilters
                  ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] shadow-sm'
                  : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] border border-[#E5E7EB] dark:border-[#27272A]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Advanced Filters</span>
              {hasActiveFilters && (
                <span className="px-1.5 py-0.2 bg-white/20 dark:bg-black/20 rounded-full text-xs font-semibold">
                  {(scoreFilter !== 'all' ? 1 : 0) + (minScore > 0 || maxScore < 100 ? 1 : 0) + (showShortlistOnly ? 1 : 0)}
                </span>
              )}
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F4F4F5] dark:border-[#1E202B]">
            {/* Job Filter Dropdown */}
            {jobs.length > 0 && (
              <>
                <div className="relative">
                  <select
                    value={selectedJobFilter}
                    onChange={(e) => setSelectedJobFilter(e.target.value)}
                    className="appearance-none pl-9 pr-8 py-2 bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white rounded-xl text-xs font-semibold cursor-pointer focus:outline-none border border-[#E5E7EB] dark:border-[#27272A] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-all"
                  >
                    <option value="all">All Roles</option>
                    {jobs.map((job) => {
                      const screenedForJob = filteredResumes.filter((r: Resume) => r.jobId === job.id).length;
                      const manuallyAssigned = candidateJobAssignments.filter(a => a.jobId === job.id && !filteredResumes.some((r: Resume) => r.id === a.candidateId && r.jobId === job.id)).length;
                      const totalCount = screenedForJob + manuallyAssigned;
                      return (
                        <option key={job.id} value={job.id}>
                          {job.title} ({totalCount})
                        </option>
                      );
                    })}
                  </select>
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                </div>
                
                {/* Interview Questions Generator Button */}
                {selectedJobFilter !== 'all' && (
                  <button
                    onClick={() => {
                      const job = jobs.find(j => j.id === selectedJobFilter);
                      if (job) {
                        const questions = generateInterviewQuestions(job);
                        setGeneratedQuestions(questions);
                        setShowQuestionsModal(true);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-white rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-all"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                    <span>Interview Questions</span>
                  </button>
                )}
                
                <div className="w-px h-6 bg-[#E5E7EB] dark:bg-[#27272A] mx-1" />
              </>
            )}
            
            {/* Shortlist Toggle */}
            <button
              onClick={() => setShowShortlistOnly(!showShortlistOnly)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                showShortlistOnly
                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-900/40'
                  : 'bg-white dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1D24]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${showShortlistOnly ? 'fill-current text-rose-600' : 'text-[#A1A1AA]'}`} />
              <span>Shortlisted</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] ${showShortlistOnly ? 'bg-rose-200/50 dark:bg-rose-900/60' : 'bg-[#F4F4F5] dark:bg-[#27272A]'}`}>
                {shortlistedIds.size}
              </span>
            </button>

            <div className="w-px h-6 bg-[#E5E7EB] dark:bg-[#27272A] mx-1" />

            {/* Score Filter Pills */}
            {filterButtons.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setScoreFilter(filter.value as typeof scoreFilter)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  scoreFilter === filter.value
                    ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] shadow-sm'
                    : 'bg-white dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1D24]'
                }`}
              >
                <span>{filter.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[11px] ${scoreFilter === filter.value ? 'bg-white/20 dark:bg-black/20' : 'bg-[#F4F4F5] dark:bg-[#27272A]'}`}>
                  {filter.count}
                </span>
              </button>
            ))}
            
            {/* Pipeline Board Button */}
            {selectedJobFilter !== 'all' && (
              <>
                <div className="w-px h-6 bg-[#E5E7EB] dark:bg-[#27272A] mx-1" />
                <button
                  onClick={() => setShowKanbanModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] hover:opacity-90 transition-all shadow-sm"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Pipeline Board</span>
                </button>
              </>
            )}
          </div>

          {/* Advanced Filters Panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-4 pt-4 border-t border-[#E5E7EB] dark:border-[#27272A]">
                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Score Range */}
                    <div className="bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl p-3.5 border border-[#E5E7EB] dark:border-[#27272A]">
                      <label className="block text-xs font-semibold text-[#18181B] dark:text-[#E4E4E7] mb-2.5">
                        Score Threshold: <span className="font-mono text-[#3559E0] dark:text-[#93B4FF]">{minScore}%</span> - <span className="font-mono text-[#3559E0] dark:text-[#93B4FF]">{maxScore}%</span>
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={minScore}
                          onChange={(e) => setMinScore(Math.min(Number(e.target.value), maxScore))}
                          className="flex-1 h-1.5 bg-[#E5E7EB] dark:bg-[#27272A] rounded-full appearance-none cursor-pointer accent-[#18181B] dark:accent-white"
                        />
                        <span className="text-xs text-[#A1A1AA] font-medium">to</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={maxScore}
                          onChange={(e) => setMaxScore(Math.max(Number(e.target.value), minScore))}
                          className="flex-1 h-1.5 bg-[#E5E7EB] dark:bg-[#27272A] rounded-full appearance-none cursor-pointer accent-[#18181B] dark:accent-white"
                        />
                      </div>
                    </div>

                    {/* Skill Suggestions */}
                    <div className="bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl p-3.5 border border-[#E5E7EB] dark:border-[#27272A]">
                      <label className="block text-xs font-semibold text-[#18181B] dark:text-[#E4E4E7] mb-2">
                        Quick Skill Filter
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {allSkills.slice(0, 8).map((skill) => (
                          <button
                            key={skill}
                            onClick={() => setSearchQuery(skill)}
                            className="px-2.5 py-1 bg-white dark:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA] rounded-lg text-xs font-medium hover:text-[#18181B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#3F3F46] transition-all"
                          >
                            {skill}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {hasActiveFilters && (
                    <button
                      onClick={clearFilters}
                      className="mt-3 text-xs text-rose-600 dark:text-rose-400 hover:underline font-semibold flex items-center gap-1.5"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reset filters
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Results count */}
          {hasActiveFilters && (
            <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#27272A]">
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Showing <span className="font-semibold text-[#18181B] dark:text-white">{displayedCandidates.length}</span> of{' '}
                <span className="font-semibold">{filteredResumes.length}</span> candidates
              </p>
            </div>
          )}
        </motion.div>

        {/* Top Candidate Spotlight */}
        {displayedCandidates.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-8"
          >
            <div className="bg-white dark:bg-[#12131A] rounded-2xl p-6 lg:p-7 border border-[#E5E7EB] dark:border-[#27272A] shadow-sm hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-all">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
                    <Crown className="h-7 w-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 uppercase tracking-wider">Top Evaluated Candidate</span>
                    </div>
                    <h3 className="text-2xl font-bold text-[#18181B] dark:text-white tracking-tight">{displayedCandidates[0].name}</h3>
                    <p className="text-sm text-[#71717A] dark:text-[#A1A1AA] flex items-center gap-2 mt-1">
                      <Mail className="h-3.5 w-3.5" />
                      {displayedCandidates[0].email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-4xl lg:text-5xl font-bold font-mono tracking-tight text-[#18181B] dark:text-white">{displayedCandidates[0].score}%</p>
                    <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${getScoreBadge(displayedCandidates[0].score).color}`}>
                      {getScoreBadge(displayedCandidates[0].score).label}
                    </span>
                  </div>
                  <Link href={`/reports/${displayedCandidates[0].id}`}>
                    <button
                      className="px-5 py-2.5 bg-[#18181B] text-white hover:bg-black dark:bg-white dark:text-[#18181B] dark:hover:bg-[#F4F4F5] rounded-xl text-sm font-medium transition-all shadow-sm flex items-center gap-2"
                    >
                      <Eye className="h-4 w-4" />
                      View Evaluation
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Bulk Selection Bar */}
        <AnimatePresence>
          {selectedIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              className="mb-6 bg-white dark:bg-[#12131A] rounded-2xl border border-[#18181B] dark:border-[#FAFAFA] p-4 shadow-md"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#18181B] dark:bg-white flex items-center justify-center text-white dark:text-[#18181B]">
                    <CheckSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-[#18181B] dark:text-white">
                      {selectedIds.size} candidates selected
                    </p>
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                      Batch operations available
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={clearSelection}
                    className="px-3.5 py-2 bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-all"
                  >
                    Clear
                  </button>

                  {/* Bulk Status Change */}
                  {selectedJobFilter !== 'all' && (
                    <div className="relative">
                      <button
                        onClick={() => setShowBulkStatusDropdown(!showBulkStatusDropdown)}
                        disabled={isBulkUpdating}
                        className="px-4 py-2 bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isBulkUpdating ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          <>
                            <Tags className="h-3.5 w-3.5" />
                            Update Status
                            <ChevronDown className="h-3 w-3" />
                          </>
                        )}
                      </button>
                      <AnimatePresence>
                        {showBulkStatusDropdown && (
                          <motion.div
                            initial={{ opacity: 0, y: -4, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -4, scale: 0.95 }}
                            className="absolute top-full mt-2 right-0 z-50 w-48 bg-white dark:bg-[#12131A] rounded-xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xl overflow-hidden"
                          >
                            {pipelineStatuses.map((status) => (
                              <button
                                key={status.value}
                                onClick={() => handleBulkStatusChange(status.value)}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-[#18181B] dark:text-[#E4E4E7] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                              >
                                <span className={`w-2 h-2 rounded-full ${status.color}`} />
                                {status.label}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* Bulk Message */}
                  <button
                    onClick={handleBulkMessage}
                    className="px-3.5 py-2 bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-white rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-all flex items-center gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Message
                  </button>

                  {canCompare && (
                    <button
                      onClick={() => setShowComparison(true)}
                      className="px-3.5 py-2 bg-[#EFF4FF] dark:bg-[#1E2235] text-[#3559E0] dark:text-[#93B4FF] rounded-xl text-xs font-medium border border-[#D5E2FF]/70 dark:border-[#2D3748] hover:opacity-90 transition-all flex items-center gap-1.5"
                    >
                      <GitCompare className="h-3.5 w-3.5" />
                      Compare
                    </button>
                  )}
                  {selectedIds.size > 3 && (
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                      Select 2-3 to compare
                    </span>
                  )}
                  <button
                    onClick={handleBulkDelete}
                    disabled={isBulkDeleting}
                    className="px-3.5 py-2 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-medium border border-rose-200/60 dark:border-rose-900/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-all flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isBulkDeleting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Select All Header */}
        {displayedCandidates.length > 0 && (
          <div className="mb-4 flex items-center justify-between">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-2.5 text-xs font-semibold text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white transition-colors group"
            >
              <span className={`p-1 rounded-lg transition-all ${selectedIds.size === displayedCandidates.length && displayedCandidates.length > 0 ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]' : 'bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A]'}`}>
                {selectedIds.size === displayedCandidates.length && displayedCandidates.length > 0 ? (
                  <CheckSquare className="h-4 w-4" />
                ) : (
                  <Square className="h-4 w-4" />
                )}
              </span>
              {selectedIds.size === displayedCandidates.length && displayedCandidates.length > 0 
                ? 'Deselect All' 
                : `Select All Candidates (${displayedCandidates.length})`}
            </button>
            {selectedIds.size > 0 && selectedIds.size < displayedCandidates.length && (
              <span className="text-xs text-[#71717A] dark:text-[#A1A1AA] font-mono">
                {selectedIds.size} of {displayedCandidates.length} selected
              </span>
            )}
          </div>
        )}

        {/* Candidate List */}
        {isLoadingData ? (
          <ResultsSkeleton />
        ) : displayedCandidates.length === 0 && !hasActiveFilters ? (
          <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-16 text-center shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-[#F4F4F5] dark:bg-[#1C1D24] flex items-center justify-center mx-auto mb-5 text-[#71717A] dark:text-[#A1A1AA]">
              <Users className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-semibold text-[#18181B] dark:text-white mb-2">No Candidates Evaluated</h3>
            <p className="text-sm text-[#71717A] dark:text-[#A1A1AA] mb-6 max-w-md mx-auto">
              Upload candidate resumes and screen them against job requisitions to view evaluation rankings here.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/upload-resume">
                <button className="px-5 py-2.5 bg-[#18181B] text-white hover:bg-black dark:bg-white dark:text-[#18181B] dark:hover:bg-[#F4F4F5] rounded-xl text-sm font-medium transition-all shadow-sm inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Upload Resumes
                  <ArrowRight className="h-4 w-4" />
                </button>
              </Link>
              <Link href="/jobs">
                <button className="px-5 py-2.5 bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white rounded-xl text-sm font-medium border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-all inline-flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  View Positions
                </button>
              </Link>
            </div>
          </div>
        ) : displayedCandidates.length === 0 && hasActiveFilters ? (
          <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-16 text-center shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-[#F4F4F5] dark:bg-[#1C1D24] flex items-center justify-center mx-auto mb-5 text-[#71717A] dark:text-[#A1A1AA]">
              <Filter className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-semibold text-[#18181B] dark:text-white mb-2">No matches found</h3>
            <p className="text-sm text-[#71717A] dark:text-[#A1A1AA] mb-6 max-w-md mx-auto">
              Adjust your search keywords or filter criteria to view more candidates.
            </p>
            <button
              onClick={clearFilters}
              className="px-5 py-2.5 bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] rounded-xl text-sm font-medium transition-all shadow-sm"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedCandidates.map((candidate, index) => {
              const scoreBadge = getScoreBadge(candidate.score);
              const ringColor = getScoreRingColor(candidate.score);
              return (
                <div
                  key={candidate.id}
                  className={`group relative bg-white dark:bg-[#12131A] rounded-2xl border transition-all duration-200 overflow-hidden shadow-sm ${
                    selectedIds.has(candidate.id)
                      ? 'border-[#18181B] dark:border-white ring-1 ring-[#18181B] dark:ring-white'
                      : 'border-[#E5E7EB] dark:border-[#27272A] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]'
                  }`}
                >
                  <div className="relative flex flex-col lg:flex-row">
                    {/* Rank & Score Section */}
                    <div 
                      onClick={() => toggleSelect(candidate.id)}
                      className="relative lg:w-44 flex flex-col items-center justify-center p-6 bg-[#F9FAFB] dark:bg-[#161720] border-b lg:border-b-0 lg:border-r border-[#E5E7EB] dark:border-[#27272A] cursor-pointer transition-colors group-hover:bg-[#F4F4F5] dark:group-hover:bg-[#1A1B26]"
                    >
                      {/* Selection checkbox */}
                      <div className="absolute top-3.5 left-3.5 p-1.5 rounded-lg bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] transition-all">
                        {selectedIds.has(candidate.id) ? (
                          <CheckSquare className="h-4 w-4 text-[#18181B] dark:text-white" />
                        ) : (
                          <Square className="h-4 w-4 text-[#A1A1AA]" />
                        )}
                      </div>
                      
                      {/* Rank badge */}
                      <div className="absolute top-3.5 right-3.5 px-2 py-0.5 rounded-full bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A]">
                        <span className="text-[11px] font-mono font-medium text-[#71717A] dark:text-[#A1A1AA]">#{index + 1}</span>
                      </div>
                      
                      {/* Circular score gauge */}
                      <div className="relative w-24 h-24 mt-2">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            fill="none"
                            stroke="currentColor"
                            className="text-[#E5E7EB] dark:text-[#27272A]"
                            strokeWidth="6"
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            fill="none"
                            className={`${candidate.isUnscreened ? 'stroke-[#A1A1AA]' : ringColor} transition-all duration-700`}
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeDasharray={`${candidate.score * 2.51} 251`}
                          />
                        </svg>
                        {/* Score text */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          {candidate.isUnscreened ? (
                            <>
                              <span className="text-sm font-semibold font-mono text-[#71717A] dark:text-[#A1A1AA]">N/A</span>
                              <span className="text-[9px] font-medium text-[#A1A1AA] uppercase tracking-wider">Unscored</span>
                            </>
                          ) : (
                            <>
                              <span className="text-2xl font-bold font-mono tracking-tight text-[#18181B] dark:text-white">{Math.round(candidate.score)}</span>
                              <span className="text-[9px] font-medium text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider">Match %</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                  {/* Main Content */}
                  <div className="flex-1 p-5 lg:p-6">
                    <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-5">
                      <div className="flex-1 space-y-4">
                        {/* Name & Badge Row */}
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-xl font-bold text-[#18181B] dark:text-white tracking-tight">{candidate.name}</h3>
                          {candidate.isUnscreened ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A]">
                              <Clock className="h-3 w-3" />
                              Unscored
                            </span>
                          ) : (
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${scoreBadge.color}`}>
                              {scoreBadge.icon}
                              {scoreBadge.label}
                            </span>
                          )}
                          {/* Source Badge */}
                          {candidate.source === 'candidate_portal' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF4FF] dark:bg-[#1E2235] text-[#3559E0] dark:text-[#93B4FF] text-xs font-medium border border-[#D5E2FF]/70 dark:border-[#2D3748]">
                              <Users className="h-3 w-3" />
                              Direct Applicant
                            </span>
                          )}
                          {shortlistedIds.has(candidate.id) && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-medium border border-rose-200/60 dark:border-rose-900/40">
                              <Heart className="h-3 w-3 fill-current" />
                              Shortlisted
                            </span>
                          )}
                          {/* Candidate Tags */}
                          {candidateTags[candidate.id]?.map((tagId) => {
                            const tag = availableTags.find(t => t.id === tagId);
                            if (!tag) return null;
                            return (
                              <span
                                key={tagId}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#18181B] text-xs font-medium text-[#18181B] dark:text-[#E4E4E7] border border-[#E5E7EB] dark:border-[#27272A]"
                              >
                                <Tag className="h-2.5 w-2.5 text-[#71717A]" />
                                {tag.label}
                              </span>
                            );
                          })}
                        </div>
                        
                        {/* Contact Info */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#F8F9FD] dark:bg-[#18181B] rounded-lg text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A]">
                            <Mail className="h-3.5 w-3.5 text-[#A1A1AA]" />
                            {candidate.email}
                          </span>
                          {candidate.phone && (
                            <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#F8F9FD] dark:bg-[#18181B] rounded-lg text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A]">
                              <Phone className="h-3.5 w-3.5 text-[#A1A1AA]" />
                              {candidate.phone}
                            </span>
                          )}
                        </div>

                        {/* Skills */}
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.skills.slice(0, 6).map((skill, idx) => {
                            const isMatch = candidate.skillMatches?.includes(skill);
                            return (
                              <span
                                key={idx}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                                  isMatch 
                                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60'
                                    : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A]'
                                }`}
                              >
                                {isMatch && (
                                  <CheckCircle className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                )}
                                {skill}
                              </span>
                            );
                          })}
                          {candidate.skills.length > 6 && (
                            <span className="inline-flex items-center px-2 py-1 bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] rounded-lg text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A]">
                              +{candidate.skills.length - 6} more
                            </span>
                          )}
                        </div>

                        {/* Ranking Explanation */}
                        {selectedJobFilter !== 'all' && (
                          <div className="p-3 bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl border border-[#E5E7EB] dark:border-[#27272A]">
                            <div className="flex items-start gap-2.5">
                              <Sparkles className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA] mt-0.5 flex-shrink-0" />
                              <div className="text-xs text-[#71717A] dark:text-[#A1A1AA] space-y-1">
                                <p className="font-semibold text-[#18181B] dark:text-white">Match Rationale</p>
                                <ul className="space-y-0.5">
                                  {candidate.skillMatches && candidate.skillMatches.length > 0 ? (
                                    <li className="flex items-center gap-1.5">
                                      <CheckCircle className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                      <span><span className="font-semibold text-[#18181B] dark:text-white">{candidate.skillMatches.length}</span> of {jobs.find(j => j.id === selectedJobFilter)?.requiredSkills?.length || 'N/A'} required skills matched</span>
                                    </li>
                                  ) : (
                                    <li className="flex items-center gap-1.5">
                                      <AlertCircle className="h-3 w-3 text-amber-500" />
                                      <span>No exact skill matches found</span>
                                    </li>
                                  )}
                                  {candidate.score >= 75 && (
                                    <li className="flex items-center gap-1.5">
                                      <Crown className="h-3 w-3 text-amber-500" />
                                      <span>Strong alignment with job requirements</span>
                                    </li>
                                  )}
                                  {candidate.score >= 60 && candidate.score < 75 && (
                                    <li className="flex items-center gap-1.5">
                                      <TrendingUp className="h-3 w-3 text-[#3559E0] dark:text-[#93B4FF]" />
                                      <span>Good fit with minor skill gaps</span>
                                    </li>
                                  )}
                                  {candidate.score >= 45 && candidate.score < 60 && (
                                    <li className="flex items-center gap-1.5">
                                      <AlertCircle className="h-3 w-3 text-amber-500" />
                                      <span>Partial match with specific skill overlaps</span>
                                    </li>
                                  )}
                                  {candidate.score < 45 && (
                                    <li className="flex items-center gap-1.5">
                                      <AlertCircle className="h-3 w-3 text-rose-500" />
                                      <span>Limited alignment with requirements</span>
                                    </li>
                                  )}
                                  {candidate.experience && (
                                    <li className="flex items-center gap-1.5">
                                      <Briefcase className="h-3 w-3 text-[#71717A]" />
                                      <span>Experience: {candidate.experience.slice(0, 50)}{candidate.experience.length > 50 ? '...' : ''}</span>
                                    </li>
                                  )}
                                </ul>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2.5 w-full xl:w-auto xl:min-w-[200px]">
                        {/* Pipeline Status */}
                        {selectedJobFilter !== 'all' && (
                          <div className="relative">
                            <button
                              onClick={() => setShowStatusDropdown(showStatusDropdown === candidate.id ? null : candidate.id)}
                              className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-all border bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-white border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A]"
                            >
                              <span className="flex items-center gap-1.5">
                                {pipelineStatuses.find(s => s.value === (candidateJobAssignments.find(a => a.candidateId === candidate.id && a.jobId === selectedJobFilter)?.status || 'new'))?.icon}
                                {pipelineStatuses.find(s => s.value === (candidateJobAssignments.find(a => a.candidateId === candidate.id && a.jobId === selectedJobFilter)?.status || 'new'))?.label}
                              </span>
                              <ChevronDown className="h-3 w-3 text-[#71717A]" />
                            </button>
                            
                            <AnimatePresence>
                              {showStatusDropdown === candidate.id && (
                                <motion.div
                                  initial={{ opacity: 0, y: -4, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: -4, scale: 0.95 }}
                                  className="absolute top-full mt-1.5 right-0 z-50 w-44 bg-white dark:bg-[#12131A] rounded-xl shadow-xl border border-[#E5E7EB] dark:border-[#27272A] overflow-hidden"
                                >
                                  {pipelineStatuses.map((status) => (
                                    <button
                                      key={status.value}
                                      onClick={async () => {
                                        const prevAssignment = candidateJobAssignments.find(
                                          a => a.candidateId === candidate.id && a.jobId === selectedJobFilter
                                        );
                                        const previousStatus = prevAssignment?.status || 'new';
                                        
                                        updateCandidateJobStatus(candidate.id, selectedJobFilter, status.value);
                                        addActivity({
                                          type: 'status_changed',
                                          description: `${candidate.name} moved to ${status.label}`,
                                          candidateId: candidate.id,
                                          jobId: selectedJobFilter,
                                          metadata: { newStatus: status.value }
                                        });
                                        setShowStatusDropdown(null);
                                        if (candidate.applicationId) {
                                          try {
                                            await api.updateApplicationStatus(candidate.applicationId, status.value);
                                          } catch (err) {
                                            console.error('Failed to update application status:', err);
                                            updateCandidateJobStatus(candidate.id, selectedJobFilter, previousStatus);
                                            addActivity({
                                              type: 'status_changed',
                                              description: `Failed to move ${candidate.name} — reverted to ${previousStatus}`,
                                              candidateId: candidate.id,
                                              jobId: selectedJobFilter,
                                              metadata: { newStatus: previousStatus }
                                            });
                                          }
                                        }
                                      }}
                                      className="w-full px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors text-left"
                                    >
                                      <span className={`w-2 h-2 rounded-full ${status.color}`}></span>
                                      <span className="text-xs font-medium text-[#18181B] dark:text-[#E4E4E7]">{status.label}</span>
                                    </button>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                        
                        {/* Quick Actions Row */}
                        <div className="flex items-center gap-1 p-1 bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl">
                          {/* Shortlist */}
                          <button
                            onClick={() => toggleShortlist(candidate.id)}
                            className={`p-1.5 rounded-lg transition-all ${
                              shortlistedIds.has(candidate.id)
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                : 'hover:bg-white dark:hover:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA]'
                            }`}
                            title={shortlistedIds.has(candidate.id) ? 'Remove from shortlist' : 'Add to shortlist'}
                          >
                            <Heart className={`h-3.5 w-3.5 ${shortlistedIds.has(candidate.id) ? 'fill-current' : ''}`} />
                          </button>
                          
                          {/* Notes */}
                          <button
                            onClick={() => setShowNotesModal(candidate.id)}
                            className={`p-1.5 rounded-lg transition-all relative ${
                              (candidateNotes[candidate.id]?.length || 0) > 0
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                                : 'hover:bg-white dark:hover:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA]'
                            }`}
                            title="Notes"
                          >
                            <StickyNote className="h-3.5 w-3.5" />
                            {(candidateNotes[candidate.id]?.length || 0) > 0 && (
                              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                                {candidateNotes[candidate.id].length}
                              </span>
                            )}
                          </button>
                          
                          {/* Tags */}
                          <div className="relative">
                            <button
                              onClick={() => setShowTagsDropdown(showTagsDropdown === candidate.id ? null : candidate.id)}
                              className={`p-1.5 rounded-lg transition-all ${
                                (candidateTags[candidate.id]?.length || 0) > 0
                                  ? 'bg-[#EFF4FF] text-[#3559E0] dark:bg-[#1E2235] dark:text-[#93B4FF]'
                                  : 'hover:bg-white dark:hover:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA]'
                              }`}
                              title="Tags"
                            >
                              <Tag className="h-3.5 w-3.5" />
                            </button>
                            
                            <AnimatePresence>
                              {showTagsDropdown === candidate.id && (
                                <motion.div
                                  initial={{ opacity: 0, y: -4, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: -4, scale: 0.95 }}
                                  className="absolute top-full mt-1.5 right-0 z-50 w-52 bg-white dark:bg-[#12131A] rounded-xl shadow-xl border border-[#E5E7EB] dark:border-[#27272A] p-3"
                                >
                                  <p className="text-[11px] font-semibold text-[#71717A] dark:text-[#A1A1AA] mb-2 px-1">Candidate Tags</p>
                                  <div className="space-y-1 max-h-48 overflow-y-auto">
                                    {availableTags.map((tag) => {
                                      const isSelected = candidateTags[candidate.id]?.includes(tag.id);
                                      return (
                                        <button
                                          key={tag.id}
                                          onClick={() => {
                                            if (isSelected) {
                                              removeTagFromCandidate(candidate.id, tag.id);
                                            } else {
                                              addTagToCandidate(candidate.id, tag.id);
                                              addActivity({
                                                type: 'tag_added',
                                                description: `Tagged ${candidate.name} as "${tag.label}"`,
                                                candidateId: candidate.id,
                                                metadata: { tag: tag.label }
                                              });
                                            }
                                          }}
                                          className={`w-full px-2.5 py-1.5 flex items-center gap-2 rounded-lg text-xs transition-all ${
                                            isSelected
                                              ? 'bg-[#F4F4F5] dark:bg-[#18181B] font-medium'
                                              : 'hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
                                          }`}
                                        >
                                          <span className="w-2 h-2 rounded-full bg-[#18181B] dark:bg-white"></span>
                                          <span className="text-[#18181B] dark:text-[#E4E4E7] flex-1 text-left">{tag.label}</span>
                                          {isSelected && <CheckCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                          
                          {/* Assign to Job */}
                          {jobs.length > 0 && (
                            <button
                              onClick={() => setShowAssignModal(candidate.id)}
                              className={`p-1.5 rounded-lg transition-all ${
                                getJobsForCandidate(candidate.id).length > 0
                                  ? 'bg-[#EFF4FF] text-[#3559E0] dark:bg-[#1E2235] dark:text-[#93B4FF]'
                                  : 'hover:bg-white dark:hover:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA]'
                              }`}
                              title="Assign to Job"
                            >
                              <FolderPlus className="h-3.5 w-3.5" />
                            </button>
                          )}
                          
                          {/* Divider */}
                          <div className="w-px h-4 bg-[#E5E7EB] dark:border-[#27272A] mx-0.5"></div>
                          
                          {/* Reparse */}
                          {useRealApi && isAuthenticated && (
                            <button
                              onClick={() => handleReparseResume(candidate.id)}
                              disabled={reparsingId === candidate.id}
                              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA] transition-all disabled:opacity-50"
                              title="Reparse Resume"
                            >
                              {reparsingId === candidate.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                          
                          {/* Delete */}
                          <button
                            onClick={() => handleDeleteCandidate(candidate.id, candidate.name)}
                            disabled={deletingId === candidate.id}
                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[#71717A] hover:text-rose-600 dark:hover:text-rose-400 transition-all disabled:opacity-50"
                            title="Delete"
                          >
                            {deletingId === candidate.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        
                        {/* Primary Actions */}
                        <div className="flex gap-2">
                          <Link href={`/reports/${candidate.id}`} className="flex-1">
                            <button
                              className="w-full px-3 py-2 bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-white rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-all flex items-center justify-center gap-1.5"
                            >
                              <FileText className="h-3.5 w-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                              Report
                            </button>
                          </Link>
                          
                          {candidate.candidateUserId ? (
                            <Link href={`/messages?candidateId=${candidate.candidateUserId}&name=${encodeURIComponent(candidate.name)}`} className="flex-1">
                              <button
                                className="w-full px-3 py-2 bg-[#EFF4FF] dark:bg-[#1E2235] text-[#3559E0] dark:text-[#93B4FF] rounded-xl text-xs font-medium border border-[#D5E2FF]/70 dark:border-[#2D3748] hover:opacity-90 transition-all flex items-center justify-center gap-1.5"
                              >
                                <Send className="h-3.5 w-3.5" />
                                Message
                              </button>
                            </Link>
                          ) : (
                            <div className="flex-1">
                              <button
                                onClick={() => setShowEmailPopup({ name: candidate.name, email: candidate.email })}
                                className="w-full px-3 py-2 bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] rounded-xl text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-all flex items-center justify-center gap-1.5"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                Message
                              </button>
                            </div>
                          )}
                          
                          <Link href={`/interview-analyzer?candidateId=${candidate.id}`} className="flex-1">
                            <button
                              className="w-full px-3 py-2 bg-[#18181B] text-white hover:bg-black dark:bg-white dark:text-[#18181B] dark:hover:bg-[#F4F4F5] rounded-xl text-xs font-medium transition-all shadow-sm flex items-center justify-center gap-1.5"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              Interview
                            </button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Actions */}
      <div className="mt-12 flex flex-col sm:flex-row justify-center gap-3 pt-6 border-t border-[#E5E7EB] dark:border-[#27272A]">
        <Link href="/interview-analyzer">
          <button className="px-6 py-3 bg-[#18181B] text-white hover:bg-black dark:bg-white dark:text-[#18181B] dark:hover:bg-[#F4F4F5] rounded-xl text-sm font-medium transition-all shadow-sm flex items-center justify-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Interview Analyzer
            <ArrowRight className="h-4 w-4" />
          </button>
        </Link>
        <Link href="/dashboard">
          <button className="px-6 py-3 bg-white dark:bg-[#12131A] text-[#18181B] dark:text-white rounded-xl text-sm font-medium border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-all flex items-center justify-center gap-2 shadow-sm">
            <BarChart3 className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]" />
            View Dashboard
          </button>
        </Link>
      </div>
      </div>

      {/* Pipeline Board Modal */}
      <AnimatePresence>
        {showKanbanModal && selectedJobFilter !== 'all' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
            onClick={() => setShowKanbanModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-white dark:bg-[#0C0D12] rounded-2xl shadow-2xl w-full max-w-[95vw] h-[90vh] overflow-hidden border border-[#E5E7EB] dark:border-[#27272A]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-5 border-b border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between bg-white dark:bg-[#12131A]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                    <LayoutGrid className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#18181B] dark:text-white">Pipeline Board</h3>
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                      {jobs.find(j => j.id === selectedJobFilter)?.title || 'All Jobs'} • {displayedCandidates.length} candidates
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowKanbanModal(false)}
                  className="p-2 rounded-xl hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                >
                  <X className="h-5 w-5 text-[#71717A]" />
                </button>
              </div>
              
              {/* Kanban Board Content */}
              <div className="p-5 h-[calc(90vh-90px)] overflow-x-auto bg-[#F8F9FD] dark:bg-[#0C0D12]">
                <div className="flex gap-4 h-full min-w-max">
                  {pipelineStatuses.map((status) => {
                    const candidatesInColumn = displayedCandidates.filter(c => {
                      const assignment = candidateJobAssignments.find(
                        a => a.candidateId === c.id && a.jobId === selectedJobFilter
                      );
                      return (assignment?.status || 'new') === status.value;
                    });
                    
                    return (
                      <div
                        key={status.value}
                        className={`w-80 flex-shrink-0 flex flex-col rounded-2xl transition-all h-full bg-[#F4F4F5]/70 dark:bg-[#161720] border border-[#E5E7EB] dark:border-[#27272A] ${
                          dragOverColumn === status.value
                            ? 'ring-2 ring-[#18181B] dark:ring-white'
                            : ''
                        }`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverColumn(status.value);
                        }}
                        onDragLeave={() => setDragOverColumn(null)}
                        onDrop={async (e) => {
                          e.preventDefault();
                          if (draggedCandidate) {
                            const candidate = displayedCandidates.find(c => c.id === draggedCandidate);
                            const prevAssignment = candidateJobAssignments.find(
                              a => a.candidateId === draggedCandidate && a.jobId === selectedJobFilter
                            );
                            const previousStatus = prevAssignment?.status || 'new';
                            
                            updateCandidateJobStatus(draggedCandidate, selectedJobFilter, status.value);
                            if (candidate) {
                              addActivity({
                                type: 'status_changed',
                                description: `${candidate.name} moved to ${status.label}`,
                                candidateId: draggedCandidate,
                                jobId: selectedJobFilter,
                                metadata: { newStatus: status.value }
                              });
                              if (candidate.applicationId) {
                                try {
                                  await api.updateApplicationStatus(candidate.applicationId, status.value);
                                } catch (err) {
                                  console.error('Failed to update application status:', err);
                                  updateCandidateJobStatus(draggedCandidate, selectedJobFilter, previousStatus);
                                  addActivity({
                                    type: 'status_changed',
                                    description: `Failed to move ${candidate.name} — reverted to ${previousStatus}`,
                                    candidateId: draggedCandidate,
                                    jobId: selectedJobFilter,
                                    metadata: { newStatus: previousStatus }
                                  });
                                }
                              }
                            }
                          }
                          setDraggedCandidate(null);
                          setDragOverColumn(null);
                        }}
                      >
                        {/* Column Header */}
                        <div className="p-3 bg-white dark:bg-[#12131A] rounded-t-2xl border-b border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${status.color}`} />
                            <span className="font-semibold text-xs text-[#18181B] dark:text-white">{status.label}</span>
                          </div>
                          <span className="px-2 py-0.5 bg-[#F4F4F5] dark:bg-[#18181B] rounded-lg text-xs font-mono font-medium text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A]">
                            {candidatesInColumn.length}
                          </span>
                        </div>
                        
                        {/* Column Content - Scrollable */}
                        <div className="p-3 space-y-3 flex-1 overflow-y-auto">
                          {candidatesInColumn.length === 0 ? (
                            <div className="h-32 flex items-center justify-center text-[#A1A1AA] text-xs border border-dashed border-[#E5E7EB] dark:border-[#27272A] rounded-xl">
                              <div className="text-center">
                                <GripVertical className="h-6 w-6 mx-auto mb-1 opacity-40" />
                                <span>Drop candidates here</span>
                              </div>
                            </div>
                          ) : (
                            candidatesInColumn.map((candidate) => (
                              <div
                                key={candidate.id}
                                draggable
                                onDragStart={() => setDraggedCandidate(candidate.id)}
                                onDragEnd={() => {
                                  setDraggedCandidate(null);
                                  setDragOverColumn(null);
                                }}
                                className={`bg-white dark:bg-[#12131A] rounded-xl p-3.5 shadow-sm border border-[#E5E7EB] dark:border-[#27272A] cursor-grab active:cursor-grabbing transition-all hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] ${
                                  draggedCandidate === candidate.id ? 'opacity-50 ring-2 ring-[#18181B] dark:ring-white' : ''
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="flex-shrink-0 pt-0.5">
                                    <div className="p-1 bg-[#F4F4F5] dark:bg-[#18181B] rounded-md">
                                      <GripVertical className="h-3.5 w-3.5 text-[#A1A1AA]" />
                                    </div>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                      <h4 className="font-semibold text-xs text-[#18181B] dark:text-white truncate">
                                        {candidate.name}
                                      </h4>
                                      <div className={`px-2 py-0.5 rounded-lg text-xs font-mono font-bold ${
                                        candidate.score >= 75 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' :
                                        candidate.score >= 60 ? 'bg-[#EFF4FF] text-[#3559E0] dark:bg-[#1E2235] dark:text-[#93B4FF]' :
                                        candidate.score >= 45 ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' :
                                        'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                      }`}>
                                        {candidate.score}%
                                      </div>
                                    </div>
                                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] truncate mb-2">
                                      {candidate.email}
                                    </p>
                                    <div className="flex flex-wrap gap-1 mb-3">
                                      {candidate.skills.slice(0, 3).map((skill, idx) => (
                                        <span
                                          key={idx}
                                          className="px-2 py-0.5 bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] rounded-md text-[10px] font-medium border border-[#E5E7EB] dark:border-[#27272A]"
                                        >
                                          {skill}
                                        </span>
                                      ))}
                                    </div>
                                    
                                    {/* Quick Actions */}
                                    <div className="flex items-center gap-1 pt-2 border-t border-[#F4F4F5] dark:border-[#1E202B]">
                                      <button
                                        onClick={() => toggleShortlist(candidate.id)}
                                        className={`p-1 rounded-md transition-all ${
                                          shortlistedIds.has(candidate.id)
                                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                            : 'hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A]'
                                        }`}
                                        title="Shortlist"
                                      >
                                        <Heart className={`h-3 w-3 ${shortlistedIds.has(candidate.id) ? 'fill-current text-rose-600' : ''}`} />
                                      </button>
                                      <button
                                        onClick={() => setShowNotesModal(candidate.id)}
                                        className="p-1 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A]"
                                        title="Notes"
                                      >
                                        <StickyNote className="h-3 w-3" />
                                      </button>
                                      <div className="flex-1" />
                                      <Link href={`/reports/${candidate.id}`}>
                                        <button className="p-1 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A]" title="Evaluation Report">
                                          <FileText className="h-3 w-3" />
                                        </button>
                                      </Link>
                                      {candidate.candidateUserId ? (
                                        <Link href={`/messages?candidateId=${candidate.candidateUserId}&name=${encodeURIComponent(candidate.name)}`}>
                                          <button className="p-1 rounded-md hover:bg-[#EFF4FF] dark:hover:bg-[#1E2235] text-[#3559E0] dark:text-[#93B4FF]" title="Message">
                                            <Send className="h-3 w-3" />
                                          </button>
                                        </Link>
                                      ) : (
                                        <button
                                          onClick={() => setShowEmailPopup({ name: candidate.name, email: candidate.email })}
                                          className="p-1 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A]"
                                          title="Email"
                                        >
                                          <Mail className="h-3 w-3" />
                                        </button>
                                      )}
                                      <Link href={`/interview-analyzer?candidateId=${candidate.id}`}>
                                        <button className="p-1 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#18181B] dark:text-white" title="Interview">
                                          <MessageSquare className="h-3 w-3" />
                                        </button>
                                      </Link>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Email Popup for Non-Portal Candidates */}
      <AnimatePresence>
        {showEmailPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowEmailPopup(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="w-full max-w-md bg-white dark:bg-[#12131A] rounded-2xl shadow-2xl border border-[#E5E7EB] dark:border-[#27272A] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 py-4 bg-white dark:bg-[#12131A] border-b border-[#E5E7EB] dark:border-[#27272A]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40 flex items-center justify-center">
                    <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#18181B] dark:text-white">Direct Communication</h3>
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Candidate submitted via resume file</p>
                  </div>
                </div>
              </div>
              
              {/* Body */}
              <div className="px-5 py-4 space-y-3">
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">
                  <span className="font-semibold text-[#18181B] dark:text-white">{showEmailPopup.name}</span> was evaluated from an uploaded resume and hasn&apos;t joined the applicant portal. Connect directly via email:
                </p>
                
                <div className="flex items-center gap-2.5 p-2.5 bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl border border-[#E5E7EB] dark:border-[#27272A]">
                  <Mail className="h-4 w-4 text-[#71717A] flex-shrink-0" />
                  <span className="text-xs font-medium text-[#18181B] dark:text-white truncate">{showEmailPopup.email}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(showEmailPopup.email);
                    }}
                    className="ml-auto p-1.5 rounded-lg hover:bg-[#E5E7EB] dark:hover:bg-[#27272A] text-[#71717A] transition-colors flex-shrink-0"
                    title="Copy email"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              
              {/* Actions */}
              <div className="px-5 py-3.5 bg-[#F8F9FD] dark:bg-[#18181B] border-t border-[#E5E7EB] dark:border-[#27272A] flex gap-2.5">
                <button
                  onClick={() => setShowEmailPopup(null)}
                  className="flex-1 px-4 py-2 text-xs font-semibold text-[#71717A] dark:text-[#A1A1AA] bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl hover:bg-[#F4F4F5] dark:hover:bg-[#1C1D24] transition-colors"
                >
                  Close
                </button>
                <a
                  href={`mailto:${showEmailPopup.email}?subject=Regarding Your Application&body=Hi ${showEmailPopup.name},%0D%0A%0D%0A`}
                  className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-[#18181B] dark:bg-white dark:text-[#18181B] rounded-xl shadow-sm hover:opacity-90 transition-all text-center flex items-center justify-center gap-1.5"
                  onClick={() => setShowEmailPopup(null)}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Open Email Client
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notes Modal */}
      <AnimatePresence>
        {showNotesModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowNotesModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="bg-white dark:bg-[#12131A] rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-hidden border border-[#E5E7EB] dark:border-[#27272A]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-5 border-b border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between bg-white dark:bg-[#12131A]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                    <StickyNote className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#18181B] dark:text-white">Candidate Notes</h3>
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                      {filteredResumes.find(r => r.id === showNotesModal)?.name || 'Candidate'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowNotesModal(null)}
                  className="p-1.5 rounded-lg hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                >
                  <X className="h-4 w-4 text-[#71717A]" />
                </button>
              </div>
              
              {/* Add Note Input */}
              <div className="p-4 border-b border-[#E5E7EB] dark:border-[#27272A]">
                <div className="flex gap-2.5">
                  <textarea
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Add an evaluation note or feedback..."
                    className="flex-1 px-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-xs text-[#18181B] dark:text-white resize-none focus:outline-none focus:border-[#18181B] dark:focus:border-white"
                    rows={2}
                  />
                  <button
                    onClick={() => {
                      if (newNoteText.trim() && showNotesModal) {
                        addCandidateNote(showNotesModal, newNoteText.trim());
                        addActivity({
                          type: 'note_added',
                          description: `Added note to ${filteredResumes.find(r => r.id === showNotesModal)?.name || 'Candidate'}`,
                          candidateId: showNotesModal
                        });
                        setNewNoteText('');
                      }
                    }}
                    disabled={!newNoteText.trim()}
                    className="px-4 py-2 bg-[#18181B] text-white hover:bg-black dark:bg-white dark:text-[#18181B] rounded-xl text-xs font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              {/* Notes List */}
              <div className="p-4 max-h-[40vh] overflow-y-auto space-y-2.5">
                {(candidateNotes[showNotesModal || ''] || []).length === 0 ? (
                  <div className="text-center py-8 text-[#A1A1AA]">
                    <StickyNote className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    <p className="text-xs">No notes added yet.</p>
                  </div>
                ) : (
                  (candidateNotes[showNotesModal || ''] || []).slice().reverse().map((note) => (
                    <div
                      key={note.id}
                      className="p-3 bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl border border-[#E5E7EB] dark:border-[#27272A]"
                    >
                      <p className="text-[#18181B] dark:text-[#E4E4E7] text-xs whitespace-pre-wrap">{note.content}</p>
                      <p className="text-[10px] text-[#A1A1AA] mt-1.5 flex items-center gap-1 font-mono">
                        <Clock className="h-2.5 w-2.5" />
                        {new Date(note.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comparison Modal */}
      <AnimatePresence>
        {showComparison && comparisonCandidates.length >= 2 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowComparison(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="bg-white dark:bg-[#12131A] rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-auto border border-[#E5E7EB] dark:border-[#27272A]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="sticky top-0 bg-white dark:bg-[#12131A] border-b border-[#E5E7EB] dark:border-[#27272A] p-5 flex items-center justify-between z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                    <GitCompare className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#18181B] dark:text-white">Compare Candidates</h2>
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Side-by-side comparison of {comparisonCandidates.length} evaluated candidates</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowComparison(false)}
                  className="p-2 rounded-xl hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                >
                  <X className="h-5 w-5 text-[#71717A]" />
                </button>
              </div>

              {/* Comparison Content */}
              <div className="p-6">
                <div className={`grid gap-5 ${comparisonCandidates.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
                  {comparisonCandidates.map((candidate, idx) => (
                    <div key={candidate.id} className="space-y-4">
                      {/* Candidate Header */}
                      <div className="p-4 rounded-xl bg-[#F9FAFB] dark:bg-[#161720] border border-[#E5E7EB] dark:border-[#27272A]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-mono font-medium text-[#71717A] bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] px-2 py-0.5 rounded-md">#{idx + 1}</span>
                          <span className="text-2xl font-bold font-mono text-[#18181B] dark:text-white">{candidate.score}%</span>
                        </div>
                        <h3 className="text-base font-bold text-[#18181B] dark:text-white truncate">{candidate.name}</h3>
                        <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] truncate flex items-center gap-1.5 mt-1">
                          <Mail className="h-3.5 w-3.5" />
                          {candidate.email}
                        </p>
                      </div>

                      {/* Match Level */}
                      <div className="bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl p-3.5 border border-[#E5E7EB] dark:border-[#27272A]">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Award className="h-3.5 w-3.5 text-[#71717A]" />
                          <span className="text-xs font-semibold text-[#18181B] dark:text-[#E4E4E7]">Match Tier</span>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${getScoreBadge(candidate.score).color}`}>
                          {getScoreBadge(candidate.score).icon}
                          {getScoreBadge(candidate.score).label}
                        </span>
                      </div>

                      {/* Skills */}
                      <div className="bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl p-3.5 border border-[#E5E7EB] dark:border-[#27272A]">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Zap className="h-3.5 w-3.5 text-[#71717A]" />
                          <span className="text-xs font-semibold text-[#18181B] dark:text-[#E4E4E7]">
                            Identified Skills ({candidate.skills.length})
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {candidate.skills.slice(0, 8).map((skill, skillIdx) => {
                            const isMatch = candidate.skillMatches?.includes(skill);
                            return (
                              <span
                                key={skillIdx}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                                  isMatch
                                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60'
                                    : 'bg-white dark:bg-[#12131A] text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A]'
                                }`}
                              >
                                {skill}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Experience */}
                      <div className="bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl p-3.5 border border-[#E5E7EB] dark:border-[#27272A]">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Briefcase className="h-3.5 w-3.5 text-[#71717A]" />
                          <span className="text-xs font-semibold text-[#18181B] dark:text-[#E4E4E7]">Experience</span>
                        </div>
                        <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] line-clamp-3">
                          {candidate.experience || 'Not specified'}
                        </p>
                      </div>

                      {/* Education */}
                      <div className="bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl p-3.5 border border-[#E5E7EB] dark:border-[#27272A]">
                        <div className="flex items-center gap-1.5 mb-2">
                          <GraduationCap className="h-3.5 w-3.5 text-[#71717A]" />
                          <span className="text-xs font-semibold text-[#18181B] dark:text-[#E4E4E7]">Education</span>
                        </div>
                        <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] line-clamp-2">
                          {candidate.education || 'Not specified'}
                        </p>
                      </div>

                      {/* View Full Report Button */}
                      <Link href={`/reports/${candidate.id}`}>
                        <button
                          className="w-full py-2.5 bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white rounded-xl text-xs font-semibold border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-all flex items-center justify-center gap-1.5"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          View Evaluation Report
                        </button>
                      </Link>
                    </div>
                  ))}
                </div>

                {/* Quick Winner Summary */}
                <div className="mt-6 p-5 bg-[#F9FAFB] dark:bg-[#161720] rounded-xl border border-[#E5E7EB] dark:border-[#27272A]">
                  <div className="flex items-center gap-2.5 mb-4">
                    <Crown className="h-4 w-4 text-amber-500" />
                    <h3 className="text-sm font-bold text-[#18181B] dark:text-white">Comparison Takeaways</h3>
                  </div>
                  <div className="grid md:grid-cols-3 gap-3">
                    <div className="bg-white dark:bg-[#12131A] rounded-xl p-3 border border-[#E5E7EB] dark:border-[#27272A]">
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] font-medium mb-1">Highest Match Score</p>
                      <p className="font-semibold text-xs text-[#18181B] dark:text-white">
                        {comparisonCandidates.reduce((a, b) => a.score > b.score ? a : b).name}
                        <span className="ml-1.5 text-emerald-600 dark:text-emerald-400 font-mono">({Math.max(...comparisonCandidates.map(c => c.score))}%)</span>
                      </p>
                    </div>
                    <div className="bg-white dark:bg-[#12131A] rounded-xl p-3 border border-[#E5E7EB] dark:border-[#27272A]">
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] font-medium mb-1">Most Verified Skills</p>
                      <p className="font-semibold text-xs text-[#18181B] dark:text-white">
                        {comparisonCandidates.reduce((a, b) => a.skills.length > b.skills.length ? a : b).name}
                        <span className="ml-1.5 text-[#3559E0] dark:text-[#93B4FF] font-mono">({Math.max(...comparisonCandidates.map(c => c.skills.length))} skills)</span>
                      </p>
                    </div>
                    <div className="bg-white dark:bg-[#12131A] rounded-xl p-3 border border-[#E5E7EB] dark:border-[#27272A]">
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] font-medium mb-1">Highest Skill Match</p>
                      <p className="font-semibold text-xs text-[#18181B] dark:text-white">
                        {comparisonCandidates.reduce((a, b) => (a.skillMatches?.length || 0) > (b.skillMatches?.length || 0) ? a : b).name}
                        <span className="ml-1.5 text-[#3559E0] dark:text-[#93B4FF] font-mono">({Math.max(...comparisonCandidates.map(c => c.skillMatches?.length || 0))} matches)</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interview Questions Generator Modal */}
      <AnimatePresence>
        {showQuestionsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowQuestionsModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="bg-white dark:bg-[#12131A] rounded-2xl shadow-2xl max-w-4xl w-full max-h-[85vh] overflow-hidden border border-[#E5E7EB] dark:border-[#27272A]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-white dark:bg-[#12131A] border-b border-[#E5E7EB] dark:border-[#27272A] px-6 py-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40 flex items-center justify-center text-amber-600 dark:text-amber-400">
                      <Lightbulb className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#18181B] dark:text-white">Role-Based Interview Guide</h2>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        Tailored for: {jobs.find(j => j.id === selectedJobFilter)?.title}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowQuestionsModal(false)}
                    className="p-2 rounded-xl hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A] transition-all"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Questions Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(85vh-120px)] space-y-5">
                {generatedQuestions.map((category, idx) => (
                  <div
                    key={category.category}
                    className="bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl p-4 border border-[#E5E7EB] dark:border-[#27272A]"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className="w-2 h-2 rounded-full bg-[#18181B] dark:bg-white" />
                      <h3 className="text-xs font-bold text-[#18181B] dark:text-white uppercase tracking-wider">
                        {category.category}
                      </h3>
                      <span className="ml-auto px-2 py-0.5 bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] rounded-md text-[10px] font-mono font-medium text-[#71717A] dark:text-[#A1A1AA]">
                        {category.questions.length} questions
                      </span>
                    </div>
                    <div className="space-y-2">
                      {category.questions.map((question, qIdx) => (
                        <div
                          key={qIdx}
                          className="flex items-start gap-2.5 p-2.5 bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] rounded-lg group hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-all"
                        >
                          <span className="flex-shrink-0 w-5 h-5 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] flex items-center justify-center text-[10px] font-mono font-bold text-[#71717A] dark:text-[#A1A1AA]">
                            {qIdx + 1}
                          </span>
                          <p className="flex-1 text-xs text-[#18181B] dark:text-[#E4E4E7] leading-relaxed">
                            {question}
                          </p>
                          <button
                            onClick={() => handleCopyQuestion(question)}
                            className={`flex-shrink-0 p-1 rounded-md transition-all ${
                              copiedQuestion === question
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600'
                                : 'text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                            }`}
                            title="Copy question"
                          >
                            {copiedQuestion === question ? (
                              <CheckCircle className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assign to Job Modal */}
      <AnimatePresence>
        {showAssignModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowAssignModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="bg-white dark:bg-[#12131A] rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-[#E5E7EB] dark:border-[#27272A]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-white dark:bg-[#12131A] border-b border-[#E5E7EB] dark:border-[#27272A] px-5 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                      <FolderPlus className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#18181B] dark:text-white">Assign to Position</h2>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        {filteredResumes.find(r => r.id === showAssignModal)?.name}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowAssignModal(null)}
                    className="p-1.5 rounded-lg hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A] transition-all"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Jobs List */}
              <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2">
                {jobs.filter(j => j.status === 'open').length > 0 ? (
                  jobs.filter(j => j.status === 'open').map((job) => {
                    const isAssigned = candidateJobAssignments.some(
                      a => a.candidateId === showAssignModal && a.jobId === job.id
                    );
                    return (
                      <button
                        key={job.id}
                        onClick={() => {
                          if (isAssigned) {
                            unassignCandidateFromJob(showAssignModal!, job.id);
                          } else {
                            assignCandidateToJob(showAssignModal!, job.id, 0);
                          }
                        }}
                        className={`w-full p-3 rounded-xl text-left transition-all border ${
                          isAssigned
                            ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] border-[#18181B] dark:border-white shadow-sm'
                            : 'bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1D24]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <Briefcase className={`h-4 w-4 ${isAssigned ? 'text-white dark:text-[#18181B]' : 'text-[#71717A]'}`} />
                            <div>
                              <p className="font-semibold text-xs">{job.title}</p>
                              <p className={`text-[10px] ${isAssigned ? 'opacity-80' : 'text-[#71717A]'}`}>
                                {candidateJobAssignments.filter(a => a.jobId === job.id).length} candidates assigned
                              </p>
                            </div>
                          </div>
                          {isAssigned && (
                            <CheckCircle className="h-4 w-4" />
                          )}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-[#A1A1AA]">
                    <p className="text-xs">No active open positions</p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-3.5 bg-[#F8F9FD] dark:bg-[#18181B] border-t border-[#E5E7EB] dark:border-[#27272A]">
                <button
                  onClick={() => setShowAssignModal(null)}
                  className="w-full py-2 bg-white dark:bg-[#12131A] text-[#18181B] dark:text-white border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-xs font-semibold hover:bg-[#F4F4F5] dark:hover:bg-[#1C1D24] transition-all"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Real-time Updates Indicator */}
      <RealtimeIndicator 
        showNotifications={true}
        onEvent={(event) => {
          // Refresh data when relevant events occur
          if (['resume_uploaded', 'candidate_scored', 'pipeline_status_changed'].includes(event.type)) {
            // Trigger refresh of screening results
            window.location.reload();
          }
        }}
      />
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      <ResultsContent />
    </Suspense>
  );
}
