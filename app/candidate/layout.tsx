'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useStore } from '@/store/useStore';
import CandidateNavbar from '@/components/candidate/CandidateNavbar';
import CandidateFooter from '@/components/candidate/CandidateFooter';
import CandidateChatBot from '@/components/candidate/CandidateChatBot';

export default function CandidateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isHydrated } = useStore();
  const [isChecking, setIsChecking] = useState(true);

  // Login page and external job browsing routes don't require auth
  const isLoginPage = pathname === '/candidate/login';
  const isPublicJobsPage = pathname === '/candidate/jobs' || pathname.startsWith('/candidate/jobs/');

  useEffect(() => {
    // Wait for store to hydrate
    if (!isHydrated) return;

    // Login page is always accessible
    if (isLoginPage) {
      // If already authenticated as candidate, redirect to home
      if (isAuthenticated && user?.role === 'candidate') {
        router.push('/candidate');
        return;
      }
      setIsChecking(false);
      return;
    }

    // Guests can browse external jobs and view external job descriptions
    if (!isAuthenticated && isPublicJobsPage) {
      setIsChecking(false);
      return;
    }

    // For other pages, require authentication
    if (!isAuthenticated) {
      router.push('/candidate/login');
      return;
    }

    // If authenticated user is explicitly HR/Admin, redirect to their recruiter portal
    if (user && user.role !== 'candidate') {
      router.push('/recruiter/dashboard');
      return;
    }

    // If authenticated but user identity is not yet available, keep checking
    if (!user) {
      return;
    }

    setIsChecking(false);
  }, [isAuthenticated, user, router, pathname, isHydrated, isLoginPage, isPublicJobsPage]);

  // Show lightweight structural shell while checking auth to prevent flicker
  if (!isHydrated || (isChecking && !isLoginPage)) {
    return (
      <div className="candidate-portal min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-6">
          <div className="h-14 rounded-2xl bg-[#FCFBF9] dark:bg-[#262626] border border-[#EBE8E1] dark:border-[#363636]" />
          <div className="h-44 rounded-3xl bg-white dark:bg-[#262626] border border-[#E5E7EB] dark:border-[#363636]" />
        </div>
      </div>
    );
  }

  // Render login page without navbar/footer
  if (isLoginPage) {
    return (
      <div className="candidate-portal min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E]">
        {children}
      </div>
    );
  }

  return (
    <div className="candidate-portal min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] flex flex-col">
      <CandidateNavbar />
      <main className="flex-1">
        {children}
      </main>
      <CandidateFooter />
      {isAuthenticated && user ? <CandidateChatBot /> : null}
    </div>
  );
}
