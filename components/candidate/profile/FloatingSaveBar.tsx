'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Save, RotateCcw } from 'lucide-react';

interface FloatingSaveBarProps {
  hasChanges: boolean;
  isSaving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

export default function FloatingSaveBar({
  hasChanges,
  isSaving,
  onSave,
  onDiscard,
}: FloatingSaveBarProps) {
  useEffect(() => {
    if (!hasChanges) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!isSaving) {
          onSave();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasChanges, isSaving, onSave]);

  return (
    <AnimatePresence>
      {hasChanges && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-0 left-0 right-0 z-50 bg-white/90 dark:bg-[#262626]/90 backdrop-blur-xl border-t border-[#E5E7EB] dark:border-[#363636] py-3.5 shadow-2xl"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              <p className="text-xs font-mono font-medium text-[#18181B] dark:text-[#EDEDED]">
                You have unsaved changes
              </p>
              <span className="hidden sm:inline-block font-mono text-[10px] text-[#A1A1AA] px-1.5 py-0.5 rounded bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                Press ⌘S to save
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onDiscard}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded-xl border border-[#E5E7EB] dark:border-[#363636] hover:bg-[#F8F9FD] dark:hover:bg-[#18181B] transition-colors disabled:opacity-50"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Discard</span>
              </button>

              <button
                type="button"
                onClick={onSave}
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2 bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white rounded-xl text-xs font-mono font-medium shadow-sm transition-all disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white dark:border-[#18181B] border-t-transparent rounded-full animate-spin" />
                    <span>Saving…</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
