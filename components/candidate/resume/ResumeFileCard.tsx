'use client';

import { motion } from 'motion/react';
import { FileText, Eye, Upload, Trash2, Clock, Star, AlertTriangle } from 'lucide-react';

export interface ResumeFileData {
  id?: string;
  filename?: string;
  file_name?: string;
  file_size?: number;
  uploaded_at?: string;
  created_at?: string;
  updated_at?: string;
  is_parsed?: boolean;
  low_resume_confidence?: boolean;
  confidence_warnings?: string[];
  layout_metadata?: {
    file_ext?: string;
    page_count?: number;
    has_tables?: boolean;
    is_multi_column?: boolean;
    word_count?: number;
  };
}

interface ResumeFileCardProps {
  resume: ResumeFileData;
  isPrimary?: boolean;
  onView?: () => void;
  onReplace?: () => void;
  onSetPrimary?: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
  className?: string;
}

function formatFileSize(bytes: number | undefined): string {
  if (bytes == null || Number.isNaN(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateString: string | undefined): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ResumeFileCard({
  resume,
  isPrimary = false,
  onView,
  onReplace,
  onSetPrimary,
  onDelete,
  isDeleting = false,
  className = '',
}: ResumeFileCardProps) {
  const name = resume.filename ?? resume.file_name ?? 'Resume';
  const size = formatFileSize(resume.file_size);
  const updated = formatDate(resume.updated_at ?? resume.uploaded_at ?? resume.created_at);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs transition-all duration-200 hover:border-zinc-400 dark:hover:border-zinc-600 flex flex-col justify-between ${className}`}
    >
      <div className="p-5 sm:p-6 flex flex-col justify-between flex-1">
        <div>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white">
              <FileText className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-[#18181B] dark:text-white truncate text-sm sm:text-base">{name}</h3>
                {isPrimary ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/40 font-semibold">
                    <Star className="h-3 w-3 fill-emerald-500 text-emerald-500" />
                    Primary Resume
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636]">
                    Active Version
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1.5 text-xs text-[#71717A] dark:text-[#9F9F9F] font-mono">
                <span>{size}</span>
                <span aria-hidden>·</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Updated {updated}
                </span>
              </div>
            </div>
          </div>

          {/* Verification & ATS Readiness status strip */}
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] text-[#18181B] dark:text-[#EDEDED]">
              <span className={`h-1.5 w-1.5 rounded-full ${resume.is_parsed === false ? 'bg-rose-500' : 'bg-emerald-500'}`} />
              {resume.is_parsed === false ? 'Parse Incomplete' : 'ATS Parsed & Indexed'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] text-[#71717A] dark:text-[#9F9F9F]">
              {(() => {
                const ext = (resume.layout_metadata?.file_ext || (name.toLowerCase().endsWith('.docx') ? '.docx' : '.pdf')).replace('.', '').toUpperCase();
                if (resume.layout_metadata?.has_tables) return `${ext} · Tables Detected`;
                if (resume.layout_metadata?.is_multi_column) return `${ext} · Multi-Column`;
                return `Standard Single-Column ${ext}`;
              })()}
            </span>
            {resume.low_resume_confidence && (
              <span
                title={(resume.confidence_warnings || []).join(' ')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40"
              >
                <AlertTriangle className="h-3 w-3" />
                Low resume confidence
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-6 pt-4 border-t border-[#E5E7EB] dark:border-[#363636]">
          {onView && (
            <button
              type="button"
              onClick={onView}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#18181B] dark:text-white bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors shadow-xs"
            >
              <Eye className="h-3.5 w-3.5" />
              View Document
            </button>
          )}
          {onReplace && (
            <button
              type="button"
              onClick={onReplace}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#363636] hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              Replace File
            </button>
          )}
          {onSetPrimary && !isPrimary && (
            <button
              type="button"
              onClick={onSetPrimary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#363636] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
            >
              <Star className="h-3.5 w-3.5" />
              Make Primary
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50 ml-auto"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Version
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
