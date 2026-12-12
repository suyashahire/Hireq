'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileText, CheckCircle, AlertCircle, Cloud, HardDrive, Upload, Sparkles, ArrowRight, Zap, Brain, Target, Briefcase, Plus, X, FolderPlus, Users, Play, Edit3 } from 'lucide-react';
import FileUpload from '@/components/ui/FileUpload';
import { useStore, Job, Resume } from '@/store/useStore';
import { parseResume } from '@/lib/mockApi'; // offline-mode fallback
import * as api from '@/lib/api';

export default function UploadResumePage() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  
  // Post-processing modal state
  const [showJobAssignmentModal, setShowJobAssignmentModal] = useState(false);
  const [processedResumeIds, setProcessedResumeIds] = useState<string[]>([]);
  const [selectedJobIds, setSelectedJobIds] = useState<Set<string>>(new Set());
  
  const { 
    addResume, 
    setIsLoading, 
    useRealApi, 
    isAuthenticated,
    jobs,
    assignCandidateToJob,
    resumes,
    filteredResumes,
    setFilteredResumes,
    setResumes
  } = useStore();
  
  // Get open/draft jobs
  const openJobs = useMemo(() => jobs.filter(j => j.status === 'open' || j.status === 'draft'), [jobs]);
  
  const toggleJobSelection = (jobId: string) => {
    setSelectedJobIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(jobId)) {
        newSet.delete(jobId);
      } else {
        newSet.add(jobId);
      }
      return newSet;
    });
  };

  const handleFilesSelected = (selectedFiles: File[]) => {
    setFiles(selectedFiles);
    setError(null);
  };

  const handleProcess = async () => {
    if (files.length === 0) return;

    // Don't clear existing data - allow adding more resumes to existing screened results
    // clearAllData();
    setIsProcessing(true);
    setIsLoading(true);
    setProcessedCount(0);
    setError(null);
    const newResumeIds: string[] = [];

    try {
      if (useRealApi && isAuthenticated) {
        setProcessingStatus('Uploading to server...');
        
        // Use batch upload when multiple files (max 20 per backend limit)
        if (files.length > 1 && files.length <= 20) {
          setProcessingStatus(`Batch uploading ${files.length} files...`);
          try {
            const responses = await api.uploadMultipleResumes(files);
            
            for (let i = 0; i < responses.length; i++) {
              const response = responses[i];
              const resume = {
                id: response.id,
                name: response.parsed_data.name || 'Unknown',
                email: response.parsed_data.email || '',
                phone: response.parsed_data.phone || '',
                skills: response.parsed_data.skills || [],
                education: response.parsed_data.education || '',
                experience: response.parsed_data.experience || '',
                score: 0,
                file: files[i]
              };
              addResume(resume);
              newResumeIds.push(resume.id);
              setProcessedCount(i + 1);
            }
          } catch (batchErr) {
            console.warn('Batch upload failed, falling back to serial:', batchErr);
            // Fallback to serial upload
            for (let i = 0; i < files.length; i++) {
              const file = files[i];
              setProcessingStatus(`Processing ${file.name}...`);
              try {
                const response = await api.uploadResume(file);
                const resume = {
                  id: response.id,
                  name: response.parsed_data.name || 'Unknown',
                  email: response.parsed_data.email || '',
                  phone: response.parsed_data.phone || '',
                  skills: response.parsed_data.skills || [],
                  education: response.parsed_data.education || '',
                  experience: response.parsed_data.experience || '',
                  score: 0,
                  file
                };
                addResume(resume);
                newResumeIds.push(resume.id);
                setProcessedCount(i + 1);
              } catch (err) {
                console.error(`Error processing ${file.name}:`, err);
              }
            }
          }
        } else {
          // Single file or >20 — use serial upload
          for (let i = 0; i < files.length; i++) {
            const file = files[i];
            setProcessingStatus(`Processing ${file.name}...`);
            try {
              const response = await api.uploadResume(file);
              const resume = {
                id: response.id,
                name: response.parsed_data.name || 'Unknown',
                email: response.parsed_data.email || '',
                phone: response.parsed_data.phone || '',
                skills: response.parsed_data.skills || [],
                education: response.parsed_data.education || '',
                experience: response.parsed_data.experience || '',
                score: 0,
                file
              };
              addResume(resume);
              newResumeIds.push(resume.id);
              setProcessedCount(i + 1);
            } catch (err) {
              console.error(`Error processing ${file.name}:`, err);
            }
          }
        }
        
        setProcessingStatus('Processing complete!');
      } else {
        setProcessingStatus('Processing locally...');
        
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          setProcessingStatus(`Parsing ${file.name}...`);
          
          const parsedData = await parseResume(file);
          
          const resume = {
            id: `resume-${Date.now()}-${i}`,
            ...parsedData,
            name: parsedData.name || 'Unknown',
            email: parsedData.email || '',
            phone: parsedData.phone || '',
            skills: parsedData.skills || [],
            education: parsedData.education || '',
            experience: parsedData.experience || '',
            score: 0,
            file
          };

          addResume(resume);
          newResumeIds.push(resume.id);
          setProcessedCount(i + 1);
        }
        
        setProcessingStatus('Processing complete!');
      }

      // Store processed resume IDs and show the job assignment modal immediately
      setProcessedResumeIds(newResumeIds);
      setIsProcessing(false);
      setIsLoading(false);
      setShowJobAssignmentModal(true);
      
    } catch (err) {
      console.error('Error processing resumes:', err);
      setError(err instanceof Error ? err.message : 'Failed to process resumes');
      setIsProcessing(false);
      setIsLoading(false);
    }
  };

  // Handle assigning to existing jobs
  const handleAssignToExistingJobs = async () => {
    if (selectedJobIds.size === 0) {
      setShowJobAssignmentModal(false);
      router.push(`/results?t=${Date.now()}`);
      return;
    }

    // When using real API, call the backend screening endpoint
    if (useRealApi && isAuthenticated) {
      setIsProcessing(true);
      setProcessingStatus('Screening candidates against selected jobs...');
      
      try {
        const jobIdArray = Array.from(selectedJobIds);
        
        for (const jobId of jobIdArray) {
          setProcessingStatus(`Screening against ${jobs.find(j => j.id === jobId)?.title || 'job'}...`);
          
          // Call the backend screening API
          const screeningResults = await api.screenCandidates(jobId, processedResumeIds);
          
          // Update local store with screening results
          const job = jobs.find(j => j.id === jobId);
          const newCandidates = screeningResults.map((result: api.ResumeWithScore) => ({
            id: result.id,
            name: result.name || 'Unknown',
            email: result.email || '',
            phone: result.phone || '',
            skills: result.skills || [],
            education: result.education || '',
            experience: result.experience || '',
            score: result.score || 0,
            skillMatches: result.skill_matches || [],
            jobId: jobId,
            jobTitle: job?.title || ''
          }));
          
          // Add new candidates to the store (deduplicate by ID)
          const existingIds = new Set(filteredResumes.map((r: Resume) => r.id));
          const uniqueNewCandidates = newCandidates.filter((c: Resume) => !existingIds.has(c.id));
          if (uniqueNewCandidates.length > 0) {
            const updatedResumes = [...filteredResumes, ...uniqueNewCandidates];
            setFilteredResumes(updatedResumes);
            setResumes(updatedResumes);
          }
          
          // Also update job assignments
          screeningResults.forEach((result: api.ResumeWithScore) => {
            assignCandidateToJob(result.id, jobId, result.score || 0);
          });
        }
        
        setProcessingStatus('Screening complete!');
        
        // Small delay before navigating
        setTimeout(() => {
          setIsProcessing(false);
          setShowJobAssignmentModal(false);
          const firstJobId = jobIdArray[0];
          router.push(`/results?jobId=${firstJobId}&t=${Date.now()}`);
        }, 500);
        
      } catch (error) {
        console.error('Error screening candidates:', error);
        setError(error instanceof Error ? error.message : 'Failed to screen candidates');
        setIsProcessing(false);
        setProcessingStatus('');
      }
    } else {
      // Local mode - just update the store
      processedResumeIds.forEach(resumeId => {
        selectedJobIds.forEach(jobId => {
          assignCandidateToJob(resumeId, jobId);
        });
      });
      
      setShowJobAssignmentModal(false);
      const firstJobId = Array.from(selectedJobIds)[0];
      if (firstJobId) {
        router.push(`/results?jobId=${firstJobId}&t=${Date.now()}`);
      } else {
        router.push(`/results?t=${Date.now()}`);
      }
    }
  };

  // Handle creating a new job
  const handleCreateNewJob = () => {
    setShowJobAssignmentModal(false);
    router.push('/job-description');
  };

  const steps = [
    { num: '01', icon: <Brain className="h-4 w-4" />, title: 'Document Parsing', desc: 'Structured extraction of candidate skills, experience, and educational background.' },
    { num: '02', icon: <Target className="h-4 w-4" />, title: 'Semantic Alignment', desc: 'Cosine similarity evaluation across target job competencies and requirements.' },
    { num: '03', icon: <Zap className="h-4 w-4" />, title: 'Pipeline Scoring', desc: 'Unified candidate scoring and weighted requisition ranking.' },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] text-[#18181B] dark:text-white transition-colors">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB] dark:border-[#27272A]">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-white">
                Resume Ingestion
              </h1>
              <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#A1A1AA] mt-1">
                Ingest candidate resumes to parse structured profiles and match against open requisitions.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {useRealApi && isAuthenticated ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border border-emerald-200/60 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Backend Connected</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA]">
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>Local Sandbox Mode</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <div className="bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/40 rounded-xl p-4 flex items-start">
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 mr-3 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-rose-900 dark:text-rose-300">Processing Exception</p>
                <p className="text-xs text-rose-700 dark:text-rose-400 mt-0.5">{error}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Main Upload Card */}
        <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs overflow-hidden p-6 sm:p-8 mb-6">
          <FileUpload
            onFilesSelected={handleFilesSelected}
            accept=".pdf,.docx"
            multiple={true}
            maxSize={10}
          />

          {files.length > 0 && !isProcessing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-6"
            >
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 p-4 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#18181B] dark:text-white">
                      {files.length} document{files.length > 1 ? 's' : ''} staged for parsing
                    </p>
                    <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                      Ready to execute extraction and profile generation
                    </p>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.005 }}
                  whileTap={{ scale: 0.995 }}
                  onClick={handleProcess}
                  className="w-full sm:w-auto px-5 py-2.5 bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center justify-center gap-2"
                >
                  <span>Process Documents</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </div>
            </motion.div>
          )}

          {isProcessing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-6"
            >
              <div className="bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-semibold text-[#18181B] dark:text-white">Processing Documents...</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#18181B] dark:text-white">
                    {processedCount} / {files.length}
                  </span>
                </div>
                <div className="w-full bg-[#E5E7EB] dark:bg-[#27272A] rounded-full h-1.5 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(processedCount / files.length) * 100}%` }}
                    transition={{ duration: 0.4 }}
                    className="h-full bg-[#18181B] dark:bg-white rounded-full"
                  />
                </div>
                <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA] mt-2.5">
                  {processingStatus}
                </p>
              </div>
            </motion.div>
          )}
        </div>

        {/* Process Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {steps.map((step, index) => (
            <div
              key={index}
              className="bg-white dark:bg-[#12131A] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#27272A]"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                  {step.icon}
                </div>
                <span className="text-[11px] font-mono font-semibold text-[#A1A1AA] dark:text-[#71717A]">
                  {step.num}
                </span>
              </div>
              <h3 className="text-xs font-semibold text-[#18181B] dark:text-white mb-1">
                {step.title}
              </h3>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Job Assignment Modal - Shows AFTER processing completes */}
      <AnimatePresence>
        {showJobAssignmentModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
            onClick={() => {}}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              transition={{ type: "spring", damping: 30, stiffness: 400 }}
              className="w-full max-h-[90vh] overflow-auto bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] rounded-2xl shadow-2xl max-w-xl"
            >
              {/* Header */}
              <div className="p-6 border-b border-[#E5E7EB] dark:border-[#27272A]">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-bold text-[#18181B] dark:text-white tracking-tight">
                      {isProcessing ? 'Screening Candidates...' : 'Ingestion Completed'}
                    </h2>
                    <div className="flex items-center gap-2.5 mt-1.5">
                      {!isProcessing && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/40">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {processedResumeIds.length} candidate{processedResumeIds.length > 1 ? 's' : ''} ready
                        </span>
                      )}
                      {isProcessing && (
                        <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">{processingStatus}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Screening Loading Overlay */}
              {isProcessing && (
                <div className="p-8 flex flex-col items-center justify-center">
                  <div className="w-8 h-8 rounded-full border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white animate-spin mb-4" />
                  <p className="text-xs font-semibold text-[#18181B] dark:text-white text-center">
                    {processingStatus}
                  </p>
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] text-center mt-1">
                    Calculating similarity matrices against target requisition criteria...
                  </p>
                </div>
              )}

              {/* Options */}
              {!isProcessing && (
                <div className="p-6 space-y-4">
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    Choose an action to proceed with the newly ingested candidates:
                  </p>

                  {/* Option 1: Assign to Existing Job */}
                  {openJobs.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-2.5">
                        <Briefcase className="h-3.5 w-3.5" />
                        Assign to Open Requisition
                      </h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                        {openJobs.map((job) => (
                          <button
                            key={job.id}
                            type="button"
                            onClick={() => toggleJobSelection(job.id)}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                              selectedJobIds.has(job.id)
                                ? 'border-[#18181B] dark:border-white bg-[#F4F4F5]/70 dark:bg-[#1F202B]'
                                : 'border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-[#D1D5DB] dark:hover:border-[#3F3F46]'
                            }`}
                          >
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                              selectedJobIds.has(job.id)
                                ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                                : 'bg-white dark:bg-[#27272A] text-[#71717A] border border-[#E5E7EB] dark:border-[#27272A]'
                            }`}>
                              {selectedJobIds.has(job.id) ? (
                                <CheckCircle className="h-3.5 w-3.5" />
                              ) : (
                                <Plus className="h-3.5 w-3.5" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate">{job.title}</p>
                              <p className="flex items-center gap-2 text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                                <span className="capitalize">{job.status}</span>
                                <span>&middot;</span>
                                <span>{job.candidateCount} candidates</span>
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                      
                      {selectedJobIds.size > 0 && (
                        <motion.button
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          whileHover={{ scale: 1.005 }}
                          whileTap={{ scale: 0.995 }}
                          onClick={handleAssignToExistingJobs}
                          className="w-full flex items-center justify-center gap-2 mt-3 py-2.5 px-4 rounded-xl bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] text-xs font-semibold shadow-xs transition-all"
                        >
                          <Briefcase className="h-3.5 w-3.5" />
                          <span>Assign to {selectedJobIds.size} Job{selectedJobIds.size > 1 ? 's' : ''} & View Results</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </motion.button>
                      )}
                    </div>
                  )}

                  {/* Divider */}
                  {openJobs.length > 0 && (
                    <div className="relative py-2">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-[#E5E7EB] dark:border-[#27272A]" />
                      </div>
                      <div className="relative flex justify-center">
                        <span className="px-3 bg-white dark:bg-[#12131A] text-[11px] font-mono text-[#A1A1AA] uppercase">or</span>
                      </div>
                    </div>
                  )}

                  {/* Action 2: Create Job & Match Candidates */}
                  <button
                    type="button"
                    onClick={handleCreateNewJob}
                    className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-[#18181B] dark:hover:border-white transition-all text-left group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white">
                      <FolderPlus className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                        Create Requisition & Match
                      </p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                        Define a new role and evaluate staged candidates
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#A1A1AA] group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  {/* Action 3: View Candidates */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowJobAssignmentModal(false);
                      router.push(`/results?t=${Date.now()}`);
                    }}
                    className="w-full flex items-center gap-3.5 p-3 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-transparent hover:bg-[#F4F4F5] dark:hover:bg-[#1C1D26] transition-all text-left group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] flex items-center justify-center flex-shrink-0 text-[#71717A] dark:text-[#A1A1AA]">
                      <Users className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                        View Unassigned Candidates
                      </p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                        Browse all candidates directly in the pipeline
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#A1A1AA] group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              )}

              {/* Footer */}
              <div className="p-4 border-t border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#14151E]">
                <p className="text-center text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                  Candidates can be reassigned to requisitions at any time from the Results page.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
