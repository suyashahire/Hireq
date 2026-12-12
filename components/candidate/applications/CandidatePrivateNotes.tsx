'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
import { StickyNote, Check, Lock } from 'lucide-react';
import { updateApplicationNotes } from '@/lib/api';

interface CandidatePrivateNotesProps {
  applicationId: string;
  roleTitle?: string;
  initialNotes?: string;
  onNotesSaved?: (notes: string) => void;
  className?: string;
}

function safeReadLocal(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeWriteLocal(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export default function CandidatePrivateNotes({
  applicationId,
  roleTitle,
  initialNotes,
  onNotesSaved,
  className = '',
}: CandidatePrivateNotesProps) {
  const storageKey = `hireq_candidate_notes_${applicationId}`;
  const [notes, setNotes] = useState('');
  const [saveState, setSaveState] = useState<'synced' | 'local' | 'saving'>('synced');
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPayloadRef = useRef<{ appId: string; key: string; text: string } | null>(null);
  const mountedRef = useRef(true);

  const persistNotes = useCallback(
    async (targetAppId: string, targetKey: string, text: string) => {
      safeWriteLocal(targetKey, text);
      try {
        await updateApplicationNotes(targetAppId, text);
        if (mountedRef.current) {
          setSaveState('synced');
          onNotesSaved?.(text);
        }
      } catch {
        if (mountedRef.current) {
          setSaveState('local');
        }
      }
    },
    [onNotesSaved]
  );

  // Reset notes cleanly when switching applications and flush pending saves
  useEffect(() => {
    mountedRef.current = true;
    const localVal = safeReadLocal(storageKey);
    const serverVal = typeof initialNotes === 'string' ? initialNotes : '';
    const resolved = serverVal || localVal || '';
    setNotes(resolved);
    setSaveState(serverVal ? 'synced' : localVal ? 'local' : 'synced');

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
      if (pendingPayloadRef.current) {
        const pending = pendingPayloadRef.current;
        pendingPayloadRef.current = null;
        safeWriteLocal(pending.key, pending.text);
        void updateApplicationNotes(pending.appId, pending.text).catch(() => {});
      }
    };
  }, [applicationId, storageKey, initialNotes]);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Handle note change with debounced server + localStorage auto-save
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newVal = e.target.value;
    setNotes(newVal);
    setSaveState('saving');
    pendingPayloadRef.current = { appId: applicationId, key: storageKey, text: newVal };

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    const activeAppId = applicationId;
    const activeKey = storageKey;
    saveTimeoutRef.current = setTimeout(() => {
      pendingPayloadRef.current = null;
      saveTimeoutRef.current = null;
      void persistNotes(activeAppId, activeKey, newVal);
    }, 500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 ${className}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
            <StickyNote className="h-3 w-3" />
          </div>
          <h3 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold">
            Private Notes
          </h3>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
          <Lock className="h-3 w-3" />
          <span>Only visible to you</span>
        </div>
      </div>

      <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-3 leading-relaxed">
        Record questions for the interviewer, salary notes, or talking points for {roleTitle || 'this role'}.
      </p>

      <div className="relative">
        <textarea
          value={notes}
          onChange={handleChange}
          aria-label={`Private notes for ${roleTitle || 'this application'}`}
          placeholder="e.g. Questions to ask: team structure, tech stack roadmap; Target compensation: $140k; Interview scheduled with Sarah on Tuesday..."
          className="w-full min-h-[110px] p-3 text-xs rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white placeholder-[#A1A1AA] dark:placeholder-[#71717A] focus:outline-none focus:ring-1 focus:ring-zinc-400 transition-all resize-y leading-relaxed font-sans"
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
        <span>{notes.length} characters</span>
        <div className="flex items-center gap-1">
          {saveState === 'synced' ? (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <Check className="h-3 w-3" />
              Saved to account
            </span>
          ) : saveState === 'local' ? (
            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
              <Check className="h-3 w-3" />
              Saved locally
            </span>
          ) : (
            <span className="text-[#A1A1AA] italic">Saving…</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
