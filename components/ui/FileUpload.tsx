'use client';

import { useCallback, useState, useRef } from 'react';
import { Upload, X, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FileUploadProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxSize?: number; // in MB
}

export default function FileUpload({
  onFilesSelected,
  accept = '.pdf,.docx',
  multiple = true,
  maxSize = 5
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFiles = (fileList: FileList) => {
    const validFiles: File[] = [];
    const maxSizeBytes = maxSize * 1024 * 1024;

    Array.from(fileList).forEach((file) => {
      if (file.size > maxSizeBytes) {
        setError(`File ${file.name} exceeds ${maxSize}MB limit`);
        return;
      }
      validFiles.push(file);
    });

    return validFiles;
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;

    setError('');
    const validFiles = validateFiles(fileList);
    
    if (validFiles.length > 0) {
      const newFiles = multiple ? [...files, ...validFiles] : validFiles;
      setFiles(newFiles);
      onFilesSelected(newFiles);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [files, multiple]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    onFilesSelected(newFiles);
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all ${
          isDragging
            ? 'border-[#18181B] dark:border-white bg-[#F4F4F5] dark:bg-[#1F202B]'
            : 'border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD]/60 dark:bg-[#14151E]/60 hover:border-[#D1D5DB] dark:hover:border-[#3F3F46]'
        }`}
      >
        <div className="w-12 h-12 rounded-xl bg-white dark:bg-[#1E202E] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center mx-auto mb-3 shadow-xs">
          <Upload className={`h-5 w-5 ${isDragging ? 'text-[#18181B] dark:text-white' : 'text-[#71717A] dark:text-[#A1A1AA]'}`} />
        </div>
        <p className="text-sm font-semibold text-[#18181B] dark:text-white">
          {isDragging ? 'Drop candidate files to ingest' : 'Drag & drop resume files here'}
        </p>
        <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-1">
          Supports bulk ingestion of candidate documents
        </p>
        
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
        <div className="mt-4">
          <button
            type="button"
            onClick={handleBrowseClick}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            Browse Files
          </button>
        </div>
        
        <p className="text-[11px] text-[#A1A1AA] dark:text-[#71717A] mt-3">
          Accepted: {accept} &middot; Max size: {maxSize}MB per file
        </p>
      </div>

      {error && (
        <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/40 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-medium">
          {error}
        </div>
      )}

      <AnimatePresence>
        {files.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 space-y-2"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
              Selected Documents ({files.length}):
            </p>
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {files.map((file, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="flex items-center justify-between p-3 bg-white dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] dark:bg-[#27272A] flex items-center justify-center text-[#71717A] dark:text-[#A1A1AA] flex-shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#18181B] dark:text-white truncate max-w-xs">{file.name}</p>
                      <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFile(index)}
                    className="p-1 rounded-lg text-[#A1A1AA] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
