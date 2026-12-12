'use client';

import { useMemo, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  User, Mail, Phone, GraduationCap, Briefcase, 
  TrendingUp, MessageSquare, Award, Download, 
  AlertCircle, ArrowLeft, CheckCircle2, XCircle,
  Cloud, HardDrive, Loader2, FileText, Eye, Check,
  Target, Sparkles
} from 'lucide-react';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useStore } from '@/store/useStore';
import * as api from '@/lib/api';

export default function CandidateReportPage() {
  const { id: resumeId } = useParams<{ id: string }>();
  const router = useRouter();
  const { filteredResumes, interviews, jobDescription, getInterviewByCandidate, useRealApi, isAuthenticated, addInterview } = useStore();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isViewingResume, setIsViewingResume] = useState(false);
  const [isLoadingInterview, setIsLoadingInterview] = useState(false);

  const candidate = useMemo(() => {
    return filteredResumes.find(r => r.id === resumeId);
  }, [filteredResumes, resumeId]);

  const interview = useMemo(() => {
    return getInterviewByCandidate(resumeId);
  }, [getInterviewByCandidate, interviews, resumeId]);

  // Fetch interview from API if not in store
  useEffect(() => {
    if (interview || !useRealApi || !isAuthenticated || !resumeId) return;
    
    let cancelled = false;
    setIsLoadingInterview(true);
    
    api.getInterviewByResume(resumeId)
      .then((data) => {
        if (!cancelled && data) {
          addInterview({
            id: data.id,
            candidateId: data.resume_id,
            transcript: data.transcript || '',
            sentimentScore: data.analysis?.sentiment_score ?? 0,
            confidenceScore: data.analysis?.confidence_score ?? 0,
          });
        }
      })
      .catch(() => {
        // No interview exists for this candidate — that's fine
      })
      .finally(() => {
        if (!cancelled) setIsLoadingInterview(false);
      });
    
    return () => { cancelled = true; };
  }, [addInterview, interview, useRealApi, isAuthenticated, resumeId]);

  const finalScore = useMemo(() => {
    if (!candidate) return 0;
    if (!interview) return candidate.score;
    
    // Combined score: 60% resume, 20% sentiment, 20% confidence
    return Math.round(
      (candidate.score * 0.6) + 
      (interview.sentimentScore * 0.2) + 
      (interview.confidenceScore * 0.2)
    );
  }, [candidate, interview]);

  const recommendation = useMemo(() => {
    if (finalScore >= 75) return { 
      label: 'Highly Recommended', 
      color: 'text-emerald-700 dark:text-emerald-400', 
      bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/60 dark:border-emerald-800/40', 
      icon: <CheckCircle2 className="h-4 w-4" /> 
    };
    if (finalScore >= 60) return { 
      label: 'Recommended', 
      color: 'text-[#18181B] dark:text-white', 
      bg: 'bg-[#F4F4F5] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#27272A]', 
      icon: <CheckCircle2 className="h-4 w-4" /> 
    };
    if (finalScore >= 45) return { 
      label: 'Under Consideration', 
      color: 'text-amber-700 dark:text-amber-400', 
      bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200/60 dark:border-amber-800/40', 
      icon: <AlertCircle className="h-4 w-4" /> 
    };
    return { 
      label: 'Not Recommended', 
      color: 'text-rose-700 dark:text-rose-400', 
      bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200/60 dark:border-rose-800/40', 
      icon: <XCircle className="h-4 w-4" /> 
    };
  }, [finalScore]);

  const handleDownloadPdf = async () => {
    if (!useRealApi || !isAuthenticated) {
      alert('PDF export requires backend connection. Please ensure the server is running.');
      return;
    }
    
    setIsDownloading(true);
    try {
      const blob = await api.downloadReportPdf(resumeId, jobDescription?.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${candidate?.name || 'candidate'}_report.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download PDF:', error);
      alert('Failed to download PDF report');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleViewResume = async () => {
    if (!useRealApi || !isAuthenticated) {
      alert('Viewing resume requires backend connection. Please enable "Use Real API" in settings and ensure the server is running.');
      return;
    }
    
    setIsViewingResume(true);
    try {
      const blob = await api.downloadResume(resumeId);
      const url = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error('Failed to view resume:', error);
      alert(`Failed to load resume: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsViewingResume(false);
    }
  };

  if (!candidate) {
    return (
      <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] py-16 transition-colors">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <Card>
            <div className="text-center py-12">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-800/30 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              <h2 className="text-lg font-semibold text-[#18181B] dark:text-white mb-1.5">Candidate Not Found</h2>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-6 max-w-sm mx-auto">
                The candidate record requested does not exist or has not been screened against active requisitions yet.
              </p>
              <Link href="/results">
                <Button variant="primary">Return to Results</Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const getScoreFill = (score: number) => {
    if (score >= 75) return 'bg-emerald-600';
    if (score >= 60) return 'bg-[#18181B] dark:bg-white';
    if (score >= 45) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] py-10 transition-colors">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Breadcrumb */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <button
            onClick={() => router.back()}
            className="inline-flex items-center text-xs font-semibold text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white transition-colors mb-4 group"
          >
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5 group-hover:-translate-x-0.5 transition-transform" />
            Back to Results
          </button>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold tracking-tight text-[#18181B] dark:text-white">Candidate Evaluation Report</h1>
                {/* Live / Offline Mode Badge */}
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  useRealApi && isAuthenticated
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800/40'
                    : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200/60 dark:border-amber-800/40'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${useRealApi && isAuthenticated ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  <span>{useRealApi && isAuthenticated ? 'Live Sync' : 'Local Archive'}</span>
                </span>
              </div>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Full vector screening synthesis for {jobDescription?.title || 'active requisition'}
              </p>
            </div>
            
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleViewResume} 
                disabled={isViewingResume || (!useRealApi || !isAuthenticated)}
                title={!useRealApi || !isAuthenticated ? 'Requires backend connection' : 'View original resume'}
              >
                {isViewingResume ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Eye className="h-3.5 w-3.5 mr-1.5" />
                )}
                View Resume
              </Button>
              <Button 
                variant="primary" 
                size="sm"
                onClick={handleDownloadPdf} 
                disabled={isDownloading}
              >
                {isDownloading ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                )}
                Export PDF
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Overall Score Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="mb-6"
        >
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] p-6 shadow-xs">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-5 w-full md:w-auto">
                <div className="w-14 h-14 rounded-2xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white font-bold text-lg flex-shrink-0 shadow-2xs">
                  {candidate.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold tracking-tight text-[#18181B] dark:text-white mb-1 truncate">{candidate.name}</h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    <span className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-[#A1A1AA]" />
                      {candidate.email}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#A1A1AA]" />
                      {candidate.phone}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-[#E5E7EB] dark:border-[#27272A] pt-4 md:pt-0">
                <div className="text-left md:text-right">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-0.5">Composite Match</div>
                  <div className="font-mono text-4xl font-bold tracking-tight text-[#18181B] dark:text-white">{finalScore}%</div>
                </div>
                <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${recommendation.bg} ${recommendation.color}`}>
                  {recommendation.icon}
                  <span>{recommendation.label}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Score Breakdown (3-column) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {/* Resume Score */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] p-5 shadow-xs text-center h-full flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white mx-auto mb-3">
                  <Award className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1">Resume Screening</h3>
                <div className="font-mono text-3xl font-bold tracking-tight text-[#18181B] dark:text-white mb-2">
                  {candidate.score}%
                </div>
                <div className="w-full bg-[#E5E7EB] dark:bg-[#27272A] rounded-full h-1.5 overflow-hidden mb-2">
                  <div
                    className={`h-full ${getScoreFill(candidate.score)}`}
                    style={{ width: `${candidate.score}%` }}
                  />
                </div>
              </div>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">Skills, experience & role alignment</p>
            </div>
          </motion.div>

          {/* Sentiment Score */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] p-5 shadow-xs text-center h-full flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white mx-auto mb-3">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1">Sentiment Polarity</h3>
                {interview ? (
                  <>
                    <div className="font-mono text-3xl font-bold tracking-tight text-[#18181B] dark:text-white mb-2">
                      {interview.sentimentScore}%
                    </div>
                    <div className="w-full bg-[#E5E7EB] dark:bg-[#27272A] rounded-full h-1.5 overflow-hidden mb-2">
                      <div
                        className={`h-full ${getScoreFill(interview.sentimentScore)}`}
                        style={{ width: `${interview.sentimentScore}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <div className="py-2">
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-2">No speech analysis yet</p>
                    <Link href={`/interview-analyzer?candidateId=${candidate.id}`}>
                      <Button size="sm" variant="secondary">Analyze Audio</Button>
                    </Link>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">Engagement & affirmative clarity</p>
            </div>
          </motion.div>

          {/* Confidence Score */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] p-5 shadow-xs text-center h-full flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white mx-auto mb-3">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1">Verbal Confidence</h3>
                {interview ? (
                  <>
                    <div className="font-mono text-3xl font-bold tracking-tight text-[#18181B] dark:text-white mb-2">
                      {interview.confidenceScore}%
                    </div>
                    <div className="w-full bg-[#E5E7EB] dark:bg-[#27272A] rounded-full h-1.5 overflow-hidden mb-2">
                      <div
                        className={`h-full ${getScoreFill(interview.confidenceScore)}`}
                        style={{ width: `${interview.confidenceScore}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <div className="py-2">
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-2">No audio telemetry yet</p>
                    <Link href={`/interview-analyzer?candidateId=${candidate.id}`}>
                      <Button size="sm" variant="secondary">Analyze Audio</Button>
                    </Link>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">Vocal steadiness & cadence</p>
            </div>
          </motion.div>
        </div>

        {/* Detailed Information (2 columns) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* Education & Experience */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] p-5 shadow-xs h-full">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">Education & Experience</h3>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1">Academic Credentials</h4>
                  <p className="text-xs text-[#18181B] dark:text-white leading-relaxed">{candidate.education || 'No formal education listed'}</p>
                </div>
                <div className="border-t border-[#E5E7EB] dark:border-[#27272A] pt-3">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1 flex items-center gap-1.5">
                    <Briefcase className="h-3 w-3" />
                    Professional Background
                  </h4>
                  <p className="text-xs text-[#18181B] dark:text-white leading-relaxed">{candidate.experience || 'No work history listed'}</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Candidate Skills */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] p-5 shadow-xs h-full">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                    <Target className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">Candidate Skills</h3>
                </div>
                <span className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">{candidate.skills.length} extracted</span>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {candidate.skills.map((skill, index) => {
                  const isMatching = jobDescription?.requiredSkills.some(rs => 
                    rs.toLowerCase().includes(skill.toLowerCase()) ||
                    skill.toLowerCase().includes(rs.toLowerCase())
                  );
                  return (
                    <span
                      key={index}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium inline-flex items-center gap-1 transition-all ${
                        isMatching
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40'
                          : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A]'
                      }`}
                    >
                      {skill}
                      {isMatching && <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />}
                    </span>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                Emerald pills denote verified match with position criteria
              </p>
            </div>
          </motion.div>
        </div>

        {/* Interview Transcript */}
        {interview && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="mb-6"
          >
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] p-5 shadow-xs">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                  <FileText className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">Interview Transcript</h3>
              </div>
              <div className="bg-[#F8F9FD] dark:bg-[#0C0D12] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl p-4 max-h-60 overflow-y-auto">
                <p className="text-xs text-[#18181B] dark:text-white leading-relaxed font-mono whitespace-pre-wrap">{interview.transcript}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Job Match Analysis */}
        {jobDescription && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-8"
          >
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                    <Target className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">Role Requirement Breakdown</h3>
                </div>
                <span className="text-xs font-semibold text-[#18181B] dark:text-white">{jobDescription.title}</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {jobDescription.requiredSkills.map((skill, index) => {
                  const hasSkill = candidate.skills.some(cs => 
                    cs.toLowerCase().includes(skill.toLowerCase()) ||
                    skill.toLowerCase().includes(cs.toLowerCase())
                  );
                  return (
                    <div
                      key={index}
                      className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-mono transition-all ${
                        hasSkill
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/50 dark:border-emerald-800/30 text-emerald-800 dark:text-emerald-300'
                          : 'bg-[#F4F4F5]/60 dark:bg-[#18181B]/60 border-[#E5E7EB] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA]'
                      }`}
                    >
                      <span className="truncate mr-2">{skill}</span>
                      {hasSkill ? (
                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">Match</span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-md bg-[#E5E7EB] dark:bg-[#27272A] text-[10px] font-medium text-[#71717A] dark:text-[#A1A1AA]">Gap</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* Bottom Navigation */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45 }}
          className="flex justify-center items-center gap-3"
        >
          <Link href="/results">
            <Button variant="outline">Back to Results</Button>
          </Link>
          {!interview && (
            <Link href={`/interview-analyzer?candidateId=${candidate.id}`}>
              <Button variant="secondary">
                <MessageSquare className="h-3.5 w-3.5 mr-1.5" />
                Analyze Interview
              </Button>
            </Link>
          )}
          <Link href="/dashboard">
            <Button variant="primary">Go to Dashboard</Button>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
