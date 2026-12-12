'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'motion/react';
import { 
  Shield, 
  Users, 
  Settings, 
  LogOut,
  Menu,
  X,
  ChevronRight,
  Home,
  UserCheck,
  Bell,
  Moon,
  Sun
} from 'lucide-react';
import { useStore } from '@/store/useStore';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isHydrated, logout } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setIsDarkMode(isDark);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    
    if (user?.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
  }, [isAuthenticated, user, isHydrated, router]);

  const toggleDarkMode = () => {
    document.documentElement.classList.toggle('dark');
    setIsDarkMode(!isDarkMode);
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const navItems = [
    { href: '/admin', icon: Home, label: 'Dashboard' },
    { href: '/admin/users', icon: Users, label: 'User Directory' },
    { href: '/admin/users?filter=pending', icon: UserCheck, label: 'Pending Approvals' },
  ];

  const isActive = (href: string) => {
    if (href === '/admin') {
      return pathname === '/admin';
    }
    return pathname.startsWith(href.split('?')[0]);
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12]">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 z-50 h-full w-60 bg-white dark:bg-[#12131A] border-r border-[#E5E7EB] dark:border-[#27272A] transform transition-transform duration-200 lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-[#E5E7EB] dark:border-[#27272A]">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-xl flex items-center justify-center shadow-xs">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-[#18181B] dark:text-white block">HireQ</span>
              <span className="text-[10px] font-mono text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider block">Admin Console</span>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] rounded-lg text-[#71717A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                isActive(item.href)
                  ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] shadow-xs'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] hover:text-[#18181B] dark:hover:text-white'
              }`}
              onClick={() => setSidebarOpen(false)}
            >
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
              {isActive(item.href) && (
                <ChevronRight className="h-3.5 w-3.5 ml-auto opacity-70" />
              )}
            </Link>
          ))}
        </nav>

        {/* User Info & Sign Out */}
        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-[#E5E7EB] dark:border-[#27272A]">
          <div className="flex items-center gap-2.5 p-2.5 bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl border border-[#E5E7EB]/60 dark:border-[#27272A] mb-2">
            <div className="w-8 h-8 bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate">
                {user?.name}
              </p>
              <p className="text-[10px] font-mono text-[#71717A] dark:text-[#A1A1AA] truncate">
                Administrator
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:ml-60">
        {/* Top Header */}
        <header className="h-16 bg-white dark:bg-[#12131A] border-b border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between px-5 lg:px-8">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] rounded-xl text-[#71717A]"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex-1 lg:flex-none">
            <h1 className="text-sm font-semibold text-[#18181B] dark:text-white lg:hidden">
              Admin Panel
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleDarkMode}
              className="p-2 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] rounded-xl text-[#71717A] dark:text-[#A1A1AA] transition-colors"
              title="Toggle theme"
            >
              {isDarkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <Link
              href="/dashboard"
              className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
            >
              Recruiter View
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-5 lg:p-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
