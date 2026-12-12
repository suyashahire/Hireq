'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw, LayoutDashboard } from 'lucide-react';
import Link from 'next/link';

export default function CandidateError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Candidate portal error:', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-5 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-8">
        <div className="mx-auto w-12 h-12 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/50 dark:border-amber-800/40 rounded-2xl flex items-center justify-center text-amber-600 dark:text-amber-400">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-serif text-2xl font-normal text-[#18181B] dark:text-[#EDEDED]">
            Channel Interrupted
          </h2>
          <p className="mt-1 text-xs text-[#71717A] dark:text-[#9F9F9F]">
            An unexpected exception occurred while rendering this view. You can reload the state or return to the central dashboard.
          </p>
        </div>
        <div className="flex gap-2.5 justify-center pt-2">
          <button
            onClick={reset}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white rounded-xl text-xs font-medium shadow-sm transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reload View
          </button>
          <Link
            href="/candidate/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] hover:bg-[#F8F9FD] dark:hover:bg-[#27272A] rounded-xl text-xs font-medium transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
