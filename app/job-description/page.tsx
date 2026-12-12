'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { Briefcase, Sparkles, Cloud, HardDrive, ArrowRight, ArrowLeft, FileText, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import { useStore, Job } from '@/store/useStore';
import { parseJobDescription, screenCandidates } from '@/lib/mockApi';
import * as api from '@/lib/api';

export default function JobDescriptionPage() {
  const router = useRouter();
  const { 
    resumes, 
    setJobDescription, 
    setFilteredResumes, 
    setIsLoading, 
    useRealApi, 
    isAuthenticated,
    addJob,
    setCurrentJobId,
    assignCandidateToJob
  } = useStore();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [experience, setExperience] = useState('');
  const [applicationMode, setApplicationMode] = useState<'auto_include' | 'require_approval'>('require_approval');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState<string>('');
  const [extractedSkills, setExtractedSkills] = useState<string[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title || !description) return;

    if (resumes.length === 0) {
      alert('Please upload resumes first!');
      router.push('/upload-resume');
      return;
    }

    setIsProcessing(true);
    setIsLoading(true);

    try {
      let requiredSkills: string[] = [];
      let rankedCandidates: typeof resumes = [];

      if (useRealApi && isAuthenticated) {
        setProcessingStep('Creating position requisition...');
        
        const jobResponse = await api.createJobDescription({
          title,
          description,
          experience_required: experience,
          application_mode: applicationMode,
        });

        requiredSkills = jobResponse.required_skills;
        setExtractedSkills(requiredSkills);
        
        setProcessingStep('Evaluating candidates via neural vector screening...');
        
        const resumeIds = resumes.map(r => r.id);
        const results = await api.screenCandidates(jobResponse.id, resumeIds);
        
        rankedCandidates = results.map(r => ({
          id: r.id,
          name: r.name,
          email: r.email,
          phone: r.phone,
          skills: r.skills,
          education: r.education,
          experience: r.experience,
          score: r.score,
          skillMatches: r.skill_matches
        }));

        const jobDesc = {
          id: jobResponse.id,
          title,
          description,
          requiredSkills,
          experience
        };
        setJobDescription(jobDesc);
        
        const newJob: Job = {
          id: jobResponse.id,
          title,
          description,
          requiredSkills,
          experience,
          status: 'open',
          createdAt: new Date().toISOString(),
          candidateCount: 0
        };
        addJob(newJob);
        setCurrentJobId(newJob.id);
        
        rankedCandidates.forEach(candidate => {
          assignCandidateToJob(candidate.id, newJob.id);
        });
        
      } else {
        setProcessingStep('Extracting required skill taxonomies...');
        requiredSkills = await parseJobDescription(description);
        setExtractedSkills(requiredSkills);
        
        const jobId = `job_${Date.now()}`;
        const jobDesc = {
          id: jobId,
          title,
          description,
          requiredSkills,
          experience
        };
        setJobDescription(jobDesc);

        setProcessingStep('Ranking candidates against criteria...');
        rankedCandidates = await screenCandidates(resumes, jobDesc);
        
        const newJob: Job = {
          id: jobId,
          title,
          description,
          requiredSkills,
          experience,
          status: 'open',
          createdAt: new Date().toISOString(),
          candidateCount: 0
        };
        addJob(newJob);
        setCurrentJobId(newJob.id);
        
        rankedCandidates.forEach(candidate => {
          assignCandidateToJob(candidate.id, newJob.id);
        });
      }

      setFilteredResumes(rankedCandidates);
      setProcessingStep('Screening complete. Redirecting...');

      setTimeout(() => {
        router.push('/results');
      }, 500);
    } catch (error) {
      console.error('Error processing job description:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to process job description';
      alert(errorMessage);
    } finally {
      setIsProcessing(false);
      setIsLoading(false);
    }
  };

  const sampleJD = () => {
    setTitle('Full Stack Developer');
    setDescription(`We are looking for a talented Full Stack Developer to join our team.

Responsibilities:
- Develop and maintain web applications using React and Node.js
- Design and implement RESTful APIs
- Work with databases (MongoDB, PostgreSQL)
- Collaborate with cross-functional teams
- Write clean, maintainable code

Requirements:
- 2+ years of experience in web development
- Strong proficiency in JavaScript, TypeScript
- Experience with React, Node.js, and modern web frameworks
- Knowledge of database design and optimization
- Excellent problem-solving and communication skills
- Bachelor's degree in Computer Science or related field`);
    setExperience('2+ years');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] transition-colors py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#18181B] dark:bg-white inline-block" />
              02 / 03 Requisition Definition
            </span>
          </div>
          
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B] dark:text-white mb-1.5">
            Define Position Criteria
          </h1>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Enter job specifications to configure candidate matching and semantic vector scoring
          </p>
        </motion.div>

        {/* Status Indicators Row */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6"
        >
          {/* Resumes Status */}
          <div className="rounded-2xl p-4 border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] shadow-xs flex items-center gap-3.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              resumes.length > 0 
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-50 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-800/30 text-amber-600 dark:text-amber-400'
            }`}>
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                {resumes.length > 0 ? `${resumes.length} Candidate Resume${resumes.length > 1 ? 's' : ''} Staged` : 'No Resumes Staged'}
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                {resumes.length > 0 ? 'Ready for vector ranking' : 'Ingest candidates prior to screening'}
              </p>
            </div>
          </div>

          {/* Engine Status */}
          <div className="rounded-2xl p-4 border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] shadow-xs flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white">
              {useRealApi && isAuthenticated ? (
                <Cloud className="h-4 w-4" />
              ) : (
                <HardDrive className="h-4 w-4" />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                {useRealApi && isAuthenticated ? 'Live Neural Pipeline' : 'Local Deterministic Matcher'}
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                {useRealApi && isAuthenticated ? 'Sentence-BERT embeddings' : 'Heuristic skill taxonomies'}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Main Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-[#12131A] rounded-2xl shadow-xs border border-[#E5E7EB] dark:border-[#27272A] overflow-hidden mb-6"
        >
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Job Title & Experience Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="title" className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                  Job Position Title *
                </label>
                <input
                  type="text"
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Senior Full Stack Engineer"
                  className="w-full px-3.5 py-2.5 border border-[#E5E7EB] dark:border-[#27272A] rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] text-xs text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                  required
                />
              </div>

              <div>
                <label htmlFor="experience" className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                  Required Experience
                </label>
                <input
                  type="text"
                  id="experience"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="e.g., 3+ years"
                  className="w-full px-3.5 py-2.5 border border-[#E5E7EB] dark:border-[#27272A] rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] text-xs text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                />
              </div>
            </div>

            {/* Job Description Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="description" className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                  Job Description & Qualifications *
                </label>
                <button
                  type="button"
                  onClick={sampleJD}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#18181B] dark:text-white bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-lg hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Insert Template</span>
                </button>
              </div>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Paste or draft the complete requisition requirements, responsibilities, technical stacks, and qualifications..."
                rows={9}
                className="w-full px-3.5 py-2.5 border border-[#E5E7EB] dark:border-[#27272A] rounded-xl resize-none bg-[#F8F9FD] dark:bg-[#18181B] text-xs text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all font-mono leading-relaxed"
                required
              />
            </div>

            {/* Application Ingestion Mode */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1">
                Candidate Ingestion Mode
              </label>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-3">
                Configure how applications submitted via the candidate portal are admitted into this requisition pipeline.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Auto-include Option */}
                <button
                  type="button"
                  onClick={() => setApplicationMode('auto_include')}
                  className={`p-3.5 rounded-xl border transition-all text-left relative ${
                    applicationMode === 'auto_include'
                      ? 'border-[#18181B] dark:border-white bg-[#F8F9FD] dark:bg-[#18181B] shadow-xs'
                      : 'border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] hover:border-[#A1A1AA]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] dark:bg-[#27272A] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white">
                      <Zap className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 pr-6">
                      <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                        Direct Ingestion
                      </p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5 leading-snug">
                        Automatically evaluate candidates upon portal submission and incorporate directly into ranked results.
                      </p>
                    </div>
                  </div>
                  {applicationMode === 'auto_include' && (
                    <div className="absolute top-3.5 right-3.5">
                      <CheckCircle2 className="h-4 w-4 text-[#18181B] dark:text-white" />
                    </div>
                  )}
                </button>

                {/* Require Approval Option */}
                <button
                  type="button"
                  onClick={() => setApplicationMode('require_approval')}
                  className={`p-3.5 rounded-xl border transition-all text-left relative ${
                    applicationMode === 'require_approval'
                      ? 'border-[#18181B] dark:border-white bg-[#F8F9FD] dark:bg-[#18181B] shadow-xs'
                      : 'border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] hover:border-[#A1A1AA]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] dark:bg-[#27272A] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 pr-6">
                      <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                        Review Gate
                      </p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5 leading-snug">
                        Hold inbound portal applicants in pending queue for manual recruiter review prior to scoring.
                      </p>
                    </div>
                  </div>
                  {applicationMode === 'require_approval' && (
                    <div className="absolute top-3.5 right-3.5">
                      <CheckCircle2 className="h-4 w-4 text-[#18181B] dark:text-white" />
                    </div>
                  )}
                </button>
              </div>
            </div>

            {/* Processing Status */}
            {isProcessing && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl p-4 border border-[#E5E7EB] dark:border-[#27272A]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white rounded-full animate-spin flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-[#18181B] dark:text-white">{processingStep}</p>
                    <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">Computing semantic match weights...</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Extracted Skills */}
            {extractedSkills.length > 0 && !isProcessing && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl p-4 border border-emerald-200/50 dark:border-emerald-800/30"
              >
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Extracted Skill Requirements</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {extractedSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-emerald-100/70 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 rounded-lg text-xs font-mono font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Form Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-3 border-t border-[#E5E7EB] dark:border-[#27272A]">
              <button
                type="button"
                onClick={() => router.push('/upload-resume')}
                className="w-full sm:w-auto px-4 py-2 text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Document Upload
              </button>
              
              <button
                type="submit"
                disabled={!title || !description || resumes.length === 0 || isProcessing}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed group"
              >
                {isProcessing ? 'Screening Candidates...' : 'Run Vector Evaluation'}
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
