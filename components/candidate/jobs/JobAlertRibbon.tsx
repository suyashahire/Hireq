'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Sparkles, SlidersHorizontal, ChevronRight, X, Check } from 'lucide-react';
import { type JobAlertItem } from '@/lib/api';

interface JobAlertRibbonProps {
  alerts: JobAlertItem[];
  onOpenModal: () => void;
}

export default function JobAlertRibbon({ alerts, onOpenModal }: JobAlertRibbonProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const activeAlerts = alerts.filter((a) => a.is_active);
  const primaryAlert = activeAlerts[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className="rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="relative w-7 h-7 rounded-lg bg-[#F4F4F5] dark:bg-[#1E202E] text-[#18181B] dark:text-white flex items-center justify-center flex-shrink-0">
          <Bell className="w-3.5 h-3.5" />
          {activeAlerts.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#12131A]" />
          )}
        </div>

        <div className="min-w-0 flex items-center gap-2">
          {primaryAlert ? (
            <div className="flex items-center gap-2 truncate">
              <span className="font-semibold text-[#18181B] dark:text-white truncate">
                Alert Active: {primaryAlert.title}
              </span>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-mono text-[10px] border border-emerald-200 dark:border-emerald-800 flex-shrink-0">
                {primaryAlert.matches_count} matching roles
              </span>
              <span className="hidden md:inline text-[11px] text-[#71717A] dark:text-[#9F9F9F] truncate">
                • {primaryAlert.tracks?.length ? primaryAlert.tracks.join(', ') : 'All Tracks'} ({primaryAlert.min_match_score}%+ Match)
              </span>
            </div>
          ) : (
            <div className="truncate">
              <span className="font-medium text-[#18181B] dark:text-white">
                Never miss matching opportunities:
              </span>{' '}
              <span className="text-[#71717A] dark:text-[#9F9F9F] hidden sm:inline">
                Set up automated notifications for India Tech, Worldwide Remote, or Freelance gigs.
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={onOpenModal}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-xs"
        >
          {primaryAlert ? (
            <>
              <SlidersHorizontal className="w-3 h-3" />
              Manage Alerts
              {activeAlerts.length > 1 && ` (${activeAlerts.length})`}
            </>
          ) : (
            <>
              <Sparkles className="w-3 h-3" />
              Create Alert
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1 rounded-md text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white transition-colors"
          title="Dismiss banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
