'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserCheck, XCircle, Clock, CheckCircle2, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import Button from '@/components/ui/Button';
import * as api from '@/lib/api';

interface PendingApplicationsBannerProps {
  jobId: string;
  onActionComplete?: () => void;
}

export default function PendingApplicationsBanner({ jobId, onActionComplete }: PendingApplicationsBannerProps) {
  const [applications, setApplications] = useState<api.PendingApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchPending = useCallback(async () => {
    if (!jobId) return;
    setIsLoading(true);
    try {
      const data = await api.getPendingApplications(jobId);
      setApplications(data || []);
    } catch {
      setApplications([]);
    } finally {
      setIsLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleApprove = async (applicationId: string) => {
    setProcessingId(applicationId);
    try {
      await api.approveApplication(applicationId);
      setApplications(prev => prev.filter(a => a.application_id !== applicationId));
      onActionComplete?.();
    } catch (err) {
      console.error('Failed to approve application:', err);
      alert('Failed to approve application');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (applicationId: string) => {
    const reason = prompt('Reason for rejection (optional):');
    setProcessingId(applicationId);
    try {
      await api.rejectApplication(applicationId, reason || undefined);
      setApplications(prev => prev.filter(a => a.application_id !== applicationId));
      onActionComplete?.();
    } catch (err) {
      console.error('Failed to reject application:', err);
      alert('Failed to reject application');
    } finally {
      setProcessingId(null);
    }
  };

  if (isLoading) return null;
  if (applications.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 overflow-hidden shadow-xs"
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-amber-100/40 dark:hover:bg-amber-900/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-800 dark:text-amber-300">
            <Clock className="h-3.5 w-3.5" />
          </div>
          <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">
            {applications.length} Inbound Portal Application{applications.length !== 1 ? 's' : ''} Awaiting Review
          </span>
          <span className="text-[11px] text-amber-700/80 dark:text-amber-400/80 hidden sm:inline">
            — candidates awaiting recruiter admission
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-amber-700 dark:text-amber-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-amber-700 dark:text-amber-400" />
        )}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-2">
              {applications.map((app) => (
                <div
                  key={app.application_id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#12131A] rounded-xl px-4 py-3 border border-[#E5E7EB] dark:border-[#27272A] shadow-2xs"
                >
                  <div>
                    <span className="text-xs font-semibold text-[#18181B] dark:text-white">
                      {app.candidate_name}
                    </span>
                    <span className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA] ml-3">
                      Applied {new Date(app.applied_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleApprove(app.application_id)}
                      disabled={processingId === app.application_id}
                    >
                      {processingId === app.application_id ? (
                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      ) : (
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                      )}
                      Admit to Pipeline
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReject(app.application_id)}
                      disabled={processingId === app.application_id}
                    >
                      <XCircle className="h-3 w-3 mr-1" />
                      Decline
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
