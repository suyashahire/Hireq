'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';

/**
 * Universal Traffic-Cop Router for root /dashboard
 * Directs candidates to /candidate/dashboard and recruiters to /recruiter/dashboard.
 * Completely eliminates role collisions and 403 Forbidden errors.
 */
export default function UniversalDashboardRouter() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useStore();

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    if (user?.role === 'candidate') {
      router.replace('/candidate/dashboard');
      return;
    }

    if (user?.role === 'hr_manager' || user?.role === 'admin') {
      router.replace('/recruiter/dashboard');
      return;
    }

    // Default fallback
    if (user) {
      router.replace('/candidate/dashboard');
    }
  }, [user, isAuthenticated, isHydrated, router]);

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#18181B] dark:border-white mx-auto" />
        <p className="mt-3 text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
          Directing to your workspace…
        </p>
      </div>
    </div>
  );
}
