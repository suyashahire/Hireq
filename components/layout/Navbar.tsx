'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, Brain, LogOut, User, Settings, Shield, ChevronDown, Sparkles, Bell, FileText, Target, Briefcase, MessageSquare, Trash2, Wifi, Calendar, UserPlus, Check, XCircle } from 'lucide-react';
import { useState, useEffect, useCallback, useRef } from 'react';
import CalendarModal from '@/components/Calendar/CalendarModal';
import { motion, AnimatePresence } from 'motion/react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { useStore } from '@/store/useStore';
import * as api from '@/lib/api';
import { useRealtimeUpdates, useRealtimeNotifications, RealtimeEvent, RealtimeEventType } from '@/hooks/useRealtimeUpdates';

// Event icons and colors for notifications
const eventIcons: Record<RealtimeEventType, React.ReactNode> = {
  resume_uploaded: <FileText className="h-3.5 w-3.5" />,
  resume_parsed: <FileText className="h-3.5 w-3.5" />,
  candidate_scored: <Target className="h-3.5 w-3.5" />,
  pipeline_status_changed: <Target className="h-3.5 w-3.5" />,
  interview_analyzed: <MessageSquare className="h-3.5 w-3.5" />,
  report_generated: <FileText className="h-3.5 w-3.5" />,
  job_created: <Briefcase className="h-3.5 w-3.5" />,
  job_deleted: <Trash2 className="h-3.5 w-3.5" />,
  new_application: <UserPlus className="h-3.5 w-3.5" />,
  new_message: <MessageSquare className="h-3.5 w-3.5" />,
  application_status_changed: <Target className="h-3.5 w-3.5" />,
  typing_started: <MessageSquare className="h-3.5 w-3.5" />,
  typing_stopped: <MessageSquare className="h-3.5 w-3.5" />,
  messages_read: <MessageSquare className="h-3.5 w-3.5" />,
  connection_established: <Wifi className="h-3.5 w-3.5" />,
};

const eventColors: Record<RealtimeEventType, string> = {
  resume_uploaded: 'bg-blue-500',
  resume_parsed: 'bg-blue-500',
  candidate_scored: 'bg-emerald-500',
  pipeline_status_changed: 'bg-purple-500',
  interview_analyzed: 'bg-amber-500',
  report_generated: 'bg-indigo-500',
  job_created: 'bg-teal-500',
  job_deleted: 'bg-red-500',
  new_application: 'bg-emerald-500',
  new_message: 'bg-violet-500',
  application_status_changed: 'bg-orange-500',
  typing_started: 'bg-gray-400',
  typing_stopped: 'bg-gray-400',
  messages_read: 'bg-gray-400',
  connection_established: 'bg-gray-500',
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

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showNotificationPanel, setShowNotificationPanel] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [processingApproval, setProcessingApproval] = useState<string | null>(null);
  const { user, isAuthenticated, logout, useRealApi, bumpResultsVersion } = useStore();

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

  // Load persisted notifications from database on mount
  useEffect(() => {
    if (!isAuthenticated || dbNotificationsLoaded) return;
    const loadDbNotifications = async () => {
      try {
        const response = await api.getNotifications();
        if (response.notifications && response.notifications.length > 0) {
          const mapped = response.notifications
            .filter((n: api.NotificationItem) => !n.is_read)
            .map((n: api.NotificationItem) => ({
              id: n.id,
              type: (n.type === 'application_approval_required' ? 'new_application' : n.type) as RealtimeEventType,
              message: n.message,
              timestamp: new Date(n.created_at),
              data: {
                requires_approval: n.type === 'application_approval_required',
                application_id: n.application_id,
                candidate_name: n.candidate_name,
                job_title: n.job_title,
                job_id: n.job_id,
                notification_db_id: n.id,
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
  }, [isAuthenticated, dbNotificationsLoaded, setNotifications]);

  // Handle application approval
  const handleApproveApplication = async (applicationId: string, notificationId: string, dbId?: string) => {
    try {
      setProcessingApproval(applicationId);
      await api.approveApplication(applicationId);
      dismissNotification(notificationId);
      // Delete notification from DB using the actual DB ID
      const idToDelete = dbId || notificationId;
      try { await api.deleteNotification(idToDelete); } catch { }
      // Trigger results page refresh
      bumpResultsVersion();
    } catch (error) {
      console.error('Failed to approve application:', error);
      alert(error instanceof Error ? error.message : 'Failed to approve application');
    } finally {
      setProcessingApproval(null);
    }
  };

  // Handle application rejection
  const handleRejectApplication = async (applicationId: string, notificationId: string, dbId?: string) => {
    try {
      setProcessingApproval(applicationId);
      await api.rejectApplication(applicationId);
      dismissNotification(notificationId);
      // Delete notification from DB using the actual DB ID
      const idToDelete = dbId || notificationId;
      try { await api.deleteNotification(idToDelete); } catch { }
      // Trigger results page refresh
      bumpResultsVersion();
    } catch (error) {
      console.error('Failed to reject application:', error);
      alert(error instanceof Error ? error.message : 'Failed to reject application');
    } finally {
      setProcessingApproval(null);
    }
  };

  // Map WebSocket event types to notification preference categories
  const eventCategoryMap: Record<string, string> = {
    resume_uploaded: 'resume_uploads',
    candidate_scored: 'candidate_scoring',
    new_application: 'new_applications',
    new_message: 'messages',
    job_created: 'job_updates',
    job_deleted: 'job_updates',
    interview_analyzed: 'interviews',
  };

  const handleEvent = useCallback((event: RealtimeEvent) => {
    if (event.type !== 'connection_established') {
      // Check notification preferences before showing notification
      const category = eventCategoryMap[event.type];
      const prefs = user?.notification_preferences;
      const isMuted = category && prefs && prefs[category] === false;

      if (!isMuted) {
        addNotification(event);
      }

      // Always refresh results data regardless of notification preference
      if (event.type === 'candidate_scored') {
        bumpResultsVersion();
      }
    }
  }, [addNotification, bumpResultsVersion, user?.notification_preferences]);

  const { isConnected } = useRealtimeUpdates({
    onEvent: handleEvent,
    token: authToken,
    enabled: isAuthenticated
  });

  // Handle scroll effect with throttling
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

  // Base nav items for all users
  const baseNavItems = [
    { name: 'Home', path: '/home' },
    { name: 'Upload', path: '/upload-resume' },
    { name: 'Jobs', path: '/jobs' },
    { name: 'Results', path: '/results' },
    { name: 'Interviews', path: '/interview-analyzer' },
    { name: 'Dashboard', path: '/recruiter/dashboard' },
  ];

  // Add role-specific items
  const getNavItems = () => {
    let items = [...baseNavItems];

    // Add Admin for admin users
    if (user?.role === 'admin') {
      items.push({ name: 'Admin', path: '/admin' });
    }

    return items;
  };

  const navItems = getNavItems();

  const handleLogout = async () => {
    if (useRealApi) {
      try {
        await api.logout();
      } catch (error) {
        console.error('API logout error:', error);
      }
    }
    logout();
    router.push('/login');
  };

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
        ? 'py-2'
        : 'py-3'
        }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`flex items-center justify-between px-3.5 sm:px-4 py-2.5 rounded-2xl transition-all duration-300 ${scrolled
            ? 'bg-white/90 dark:bg-[#0C0D12]/90 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-[#E5E7EB] dark:border-[#27272A]'
            : 'bg-white/75 dark:bg-[#0C0D12]/75 backdrop-blur-md border border-[#E5E7EB]/70 dark:border-[#27272A]/70'
            }`}>
            {/* Logo */}
            <Link href="/home" className="inline-flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-[#18181B] dark:bg-white flex items-center justify-center text-white dark:text-[#18181B] shadow-xs transition-transform group-hover:scale-105">
                <Brain className="h-4 w-4" />
              </div>
              <span className="font-bold text-[19px] text-[#18181B] dark:text-white tracking-tight">
                hireq
              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center">
              <div className="flex items-center gap-0.5 bg-[#EDEAE5] dark:bg-[#262626] rounded-full p-1 border border-[#EBE8E1] dark:border-[#363636]">
                {navItems.map((item) => {
                  const isActive = pathname === item.path || (item.path !== '/home' && pathname?.startsWith(item.path));
                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      className={`relative px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors ${isActive
                        ? 'text-white dark:text-[#1E1E1E]'
                        : 'text-[#787570] hover:text-[#1A1915] dark:text-[#9F9F9F] dark:hover:text-[#EDEDED]'
                        }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="navbar-active"
                          className="absolute inset-0 bg-[#18181B] dark:bg-[#EDEDED] rounded-full shadow-xs"
                          transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                        />
                      )}
                      <span className="relative z-10">{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Messages - only show when authenticated & HR/admin */}
              {isAuthenticated && (user?.role === 'hr_manager' || user?.role === 'admin') && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => router.push('/messages')}
                  aria-label="Messages"
                  className={`relative p-2 rounded-full border transition-all ${pathname === '/messages'
                      ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] border-transparent shadow-xs'
                      : 'border-transparent hover:border-[#E5E7EB] dark:hover:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                    }`}
                >
                  <MessageSquare className="h-4 w-4" />
                </motion.button>
              )}

              {/* Calendar - only show when authenticated */}
              {isAuthenticated && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowCalendar(true)}
                  aria-label="Calendar"
                  className="relative p-2 rounded-full border border-transparent hover:border-[#E5E7EB] dark:hover:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white transition-all"
                >
                  <Calendar className="h-4 w-4" />
                </motion.button>
              )}

              {/* Notification Bell - only show when authenticated */}
              {isAuthenticated && (
                <div className="relative">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                    aria-label="Notifications"
                    className="relative p-2 rounded-full border border-transparent hover:border-[#E5E7EB] dark:hover:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white transition-all"
                  >
                    <Bell className="h-4 w-4" />
                    {notifications.length > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-[#EF4444] text-white text-[9.5px] font-mono font-bold rounded-full flex items-center justify-center shadow-xs"
                      >
                        {notifications.length > 9 ? '9+' : notifications.length}
                      </motion.span>
                    )}
                    {/* Connection status dot */}
                    <span className={`absolute bottom-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-400'}`} />
                  </motion.button>

                  {/* Notification Dropdown Panel */}
                  <AnimatePresence>
                    {showNotificationPanel && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.96 }}
                        className="absolute right-0 top-full mt-2 w-80 max-h-[420px] bg-white dark:bg-[#12131A] rounded-2xl shadow-xl border border-[#E5E7EB] dark:border-[#27272A] overflow-hidden z-50"
                      >
                        {/* Header */}
                        <div className="p-3.5 border-b border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between bg-[#F8F9FD] dark:bg-[#18181B]/50">
                          <div className="flex items-center gap-2">
                            <Bell className="h-3.5 w-3.5 text-[#18181B] dark:text-white" />
                            <h3 className="font-semibold text-xs text-[#18181B] dark:text-white">Notifications</h3>
                            <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          </div>
                          <div className="flex items-center gap-2">
                            {notifications.length > 0 && (
                              <button
                                onClick={async () => {
                                  // Delete all from DB, then clear local state
                                  try { await api.deleteAllNotifications(); } catch (e) { console.error('Failed to delete all notifications:', e); }
                                  clearNotifications();
                                }}
                                className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                              >
                                Clear
                              </button>
                            )}
                            <button
                              onClick={() => setShowNotificationPanel(false)}
                              aria-label="Close notifications"
                              className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                              <X className="h-4 w-4 text-gray-500" />
                            </button>
                          </div>
                        </div>

                        {/* Notifications List */}
                        <div className="max-h-[320px] overflow-y-auto">
                          {notifications.length === 0 ? (
                            <div className="p-6 text-center text-gray-500 dark:text-gray-400">
                              <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                              <p className="text-sm">No notifications</p>
                              <p className="text-xs text-gray-400 mt-1">
                                {isConnected ? 'Live updates enabled' : 'Connecting...'}
                              </p>
                            </div>
                          ) : (
                            <div className="divide-y divide-gray-100 dark:divide-gray-800">
                              {notifications.map((notification) => {
                                const requiresApproval = notification.type === 'new_application' &&
                                  notification.data?.requires_approval === true;
                                const applicationId = notification.data?.application_id as string | undefined;
                                const isProcessing = processingApproval === applicationId;

                                return (
                                  <motion.div
                                    key={notification.id}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="p-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                                  >
                                    <div className="flex items-start gap-3">
                                      <div className={`p-1.5 rounded-lg ${eventColors[notification.type]} text-white`}>
                                        {eventIcons[notification.type]}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm text-gray-900 dark:text-white">
                                          {notification.message}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                          {formatTimestamp(notification.timestamp)}
                                        </p>

                                        {/* Approval Buttons */}
                                        {requiresApproval && applicationId && (
                                          <div className="flex items-center gap-2 mt-2">
                                            <button
                                              onClick={() => handleApproveApplication(applicationId, notification.id, notification.data?.notification_db_id as string | undefined)}
                                              disabled={isProcessing}
                                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-emerald-500 hover:bg-emerald-600 rounded-lg transition-colors disabled:opacity-50"
                                            >
                                              {isProcessing ? (
                                                <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                              ) : (
                                                <Check className="h-3 w-3" />
                                              )}
                                              Approve
                                            </button>
                                            <button
                                              onClick={() => handleRejectApplication(applicationId, notification.id, notification.data?.notification_db_id as string | undefined)}
                                              disabled={isProcessing}
                                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors disabled:opacity-50"
                                            >
                                              <XCircle className="h-3 w-3" />
                                              Reject
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                      <button
                                        onClick={async () => {
                                          // Delete from DB then dismiss from UI
                                          const dbId = (notification.data?.notification_db_id as string) || notification.id;
                                          try { await api.deleteNotification(dbId); } catch (e) { console.error('Failed to delete notification:', e); }
                                          dismissNotification(notification.id);
                                        }}
                                        aria-label="Dismiss notification"
                                        className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                                      >
                                        <X className="h-3 w-3 text-gray-400" />
                                      </button>
                                    </div>
                                  </motion.div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Theme Toggle */}
              <ThemeToggle />

              {/* User Section */}
              {isAuthenticated && user ? (
                <div className="relative group">
                  <button className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors">
                    <div className="w-6 h-6 rounded-full bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center text-[11px] font-semibold">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="hidden sm:block text-xs font-medium text-[#18181B] dark:text-white max-w-[100px] truncate">
                      {user.name.split(' ')[0]}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#71717A] group-hover:rotate-180 transition-transform duration-200" />
                  </button>

                  {/* Dropdown */}
                  <div className="absolute right-0 top-full mt-2 w-72 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform group-hover:translate-y-0 translate-y-2 z-50">
                    <div className="bg-white dark:bg-[#12131A] rounded-2xl shadow-xl border border-[#E5E7EB] dark:border-[#27272A] overflow-hidden">
                      {/* Profile Header */}
                      <div className="p-4 bg-[#F8F9FD] dark:bg-[#18181B]/50 border-b border-[#E5E7EB] dark:border-[#27272A]">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center font-semibold text-sm shadow-xs">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-xs text-[#18181B] dark:text-white truncate">{user.name}</p>
                            <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">{user.email}</p>
                            <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#EFF4FF] text-[#3559E0] text-[9.5px] font-medium font-mono">
                              {user.role === 'admin' ? 'Administrator' : 'Recruiter'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Menu Items */}
                      <div className="p-1.5 space-y-0.5">
                        <Link
                          href="/profile"
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[#27272A] dark:text-[#E4E4E7] hover:bg-[#F4F4F5] dark:hover:bg-[#1F2028] transition-colors"
                        >
                          <User className="h-4 w-4 text-[#71717A]" />
                          <div>
                            <p className="text-xs font-medium">My Profile</p>
                            <p className="text-[11px] text-[#A1A1AA]">Profile information & company</p>
                          </div>
                        </Link>
                        <Link
                          href="/profile?tab=security"
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[#27272A] dark:text-[#E4E4E7] hover:bg-[#F4F4F5] dark:hover:bg-[#1F2028] transition-colors"
                        >
                          <Shield className="h-4 w-4 text-[#71717A]" />
                          <div>
                            <p className="text-xs font-medium">Security</p>
                            <p className="text-[11px] text-[#A1A1AA]">Password & credentials</p>
                          </div>
                        </Link>
                        <Link
                          href="/profile?tab=preferences"
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[#27272A] dark:text-[#E4E4E7] hover:bg-[#F4F4F5] dark:hover:bg-[#1F2028] transition-colors"
                        >
                          <Settings className="h-4 w-4 text-[#71717A]" />
                          <div>
                            <p className="text-xs font-medium">Preferences</p>
                            <p className="text-[11px] text-[#A1A1AA]">Notification settings</p>
                          </div>
                        </Link>
                      </div>

                      {/* Logout */}
                      <div className="p-1.5 border-t border-[#E5E7EB] dark:border-[#27272A]">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#451A1A]/30 transition-colors"
                        >
                          <LogOut className="h-4 w-4" />
                          <div className="text-left">
                            <p className="text-xs font-medium">Sign Out</p>
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                pathname !== '/login' && (
                  <Link href="/login">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="px-4 py-2 bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-full text-xs font-medium shadow-xs hover:bg-[#27272A] dark:hover:bg-[#F4F4F5] transition-all"
                    >
                      Sign In
                    </motion.button>
                  </Link>
                )
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                className="lg:hidden p-2 rounded-full border border-[#E5E7EB] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-white transition-colors"
              >
                {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm z-40 lg:hidden"
            />

            {/* Mobile Menu */}
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.2 }}
              className="fixed top-20 left-4 right-4 bg-white dark:bg-[#12131A] rounded-2xl shadow-xl border border-[#E5E7EB] dark:border-[#27272A] z-50 lg:hidden overflow-hidden"
            >
              <div className="p-3 space-y-1">
                {navItems.map((item, index) => {
                  const isActive = pathname === item.path || (item.path !== '/home' && pathname?.startsWith(item.path));
                  return (
                    <motion.div
                      key={item.path}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.04 }}
                    >
                      <Link
                        href={item.path}
                        onClick={() => setIsMenuOpen(false)}
                        className={`block px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive
                          ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] shadow-xs'
                          : 'text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#1F2028]'
                          }`}
                      >
                        {item.name}
                      </Link>
                    </motion.div>
                  );
                })}
              </div>

              {isAuthenticated && user && (
                <div className="p-3 border-t border-[#E5E7EB] dark:border-[#27272A]">
                  {(user.role === 'hr_manager' || user.role === 'admin') && (
                    <Link
                      href="/messages"
                      onClick={() => setIsMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-colors mb-1 ${pathname === '/messages'
                          ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                          : 'text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#1F2028]'
                        }`}
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span className="text-sm font-medium">Messages</span>
                    </Link>
                  )}
                  <Link
                    href="/profile"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-[#F4F4F5] dark:hover:bg-[#1F2028] transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center font-semibold text-xs">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#18181B] dark:text-white">{user.name}</p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">View Profile</p>
                    </div>
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMenuOpen(false);
                    }}
                    className="w-full mt-2 flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-medium text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#451A1A]/30 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}

              {!isAuthenticated && pathname !== '/login' && (
                <div className="p-3 border-t border-[#E5E7EB] dark:border-[#27272A]">
                  <Link
                    href="/login"
                    onClick={() => setIsMenuOpen(false)}
                    className="block w-full py-2.5 text-center bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-xl text-xs font-medium shadow-xs"
                  >
                    Sign In
                  </Link>
                </div>
              )}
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
        variant="hr"
      />
    </>
  );
}
