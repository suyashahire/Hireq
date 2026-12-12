'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Video, CheckCircle, TrendingUp, MessageSquare, Cloud, HardDrive, Mic, Brain, ArrowRight, Sparkles, User, BarChart3, FileText, Headphones, Search, Filter, Clock, ChevronDown, ChevronUp, Eye } from 'lucide-react';
import FileUpload from '@/components/ui/FileUpload';
import { useStore } from '@/store/useStore';
import { transcribeInterview, analyzeInterview } from '@/lib/mockApi'; // offline-mode fallback
import * as api from '@/lib/api';

interface AnalysisResult {
  sentimentScore: number;
  confidenceScore: number;
  clarityScore?: number;
  enthusiasmScore?: number;
  professionalismScore?: number;
  keyTopics?: string[];
  positiveHighlights?: string[];
}

function InterviewAnalyzerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const candidateId = searchParams.get('candidateId');
  
  const { resumes, filteredResumes, addInterview, setIsLoading, useRealApi, isAuthenticated } = useStore();
  const [selectedCandidate, setSelectedCandidate] = useState(candidateId || '');
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState<'upload' | 'transcribe' | 'analyze' | 'complete'>('upload');
  const [transcript, setTranscript] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [interviewId, setInterviewId] = useState<string | null>(null);
  
  // Past Interviews state
  const [pastInterviews, setPastInterviews] = useState<api.InterviewListItem[]>([]);
  const [pastLoading, setPastLoading] = useState(false);
  const [interviewSearch, setInterviewSearch] = useState('');
  const [scoreFilter, setScoreFilter] = useState<string>('all');
  const [showPastInterviews, setShowPastInterviews] = useState(true);

  const candidateList = filteredResumes.length > 0 ? filteredResumes : resumes;

  useEffect(() => {
    if (candidateId) {
      setSelectedCandidate(candidateId);
    }
  }, [candidateId]);

  const fetchPastInterviews = useCallback(async () => {
    if (!useRealApi || !isAuthenticated) return;
    setPastLoading(true);
    try {
      const params: Parameters<typeof api.getInterviews>[0] = {};
      if (interviewSearch.trim()) params.search = interviewSearch.trim();
      if (scoreFilter === 'excellent') { params.min_score = 75; }
      else if (scoreFilter === 'good') { params.min_score = 60; params.max_score = 74; }
      else if (scoreFilter === 'fair') { params.min_score = 45; params.max_score = 59; }
      else if (scoreFilter === 'low') { params.max_score = 44; }
      const data = await api.getInterviews(params);
      setPastInterviews(data || []);
    } catch (err) {
      console.error('Failed to load past interviews:', err);
    } finally {
      setPastLoading(false);
    }
  }, [useRealApi, isAuthenticated, interviewSearch, scoreFilter]);

  useEffect(() => {
    fetchPastInterviews();
  }, [fetchPastInterviews]);

  const handleFilesSelected = (selectedFiles: File[]) => {
    setFiles(selectedFiles);
  };

  const handleProcess = async () => {
    if (files.length === 0 || !selectedCandidate) return;

    setIsProcessing(true);
    setIsLoading(true);

    try {
      if (useRealApi && isAuthenticated) {
        setCurrentStep('transcribe');
        const uploadResponse = await api.uploadInterview(selectedCandidate, files[0]);
        setInterviewId(uploadResponse.id);
        
        setCurrentStep('analyze');
        const processResponse = await api.processInterview(uploadResponse.id);
        
        setTranscript(processResponse.transcript || '');
        setAnalysis({
          sentimentScore: processResponse.analysis.sentiment_score,
          confidenceScore: processResponse.analysis.confidence_score,
          clarityScore: processResponse.analysis.clarity_score,
          enthusiasmScore: processResponse.analysis.enthusiasm_score,
          professionalismScore: processResponse.analysis.professionalism_score,
          keyTopics: processResponse.analysis.key_topics,
          positiveHighlights: processResponse.analysis.positive_phrases,
        });

        const interview = {
          id: processResponse.id,
          candidateId: selectedCandidate,
          transcript: processResponse.transcript || '',
          sentimentScore: processResponse.analysis.sentiment_score,
          confidenceScore: processResponse.analysis.confidence_score,
          file: files[0]
        };
        addInterview(interview);
        
      } else {
        setCurrentStep('transcribe');
        const transcribedText = await transcribeInterview(files[0]);
        setTranscript(transcribedText);

        setCurrentStep('analyze');
        const analysisResult = await analyzeInterview(transcribedText);
        setAnalysis({
          sentimentScore: analysisResult.sentimentScore,
          confidenceScore: analysisResult.confidenceScore,
        });

        const interview = {
          id: `interview-${Date.now()}`,
          candidateId: selectedCandidate,
          transcript: transcribedText,
          sentimentScore: analysisResult.sentimentScore,
          confidenceScore: analysisResult.confidenceScore,
          file: files[0]
        };
        addInterview(interview);
      }

      setCurrentStep('complete');

    } catch (error) {
      console.error('Error processing interview:', error);
      alert(error instanceof Error ? error.message : 'Failed to process interview');
      setCurrentStep('upload');
    } finally {
      setIsProcessing(false);
      setIsLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/60 dark:border-emerald-900/40';
    if (score >= 60) return 'text-[#18181B] dark:text-white bg-[#F4F4F5] dark:bg-[#27272A] border-[#E5E7EB] dark:border-[#3F3F46]';
    if (score >= 45) return 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200/60 dark:border-amber-900/40';
    return 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200/60 dark:border-rose-900/40';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 75) return 'Strong';
    if (score >= 60) return 'Proficient';
    if (score >= 45) return 'Moderate';
    return 'Review Required';
  };

  const selectedCandidateName = candidateList.find(r => r.id === selectedCandidate)?.name || '';

  const features = [
    { num: '01', icon: <Headphones className="h-4 w-4" />, title: 'Speech Transcription', desc: 'Automated conversion of audio/video into timestamped candidate transcripts.' },
    { num: '02', icon: <MessageSquare className="h-4 w-4" />, title: 'Sentiment Analysis', desc: 'Tone evaluation detecting positivity, technical clarity, and engagement.' },
    { num: '03', icon: <TrendingUp className="h-4 w-4" />, title: 'Confidence Index', desc: 'Assertiveness scoring measuring speech cadence and answer conviction.' },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] text-[#18181B] dark:text-white transition-colors">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB] dark:border-[#27272A]">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-white">
                Interview Intelligence
              </h1>
              <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#A1A1AA] mt-1">
                Transcribe interview recordings to evaluate communication clarity, sentiment, and assertiveness.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {useRealApi && isAuthenticated ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border border-emerald-200/60 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Transcription Service Online</span>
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

        {currentStep === 'upload' && !isProcessing && (
          <>
            {/* Candidate Selection */}
            <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-6 mb-6 shadow-xs">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                    Target Candidate
                  </h3>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Select candidate to associate with this interview</p>
                </div>
              </div>
              <select
                value={selectedCandidate}
                onChange={(e) => setSelectedCandidate(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#E5E7EB] dark:border-[#27272A] rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] text-xs font-medium text-[#18181B] dark:text-white focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                disabled={isProcessing}
              >
                <option value="">Select candidate profile...</option>
                {candidateList.map((resume) => (
                  <option key={resume.id} value={resume.id}>
                    {resume.name} &mdash; {resume.email} {resume.score > 0 ? `(${resume.score}% match)` : ''}
                  </option>
                ))}
              </select>
              {candidateList.length === 0 && (
                <div className="mt-3 p-3 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200/60 dark:border-amber-900/40">
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    No candidates staged yet. Ingest candidate resumes first to attach interview recordings.
                  </p>
                </div>
              )}
            </div>

            {/* Upload Section */}
            <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs p-6 sm:p-8 mb-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                  <Mic className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                    Interview Audio / Video
                  </h3>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Supports MP3, MP4, WAV, M4A formats (up to 50MB)</p>
                </div>
              </div>

              <FileUpload
                onFilesSelected={handleFilesSelected}
                accept=".mp3,.mp4,.wav,.m4a"
                multiple={false}
                maxSize={50}
              />

              {files.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-6 flex flex-col sm:flex-row justify-between items-center gap-4 p-4 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white flex-shrink-0">
                      <Video className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#18181B] dark:text-white truncate">{files[0].name}</p>
                      <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">
                        {(files[0].size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.005 }}
                    whileTap={{ scale: 0.995 }}
                    onClick={handleProcess}
                    disabled={!selectedCandidate}
                    className="w-full sm:w-auto px-5 py-2.5 bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] rounded-xl text-xs font-semibold shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <span>Analyze Interview</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                </motion.div>
              )}
            </div>

            {/* Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="bg-white dark:bg-[#12131A] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#27272A]"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                      {feature.icon}
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-[#A1A1AA] dark:text-[#71717A]">
                      {feature.num}
                    </span>
                  </div>
                  <h3 className="text-xs font-semibold text-[#18181B] dark:text-white mb-1">{feature.title}</h3>
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Processing */}
        {isProcessing && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs p-8 mb-6 text-center"
          >
            <div className="w-12 h-12 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center mx-auto mb-4 text-[#18181B] dark:text-white">
              <Brain className="h-6 w-6 animate-pulse" />
            </div>
            <h3 className="text-base font-bold text-[#18181B] dark:text-white mb-1">
              Analyzing Interview Recording
            </h3>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-6">
              Transcribing audio and computing sentiment dynamics for {selectedCandidateName}
            </p>

            <div className="space-y-3 max-w-sm mx-auto text-left">
              {[
                { step: 'transcribe', label: 'Audio transcription & timestamps', icon: <Headphones className="h-4 w-4" /> },
                { step: 'analyze', label: 'Sentiment and tone classification', icon: <MessageSquare className="h-4 w-4" /> },
                { step: 'complete', label: 'Generating candidate evaluation summary', icon: <BarChart3 className="h-4 w-4" /> },
              ].map((item, index) => {
                const isActive = currentStep === item.step;
                const isPast = ['transcribe', 'analyze', 'complete'].indexOf(currentStep) > ['transcribe', 'analyze', 'complete'].indexOf(item.step);
                return (
                  <div
                    key={index}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-xs ${
                      isActive 
                        ? 'bg-[#F8F9FD] dark:bg-[#18181B] border-[#18181B] dark:border-white font-medium text-[#18181B] dark:text-white'
                        : isPast
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/50 dark:border-emerald-900/30 text-emerald-800 dark:text-emerald-300'
                          : 'bg-[#F8F9FD]/50 dark:bg-[#18181B]/50 border-transparent text-[#A1A1AA]'
                    }`}
                  >
                    <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0">
                      {isActive ? (
                        <div className="w-4 h-4 border-2 border-[#18181B] dark:border-white border-t-transparent rounded-full animate-spin" />
                      ) : isPast ? (
                        <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        item.icon
                      )}
                    </div>
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Results */}
        {currentStep === 'complete' && analysis && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 mb-8"
          >
            {/* Main Scores */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: 'Sentiment Score', value: analysis.sentimentScore, icon: <MessageSquare className="h-5 w-5" />, desc: 'Positive tone and emotional alignment' },
                { label: 'Confidence Score', value: analysis.confidenceScore, icon: <TrendingUp className="h-5 w-5" />, desc: 'Clarity, assertiveness, and response conviction' },
              ].map((score, index) => (
                <div
                  key={index}
                  className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-6 shadow-xs"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                      {score.icon}
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getScoreColor(score.value)}`}>
                      {getScoreLabel(score.value)}
                    </span>
                  </div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1">
                    {score.label}
                  </h3>
                  <div className="text-4xl font-mono font-bold text-[#18181B] dark:text-white mb-3">
                    {score.value}%
                  </div>
                  <div className="w-full bg-[#E5E7EB] dark:bg-[#27272A] rounded-full h-1.5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${score.value}%` }}
                      transition={{ duration: 0.8 }}
                      className="h-full bg-[#18181B] dark:bg-white rounded-full"
                    />
                  </div>
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-3">{score.desc}</p>
                </div>
              ))}
            </div>

            {/* Additional Metrics */}
            {(analysis.clarityScore || analysis.enthusiasmScore || analysis.professionalismScore) && (
              <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-6 shadow-xs">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-4">
                  Communication Breakdown
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Clarity', value: analysis.clarityScore },
                    { label: 'Enthusiasm', value: analysis.enthusiasmScore },
                    { label: 'Professionalism', value: analysis.professionalismScore },
                  ].filter(m => m.value).map((metric, index) => (
                    <div key={index} className="p-4 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-center">
                      <div className="text-2xl font-mono font-bold text-[#18181B] dark:text-white mb-0.5">
                        {metric.value}%
                      </div>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">{metric.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Key Topics */}
            {analysis.keyTopics && analysis.keyTopics.length > 0 && (
              <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-6 shadow-xs">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-3">
                  Key Topics Extracted
                </h3>
                <div className="flex flex-wrap gap-2">
                  {analysis.keyTopics.map((topic, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white rounded-lg text-xs font-medium border border-[#E5E7EB] dark:border-[#27272A]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Transcript */}
            <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-6 shadow-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-3">
                Generated Transcript
              </h3>
              <div className="bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl p-4 max-h-60 overflow-y-auto">
                <p className="text-xs font-mono text-[#18181B] dark:text-[#E4E4E7] leading-relaxed whitespace-pre-wrap">
                  {transcript}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setCurrentStep('upload');
                  setTranscript('');
                  setAnalysis(null);
                  setInterviewId(null);
                  fetchPastInterviews();
                }}
                className="px-5 py-2.5 bg-[#F4F4F5] dark:bg-[#27272A] text-[#18181B] dark:text-white rounded-xl text-xs font-semibold hover:bg-[#E4E4E7] dark:hover:bg-[#3F3F46] transition-all"
              >
                Analyze Another Recording
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => router.push(`/reports/${selectedCandidate}`)}
                  className="px-4 py-2.5 bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white rounded-xl text-xs font-semibold border border-[#E5E7EB] dark:border-[#27272A] hover:border-[#18181B] dark:hover:border-white transition-all flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  <span>Candidate Report</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/dashboard')}
                  className="px-4 py-2.5 bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center gap-2"
                >
                  <span>Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══ PAST INTERVIEWS ═══ */}
        {useRealApi && isAuthenticated && (
          <div className="mt-8">
            <button
              type="button"
              onClick={() => setShowPastInterviews(v => !v)}
              className="w-full flex items-center justify-between p-4 bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs hover:border-[#D1D5DB] dark:hover:border-[#3F3F46] transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                  <Clock className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#18181B] dark:text-white">Past Interview Archives</h3>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    {pastInterviews.length} recorded interview{pastInterviews.length !== 1 ? 's' : ''} in repository
                  </p>
                </div>
              </div>
              {showPastInterviews
                ? <ChevronUp className="h-4 w-4 text-[#71717A]" />
                : <ChevronDown className="h-4 w-4 text-[#71717A]" />
              }
            </button>

            <AnimatePresence>
              {showPastInterviews && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  {/* Filters */}
                  <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#A1A1AA]" />
                      <input
                        type="text"
                        placeholder="Search candidate name or file..."
                        value={interviewSearch}
                        onChange={(e) => setInterviewSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] text-xs text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                      />
                    </div>
                    <div className="relative">
                      <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#A1A1AA]" />
                      <select
                        value={scoreFilter}
                        onChange={(e) => setScoreFilter(e.target.value)}
                        className="pl-9 pr-8 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] text-xs text-[#18181B] dark:text-white focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all appearance-none cursor-pointer"
                      >
                        <option value="all">All Scores</option>
                        <option value="excellent">Strong (75+)</option>
                        <option value="good">Proficient (60-74)</option>
                        <option value="fair">Moderate (45-59)</option>
                        <option value="low">Review (&lt;45)</option>
                      </select>
                    </div>
                  </div>

                  {/* Interview List */}
                  <div className="mt-3 space-y-2.5">
                    {pastLoading ? (
                      <div className="flex items-center justify-center py-10">
                        <div className="w-6 h-6 border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white rounded-full animate-spin" />
                      </div>
                    ) : pastInterviews.length === 0 ? (
                      <div className="text-center py-10 bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A]">
                        <Video className="h-8 w-8 text-[#A1A1AA] mx-auto mb-2" />
                        <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                          {interviewSearch || scoreFilter !== 'all' ? 'No records match search filters' : 'No recorded interviews yet'}
                        </p>
                        <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                          Upload and process an interview above to populate this log
                        </p>
                      </div>
                    ) : (
                      pastInterviews.map((interview, i) => {
                        const date = new Date(interview.created_at);
                        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

                        return (
                          <div
                            key={interview.id}
                            className="bg-white dark:bg-[#12131A] rounded-xl border border-[#E5E7EB] dark:border-[#27272A] p-4 hover:border-[#18181B] dark:hover:border-white transition-all"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                                  <Mic className="h-4 w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate">
                                    {interview.candidate_name || interview.file_name}
                                  </p>
                                  {interview.candidate_email && (
                                    <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">{interview.candidate_email}</p>
                                  )}
                                  <div className="flex items-center gap-2.5 mt-1">
                                    <span className="text-[11px] font-mono text-[#A1A1AA]">{dateStr}</span>
                                    {interview.is_analyzed ? (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                        <CheckCircle className="h-2.5 w-2.5" /> Analyzed
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                                        Pending
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 flex-shrink-0">
                                {interview.is_analyzed && (
                                  <div className="flex items-center gap-3">
                                    <div className="text-right">
                                      <p className="text-sm font-mono font-bold text-[#18181B] dark:text-white">
                                        {interview.sentiment_score}%
                                      </p>
                                      <p className="text-[9px] text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider">Sentiment</p>
                                    </div>
                                    <div className="text-right">
                                      <p className="text-sm font-mono font-bold text-[#18181B] dark:text-white">
                                        {interview.confidence_score}%
                                      </p>
                                      <p className="text-[9px] text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider">Confidence</p>
                                    </div>
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => router.push(`/reports/${interview.resume_id}`)}
                                  className="p-1.5 rounded-lg text-[#71717A] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                                  title="View candidate report"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

export default function InterviewAnalyzerPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white rounded-full animate-spin" />
      </div>
    }>
      <InterviewAnalyzerContent />
    </Suspense>
  );
}
