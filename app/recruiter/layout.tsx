'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useStore } from '@/store/useStore';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

export default function RecruiterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isHydrated } = useStore();
  const [isChecking, setIsChecking] = useState(true);

  const isLoginPage = pathname === '/recruiter/login' || pathname === '/login';

  useEffect(() => {
    if (!isHydrated) return;

    if (isLoginPage) {
      if (isAuthenticated && (user?.role === 'hr_manager' || user?.role === 'admin')) {
        router.push('/recruiter/dashboard');
        return;
      }
      setIsChecking(false);
      return;
    }

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    // Role safety: if user is a candidate, redirect to candidate portal
    if (user && user.role === 'candidate') {
      router.replace('/candidate/dashboard');
      return;
    }

    // If still awaiting user data, hold
    if (!user) {
      return;
    }

    setIsChecking(false);
  }, [isAuthenticated, user, router, pathname, isHydrated, isLoginPage]);

  if (!isHydrated || (isChecking && !isLoginPage)) {
    return (
      <div className="recruiter-portal min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#18181B] dark:border-[#EDEDED] mx-auto" />
          <p className="mt-3 text-xs font-mono uppercase tracking-wider text-[#787570] dark:text-[#9F9F9F]">
            Loading Recruiter Workspace…
          </p>
        </div>
      </div>
    );
  }

  if (isLoginPage) {
    return (
      <div className="recruiter-portal min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E]">
        {children}
      </div>
    );
  }

  return (
    <div className="recruiter-portal min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E]">
      {children}
    </div>
  );
}
