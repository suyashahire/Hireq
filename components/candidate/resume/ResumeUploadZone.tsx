'use client';

import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Upload, RefreshCw, CheckCircle2 } from 'lucide-react';

const SUPPORTED = 'PDF, DOCX (Max 10MB)';
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTS = ['.pdf', '.docx', '.doc'];

interface ResumeUploadZoneProps {
  onFileSelect: (file: File) => void;
  openFileDialog: () => void;
  isUploading: boolean;
  uploadProgress?: number;
  success?: boolean;
  hasResume: boolean;
  disabled?: boolean;
}

export default function ResumeUploadZone({
  onFileSelect,
  openFileDialog,
  isUploading,
  uploadProgress = 0,
  success = false,
  hasResume,
  disabled = false,
}: ResumeUploadZoneProps) {
  const dragCounterRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dropError, setDropError] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDragging(false);
    if (disabled || isUploading || !e.dataTransfer.files?.length) return;
    const file = e.dataTransfer.files[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      setDropError('Unsupported file type. Please drop a PDF or DOCX resume.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setDropError('File exceeds the 10MB limit. Please choose a smaller file.');
      return;
    }
    setDropError(null);
    onFileSelect(file);
  };

  const handleClick = () => {
    if (!disabled && !isUploading) {
      setDropError(null);
      openFileDialog();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleClick();
          }
        }}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        data-drag={isDragging ? 'true' : ''}
        className={`
          group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 sm:p-12 text-center cursor-pointer transition-all duration-200
          min-h-[220px] sm:min-h-[260px]
          focus:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B] dark:focus-visible:ring-[#FAFAFA] focus-visible:ring-offset-2
          ${disabled || isUploading
            ? 'cursor-not-allowed opacity-70 border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#262626]'
            : 'border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] hover:border-[#18181B] dark:hover:border-[#FAFAFA]'
          }
          [&[data-drag=true]]:border-[#18181B] dark:[&[data-drag=true]]:border-[#FAFAFA] [&[data-drag=true]]:bg-[#F4F4F5] dark:[&[data-drag=true]]:bg-[#18181B]
        `}
      >
        {success ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="font-serif text-lg text-[#18181B] dark:text-[#EDEDED]">Resume uploaded</p>
            <p className="text-xs text-[#71717A] dark:text-[#9F9F9F]">You can replace it anytime above.</p>
          </motion.div>
        ) : isUploading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center">
              <RefreshCw className="h-6 w-6 text-[#18181B] dark:text-[#EDEDED] animate-spin" />
            </div>
            <div>
              <p className="text-sm font-medium text-[#18181B] dark:text-[#EDEDED]">Uploading…</p>
              <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mt-0.5">Please wait a moment</p>
            </div>
            <div className="w-48 h-1 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
              <motion.div
                className="h-full bg-[#18181B] dark:bg-[#FAFAFA]"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, uploadProgress)}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="w-14 h-14 rounded-2xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center mb-4 text-[#18181B] dark:text-[#EDEDED] group-hover:scale-105 transition-transform">
              <Upload className="h-6 w-6" />
            </div>
            <h3 className="font-serif text-lg text-[#18181B] dark:text-[#EDEDED] mb-1">
              {hasResume ? 'Update your resume' : 'Upload your resume'}
            </h3>
            <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-5 max-w-sm">
              Drag and drop your file here, or click to browse. We&apos;ll use it for your applications.
            </p>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] dark:bg-[#FAFAFA] text-white dark:text-[#18181B] hover:opacity-90 transition-all pointer-events-none shadow-sm">
              <Upload className="h-3.5 w-3.5" />
              {hasResume ? 'Replace resume' : 'Select file'}
            </span>
            <p className="font-mono text-[11px] text-[#A1A1AA] dark:text-[#71717A] mt-4">{SUPPORTED}</p>
            {dropError && (
              <p className="mt-2 text-xs text-rose-600 dark:text-rose-400 font-medium">{dropError}</p>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}
