'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home,
  Briefcase,
  FileText,
  MessageSquare,
  User,
  Menu,
  X,
  LogOut,
  Sun,
  Moon,
  Bell,
  ChevronDown,
  LayoutDashboard,
  Calendar,
  FileBadge,
  Brain,
  Target,
  Wifi,
  Trash2,
  ShieldCheck,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/contexts/ThemeContext';
import CalendarModal from '@/components/Calendar/CalendarModal';
import { useRealtimeUpdates, useRealtimeNotifications, RealtimeEvent, RealtimeEventType } from '@/hooks/useRealtimeUpdates';
import * as api from '@/lib/api';

// Event icons and colors for candidate notifications
const eventIcons: Record<string, React.ReactNode> = {
  new_application: <FileText className="h-3.5 w-3.5" />,
  pipeline_status_changed: <Target className="h-3.5 w-3.5" />,
  new_message: <MessageSquare className="h-3.5 w-3.5" />,
  job_created: <Briefcase className="h-3.5 w-3.5" />,
  candidate_scored: <Target className="h-3.5 w-3.5" />,
  resume_uploaded: <FileText className="h-3.5 w-3.5" />,
  resume_parsed: <FileText className="h-3.5 w-3.5" />,
  interview_analyzed: <MessageSquare className="h-3.5 w-3.5" />,
  report_generated: <FileText className="h-3.5 w-3.5" />,
  job_deleted: <Trash2 className="h-3.5 w-3.5" />,
  connection_established: <Wifi className="h-3.5 w-3.5" />,
  job_alert_match: <Sparkles className="h-3.5 w-3.5" />,
};

const eventColors: Record<string, string> = {
  new_application: 'bg-emerald-600 dark:bg-emerald-500 text-white',
  pipeline_status_changed: 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B]',
  new_message: 'bg-zinc-800 dark:bg-zinc-200 text-white dark:text-[#18181B]',
  job_created: 'bg-zinc-800 dark:bg-zinc-200 text-white dark:text-[#18181B]',
  candidate_scored: 'bg-emerald-600 dark:bg-emerald-500 text-white',
  resume_uploaded: 'bg-zinc-800 dark:bg-zinc-200 text-white dark:text-[#18181B]',
  resume_parsed: 'bg-zinc-800 dark:bg-zinc-200 text-white dark:text-[#18181B]',
  interview_analyzed: 'bg-amber-600 dark:bg-amber-500 text-white',
  report_generated: 'bg-zinc-800 dark:bg-zinc-200 text-white dark:text-[#18181B]',
  job_deleted: 'bg-rose-600 dark:bg-rose-500 text-white',
  connection_established: 'bg-zinc-500 text-white',
  job_alert_match: 'bg-emerald-600 dark:bg-emerald-500 text-white',
};

function formatTimestamp(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  return date.toLocaleTimeString();
}

const navItems = [
  { href: '/candidate', label: 'Home', icon: Home },
  { href: '/candidate/jobs', label: 'Discover Jobs', icon: Briefcase },
  { href: '/candidate/applications', label: 'Applications', icon: FileText },
  { href: '/candidate/resume', label: 'Resume', icon: FileBadge },
  { href: '/candidate/resume/insights', label: 'ATS Panel', icon: Brain },
  { href: '/candidate/dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

export default function CandidateNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    logout,
    primaryAtsScore,
    setPrimaryAtsScore,
    unreadMessagesCount,
    setUnreadMessagesCount,
  } = useStore();
  const { theme, toggleTheme } = useTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showNotificationPanel, setShowNotificationPanel] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Realtime notifications
  const [authToken, setAuthToken] = useState<string | undefined>(undefined);
  const { notifications, addNotification, dismissNotification, clearNotifications, setNotifications } = useRealtimeNotifications();
  const [dbNotificationsLoaded, setDbNotificationsLoaded] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      setAuthToken(token || undefined);
    }
  }, []);

  // Load persisted unread count & live ATS score when signed in
  useEffect(() => {
    if (!user) return;
    api
      .getUnreadCount()
      .then((res) => setUnreadMessagesCount(res?.unread_count || 0))
      .catch(() => {});

    if (primaryAtsScore === null) {
      api
        .getCandidateResumes()
        .then((list) => {
          const primary = list.find((r) => r.is_primary) || list[0];
          return primary?.id ? api.getResumeInsights(primary.id) : null;
        })
        .then((ins) => {
          if (ins && typeof ins.match_score === 'number') {
            setPrimaryAtsScore(
              Math.round((ins.match_score + ins.keyword_coverage + ins.formatting_health) / 3)
            );
          }
        })
        .catch(() => {});
    }
  }, [user, primaryAtsScore, setPrimaryAtsScore, setUnreadMessagesCount]);

  // Close menus on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNotificationPanel(false);
        setShowProfileMenu(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Load persisted notifications from database on mount
  useEffect(() => {
    if (!user || dbNotificationsLoaded) return;
    const loadDbNotifications = async () => {
      try {
        const response = await api.getNotifications();
        if (response.notifications && response.notifications.length > 0) {
          const mapped = response.notifications
            .filter((n: api.NotificationItem) => !n.is_read)
            .map((n: api.NotificationItem) => ({
              id: n.id,
              type: n.type as RealtimeEventType,
              message: n.message,
              timestamp: new Date(n.created_at),
              data: {
                notification_db_id: n.id,
                application_id: n.application_id,
                candidate_name: n.candidate_name,
                job_title: n.job_title,
                job_id: n.job_id,
              },
            }));
          if (mapped.length > 0) {
            setNotifications(mapped);
          }
        }
      } catch (error) {
        console.error('Failed to load notifications:', error);
      }
      setDbNotificationsLoaded(true);
    };
    loadDbNotifications();
  }, [user, dbNotificationsLoaded, setNotifications]);

  // Notification preference filtering
  const eventCategoryMap: Record<string, string> = {
    new_application: 'new_applications',
    pipeline_status_changed: 'new_applications',
    new_message: 'messages',
    job_created: 'job_updates',
    job_deleted: 'job_updates',
    job_alert_match: 'job_updates',
  };

  const handleEvent = useCallback((event: RealtimeEvent) => {
    if (event.type === 'new_message' || event.type === 'messages_read') {
      api
        .getUnreadCount()
        .then((res) => setUnreadMessagesCount(res?.unread_count || 0))
        .catch(() => {});
    }
    if (event.type !== 'connection_established') {
      const category = eventCategoryMap[event.type];
      const prefs = user?.notification_preferences;
      const isMuted = category && prefs && prefs[category] === false;

      if (!isMuted) {
        addNotification(event);
      }
    }
  }, [addNotification, user?.notification_preferences, setUnreadMessagesCount]);

  const { isConnected } = useRealtimeUpdates({
    onEvent: handleEvent,
    token: authToken,
    enabled: !!user
  });

  // Handle scroll effect
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrolled(window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    router.push('/candidate/login');
  };

  const isActive = (href: string) => {
    if (href === '/candidate') {
      return pathname === '/candidate';
    }
    return pathname?.startsWith(href);
  };

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'py-2' : 'py-3'}`}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className={`flex items-center justify-between px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl transition-all duration-300 ${
            scrolled
              ? 'bg-[#FCFBF9]/90 dark:bg-[#1E1E1E]/90 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-[#EBE8E1] dark:border-[#363636]'
              : 'bg-[#FCFBF9]/80 dark:bg-[#1E1E1E]/80 backdrop-blur-md border border-[#EBE8E1]/80 dark:border-[#363636]/70'
          }`}>
            {/* Logo */}
            <Link href="/candidate" className="inline-flex items-center gap-2 sm:gap-2.5 flex-shrink-0 group">
              <div className="w-8 h-8 rounded-lg bg-[#18181B] dark:bg-[#EDEDED] flex items-center justify-center text-white dark:text-[#1E1E1E] shadow-xs transition-transform group-hover:scale-105">
                <Brain className="h-4 w-4" />
              </div>
              <span className="font-bold text-[19px] text-[#18181B] dark:text-[#EDEDED] tracking-tight">
                hireq
              </span>
              <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#EDEAE5] dark:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] border border-[#EBE8E1] dark:border-[#363636]">
                Candidate
              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center">
              <div className="flex items-center bg-[#EDEAE5] dark:bg-[#262626] rounded-full p-1 border border-[#EBE8E1] dark:border-[#363636]/60">
                {navItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`relative px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
                        active
                          ? 'text-white dark:text-[#1E1E1E]'
                          : 'text-[#787570] hover:text-[#1A1915] dark:text-[#9F9F9F] dark:hover:text-[#EDEDED]'
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="candidate-navbar-active"
                          className="absolute inset-0 bg-[#1A1915] dark:bg-[#EDEDED] rounded-full shadow-xs"
                          transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center gap-1 sm:gap-2">
              {user ? (
                <>
              {/* Messages */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push('/candidate/messages')}
                aria-label="Messages"
                className={`relative p-2 rounded-full border transition-all ${
                  pathname === '/candidate/messages'
                    ? 'bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#1E1E1E] border-transparent shadow-xs'
                    : 'border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED]'
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                {unreadMessagesCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-emerald-600 text-white text-[10px] font-mono rounded-full flex items-center justify-center font-bold">
                    {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                  </span>
                )}
              </motion.button>

              {/* Calendar (desktop top bar; mobile menu has it too) */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowCalendar(true)}
                aria-label="Calendar"
                className="hidden sm:inline-flex relative p-2 rounded-full border border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-all"
              >
                <Calendar className="h-4 w-4" />
              </motion.button>

              {/* Notifications */}
              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                  aria-label="Notifications"
                  className="relative p-2 rounded-full border border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-all"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.length > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-[#18181B] dark:bg-[#EDEDED] text-white dark:text-[#1E1E1E] text-[10px] font-mono rounded-full flex items-center justify-center font-bold"
                    >
                      {notifications.length > 9 ? '9+' : notifications.length}
                    </motion.span>
                  )}
                  <span className={`absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                </motion.button>

                {/* Notification Dropdown Panel */}
                <AnimatePresence>
                  {showNotificationPanel && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        aria-hidden="true"
                        onClick={() => setShowNotificationPanel(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-2 w-80 max-h-[420px] bg-[#FCFBF9] dark:bg-[#262626] rounded-2xl shadow-xl border border-[#EBE8E1] dark:border-[#363636] overflow-hidden z-50"
                      >
                      {/* Header */}
                      <div className="px-4 py-3 border-b border-[#EBE8E1] dark:border-[#363636] flex items-center justify-between bg-[#EDEAE5] dark:bg-[#2F2F31]">
                        <div className="flex items-center gap-2">
                          <Bell className="h-3.5 w-3.5 text-[#18181B] dark:text-[#EDEDED]" />
                          <h3 className="font-semibold text-xs text-[#18181B] dark:text-[#EDEDED]">Notifications</h3>
                          <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        </div>
                        <div className="flex items-center gap-2">
                          {notifications.length > 0 && (
                            <button
                              onClick={async () => {
                                try { await api.deleteAllNotifications(); } catch (e) { console.error('Failed to delete all notifications:', e); }
                                clearNotifications();
                              }}
                              className="text-[11px] text-[#787570] hover:text-[#18181B] dark:hover:text-[#EDEDED] transition-colors"
                            >
                              Clear
                            </button>
                          )}
                          <button
                            onClick={() => setShowNotificationPanel(false)}
                            className="p-1 rounded-lg text-[#787570] hover:text-[#18181B] dark:hover:text-[#EDEDED] hover:bg-[#EDEAE5] dark:hover:bg-[#363638] transition-colors"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Notifications List */}
                      <div className="max-h-[320px] overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center text-[#787570] dark:text-[#9F9F9F]">
                            <Bell className="h-6 w-6 mx-auto mb-2 opacity-30" />
                            <p className="text-xs font-medium">No new notifications</p>
                            <p className="text-[11px] text-[#A1A1AA] dark:text-[#707073] mt-0.5">
                              {isConnected ? 'Real-time updates active' : 'Connecting...'}
                            </p>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#EBE8E1]/80 dark:divide-[#363636]/60">
                            {notifications.map((notification) => (
                              <motion.div
                                key={notification.id}
                                initial={{ opacity: 0, x: -6 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="p-3 hover:bg-[#EDEAE5]/60 dark:hover:bg-[#2F2F31] transition-colors"
                              >
                                <div className="flex items-start gap-2.5">
                                  <div className={`p-1.5 rounded-md flex-shrink-0 ${eventColors[notification.type] || 'bg-zinc-700 text-white'}`}>
                                    {eventIcons[notification.type] || <Bell className="h-3 w-3" />}
                                  </div>
                                  <div
                                    className={`flex-1 min-w-0 ${notification.data?.job_id ? 'cursor-pointer group' : ''}`}
                                    onClick={async () => {
                                      if (notification.data?.job_id) {
                                        const dbId = (notification.data?.notification_db_id as string) || notification.id;
                                        try { await api.markNotificationRead(dbId); } catch {}
                                        dismissNotification(notification.id);
                                        setShowNotificationPanel(false);
                                        router.push(`/candidate/jobs/${notification.data.job_id}`);
                                      }
                                    }}
                                  >
                                    <p className="text-xs text-[#18181B] dark:text-[#EDEDED] leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                      {notification.message}
                                    </p>
                                    <p className="text-[10px] text-[#787570] dark:text-[#9F9F9F] mt-0.5 font-mono flex items-center gap-2">
                                      <span>{formatTimestamp(notification.timestamp)}</span>
                                      {Boolean(notification.data?.job_id) && (
                                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold inline-flex items-center gap-0.5">
                                          View Role →
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                  <button
                                    onClick={async () => {
                                      const dbId = (notification.data?.notification_db_id as string) || notification.id;
                                      try { await api.deleteNotification(dbId); } catch (e) { console.error('Failed to delete notification:', e); }
                                      dismissNotification(notification.id);
                                    }}
                                    className="p-1 rounded text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#EDEDED] transition-colors"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        )}
                      </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              {/* Theme Toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="p-2 rounded-full border border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#EDEDED] transition-all"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </motion.button>

              {/* Profile Dropdown (Click + Escape Accessible) */}
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={showProfileMenu}
                  aria-haspopup="menu"
                  onClick={() => {
                    setShowNotificationPanel(false);
                    setShowProfileMenu((prev) => !prev);
                  }}
                  className="flex items-center gap-1.5 sm:gap-2 pl-1 pr-1.5 sm:pr-2.5 py-1 rounded-full border border-[#EBE8E1] dark:border-[#363636] bg-[#FCFBF9]/90 dark:bg-[#262626]/70 hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] transition-all"
                >
                  <div className="w-7 h-7 rounded-full bg-[#18181B] dark:bg-[#EDEDED] text-white dark:text-[#1E1E1E] flex items-center justify-center text-xs font-semibold shadow-xs">
                    {user?.name?.charAt(0).toUpperCase() || 'C'}
                  </div>
                  <span className="hidden sm:block text-xs font-medium text-[#18181B] dark:text-[#EDEDED] max-w-[90px] truncate capitalize">
                    {user?.name?.split(' ')[0] || 'Candidate'}
                  </span>
                  <ChevronDown className={`h-3.5 w-3.5 text-[#787570] dark:text-[#9F9F9F] transition-transform duration-200 ${showProfileMenu ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                <AnimatePresence>
                  {showProfileMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        aria-hidden="true"
                        onClick={() => setShowProfileMenu(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-2 w-72 z-50"
                      >
                        <div className="bg-[#FCFBF9] dark:bg-[#262626] rounded-2xl border border-[#EBE8E1] dark:border-[#363636] shadow-2xl overflow-hidden">
                          {/* Profile Header */}
                          <div className="p-4 border-b border-[#EBE8E1] dark:border-[#363636] bg-[#EDEAE5] dark:bg-[#2F2F31]">
                            <div className="flex items-start gap-3">
                              <div className="relative w-10 h-10 rounded-xl bg-[#18181B] dark:bg-[#363638] border border-[#EBE8E1] dark:border-[#4A4A4D] text-white dark:text-[#EDEDED] flex items-center justify-center text-sm font-semibold font-mono shadow-xs flex-shrink-0">
                                {user?.name?.charAt(0).toUpperCase() || 'C'}
                                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#262626]" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm text-[#18181B] dark:text-[#EDEDED] truncate capitalize">
                                  {user?.name || 'Candidate Account'}
                                </p>
                                <p className="text-xs text-[#787570] dark:text-[#9F9F9F] truncate mt-0.5">
                                  {user?.email || 'Candidate'}
                                </p>
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 mt-2 rounded-full text-[10px] font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-800/40">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  Candidate Workspace
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Mini ATS Health Strip */}
                          <Link
                            href="/candidate/resume/insights"
                            onClick={() => setShowProfileMenu(false)}
                            className="flex items-center justify-between px-4 py-2.5 bg-[#FCFBF9] dark:bg-[#262626] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] border-b border-[#EBE8E1] dark:border-[#363636] transition-colors group/strip"
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded-md bg-[#EDEAE5] dark:bg-[#2F2F31] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
                                <ShieldCheck className="h-3 w-3" />
                              </div>
                              <span className="text-[11px] font-medium text-[#787570] dark:text-[#9F9F9F]">
                                ATS Resume Readiness
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                {primaryAtsScore !== null ? `${primaryAtsScore}%` : '—'}
                              </span>
                              <span className="text-[10px] font-mono text-[#787570] dark:text-[#707073] group-hover/strip:translate-x-0.5 transition-transform">
                                Studio →
                              </span>
                            </div>
                          </Link>

                          {/* Curated Menu Items */}
                          <div className="p-2 space-y-0.5 bg-[#FCFBF9] dark:bg-[#262626]">
                            <Link
                              href="/candidate/profile"
                              onClick={() => setShowProfileMenu(false)}
                              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] transition-colors group/item"
                            >
                              <div className="w-6 h-6 rounded-lg bg-[#EDEAE5] dark:bg-[#2F2F31] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center text-[#787570] dark:text-[#9F9F9F] group-hover/item:text-[#18181B] dark:group-hover/item:text-[#EDEDED] transition-colors">
                                <User className="h-3.5 w-3.5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-[#18181B] dark:text-[#EDEDED]">Profile & Preferences</p>
                                <p className="text-[10px] text-[#787570] dark:text-[#9F9F9F] truncate">Target title, salary & public link</p>
                              </div>
                            </Link>

                            <Link
                              href="/candidate/resume/insights"
                              onClick={() => setShowProfileMenu(false)}
                              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] transition-colors group/item"
                            >
                              <div className="w-6 h-6 rounded-lg bg-[#EDEAE5] dark:bg-[#2F2F31] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center text-[#787570] dark:text-[#9F9F9F] group-hover/item:text-[#18181B] dark:group-hover/item:text-[#EDEDED] transition-colors">
                                <ShieldCheck className="h-3.5 w-3.5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-[#18181B] dark:text-[#EDEDED]">ATS Diagnostic Studio</p>
                                <p className="text-[10px] text-[#787570] dark:text-[#9F9F9F] truncate">Role match & STAR optimizer</p>
                              </div>
                            </Link>

                            <Link
                              href="/candidate/messages"
                              onClick={() => setShowProfileMenu(false)}
                              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] transition-colors group/item"
                            >
                              <div className="w-6 h-6 rounded-lg bg-[#EDEAE5] dark:bg-[#2F2F31] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center text-[#787570] dark:text-[#9F9F9F] group-hover/item:text-[#18181B] dark:group-hover/item:text-[#EDEDED] transition-colors">
                                <MessageSquare className="h-3.5 w-3.5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-[#18181B] dark:text-[#EDEDED]">Direct Messages</p>
                                <p className="text-[10px] text-[#787570] dark:text-[#9F9F9F] truncate">Recruiter outreach & interview chat</p>
                              </div>
                            </Link>

                            <Link
                              href="/candidate/applications"
                              onClick={() => setShowProfileMenu(false)}
                              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] transition-colors group/item"
                            >
                              <div className="w-6 h-6 rounded-lg bg-[#EDEAE5] dark:bg-[#2F2F31] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center text-[#787570] dark:text-[#9F9F9F] group-hover/item:text-[#18181B] dark:group-hover/item:text-[#EDEDED] transition-colors">
                                <Clock className="h-3.5 w-3.5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-[#18181B] dark:text-[#EDEDED]">Application Timeline</p>
                                <p className="text-[10px] text-[#787570] dark:text-[#9F9F9F] truncate">Active stages & submitted files</p>
                              </div>
                            </Link>
                          </div>

                          {/* Logout */}
                          <div className="p-1.5 border-t border-[#EBE8E1] dark:border-[#363636] bg-[#EDEAE5] dark:bg-[#2F2F31]">
                            <button
                              onClick={() => {
                                setShowProfileMenu(false);
                                handleLogout();
                              }}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-[#787570] dark:text-[#9F9F9F] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50/60 dark:hover:bg-rose-950/20 transition-all group/logout"
                            >
                              <div className="flex items-center gap-2.5">
                                <LogOut className="h-3.5 w-3.5 text-[#787570] dark:text-[#9F9F9F] group-hover/logout:text-rose-600 dark:group-hover/logout:text-rose-400 transition-colors" />
                                <span className="font-medium">Sign Out</span>
                              </div>
                              <span className="text-[10px] font-mono opacity-0 group-hover/logout:opacity-100 transition-opacity text-rose-500">
                                End Session
                              </span>
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
                </>
              ) : (
                <>
                  {/* Theme Toggle for guests */}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={toggleTheme}
                    aria-label="Toggle theme"
                    className="p-2 rounded-full border border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#EDEDED] transition-all"
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                  </motion.button>
                  <Link
                    href={`/candidate/login?redirect=${encodeURIComponent(pathname || '/candidate/jobs')}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#1E1E1E] hover:opacity-90 transition-opacity shadow-xs"
                  >
                    Sign In
                  </Link>
                </>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                className="lg:hidden p-2 rounded-full border border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] transition-colors"
              >
                {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 lg:hidden"
            />

            {/* Mobile Menu */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="fixed top-20 left-4 right-4 bg-[#FCFBF9] dark:bg-[#262626] rounded-2xl shadow-xl border border-[#EBE8E1] dark:border-[#363636] z-50 lg:hidden overflow-hidden"
            >
              <div className="p-3 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#18181B] dark:bg-[#EDEDED] text-white dark:text-[#1E1E1E]'
                          : 'text-[#787570] dark:text-[#9F9F9F] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>

              <div className="p-3 border-t border-[#EBE8E1] dark:border-[#363636] space-y-1">
                {user ? (
                  <>
                <Link
                  href="/candidate/messages"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#787570] dark:text-[#9F9F9F] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <MessageSquare className="h-4 w-4" />
                    <span>Messages</span>
                  </span>
                  {unreadMessagesCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-mono font-bold">
                      {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setShowCalendar(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#787570] dark:text-[#9F9F9F] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] transition-colors"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Interview Calendar</span>
                </button>
                <Link
                  href="/candidate/profile"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#787570] dark:text-[#9F9F9F] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] transition-colors"
                >
                  <User className="h-4 w-4" />
                  <span>Profile</span>
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
                  </>
                ) : (
                  <Link
                    href={`/candidate/login?redirect=${encodeURIComponent(pathname || '/candidate/jobs')}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-center px-3.5 py-2.5 rounded-xl text-sm font-medium bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#1E1E1E]"
                  >
                    Sign In to HireQ
                  </Link>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Spacer for fixed navbar */}
      <div className="h-20" />

      {/* Calendar Modal */}
      <CalendarModal
        isOpen={showCalendar}
        onClose={() => setShowCalendar(false)}
        variant="candidate"
      />
    </>
  );
}
