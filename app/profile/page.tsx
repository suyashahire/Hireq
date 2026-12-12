'use client';

import { useState, useEffect, Suspense, ComponentType, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  User, Mail, Lock, Bell, Moon, Sun, Shield, Trash2,
  Download, LogOut, Save, Eye, EyeOff, Check, AlertCircle,
  FileText, Briefcase, Clock, ChevronRight, KeyRound,
  Activity, Palette, Smartphone, Globe, History, Zap,
  CheckCircle2, XCircle, AlertTriangle, Building,
  Users, MessageSquare, Upload, BellRing
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/contexts/ThemeContext';
import * as api from '@/lib/api';
import { useDebounceCallback } from '@/hooks/useDebounce';

/* ─── reusable toggle ─── */
function Toggle({ enabled, onChange }: { enabled: boolean; onChange: () => void; accentColor?: string }) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
        enabled ? 'bg-[#18181B] dark:bg-white' : 'bg-[#E5E7EB] dark:bg-[#27272A]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[#18181B] shadow-sm ring-0 transition duration-200 ease-in-out ${
          enabled ? 'translate-x-5 !bg-white dark:!bg-[#18181B]' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

/* ─── password strength ─── */
function PasswordStrength({ password }: { password: string }) {
  const getStrength = () => {
    if (!password) return { score: 0, label: '', color: '' };
    let s = 0;
    if (password.length >= 12) s++;
    if (password.length >= 16) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/\d/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    if (s <= 1) return { score: 20, label: 'Weak', color: 'bg-rose-500' };
    if (s <= 2) return { score: 40, label: 'Fair', color: 'bg-amber-500' };
    if (s <= 3) return { score: 60, label: 'Good', color: 'bg-amber-600' };
    if (s <= 4) return { score: 80, label: 'Strong', color: 'bg-emerald-600' };
    return { score: 100, label: 'Excellent', color: 'bg-emerald-600' };
  };
  const { score, label, color } = getStrength();
  if (!password) return null;
  return (
    <div className="mt-2 space-y-1">
      <div className="h-1 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${score}%` }} className={`h-full rounded-full ${color}`} transition={{ duration: 0.3 }} />
      </div>
      <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">{label}</p>
    </div>
  );
}

/* ─── card wrapper ─── */
function GlassCard({ children, className = '', danger = false }: { children: React.ReactNode; className?: string; danger?: boolean }) {
  return (
    <div
      className={`rounded-2xl border p-6 transition-all ${
        danger
          ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200/60 dark:border-rose-900/40'
          : 'bg-white dark:bg-[#12131A] border-[#E5E7EB] dark:border-[#27272A] shadow-xs'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* ─── section heading ─── */
function SectionHeading({ icon: Icon, title, subtitle }: { icon: ComponentType<{ className?: string }>; title: string; subtitle?: string; iconColor?: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="w-9 h-9 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <h2 className="text-sm font-bold text-[#18181B] dark:text-white tracking-tight">{title}</h2>
        {subtitle && <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

/* ─── form input ─── */
function GlassInput({ icon: Icon, label, disabled = false, ...props }: { icon: ComponentType<{ className?: string }>; label: string; disabled?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">{label}</label>
      <div className="relative group">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA] group-focus-within:text-[#18181B] dark:group-focus-within:text-white transition-colors" />
        <input
          {...props}
          disabled={disabled}
          className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs font-medium transition-all ${
            disabled
              ? 'border-[#E5E7EB] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#1C1D26] text-[#A1A1AA] cursor-not-allowed'
              : 'border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white'
          }`}
        />
      </div>
    </div>
  );
}

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, logout, setUser, resumes, useRealApi } = useStore();
  const { theme, toggleTheme } = useTheme();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [company, setCompany] = useState(user?.company || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Notification preferences — default all ON
  const defaultNotifPrefs: Record<string, boolean> = {
    resume_uploads: true,
    candidate_scoring: true,
    new_applications: true,
    messages: true,
    job_updates: true,
    interviews: true,
  };
  const [notifPrefs, setNotifPrefs] = useState<Record<string, boolean>>(
    () => ({ ...defaultNotifPrefs, ...(user?.notification_preferences || {}) })
  );
  const [savingNotifPrefs, setSavingNotifPrefs] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: string; message: string } | null>(null);

  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['profile', 'notifications', 'security', 'preferences', 'activity'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (user) { setName(user.name); setEmail(user.email); setCompany(user.company || ''); }
  }, [user]);

  const showMsg = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleUpdateProfile = useDebounceCallback(async () => {
    if (!name.trim()) { showMsg('error', 'Name cannot be empty'); return; }
    if (!email.trim() || !email.includes('@')) { showMsg('error', 'Please enter a valid email'); return; }
    setSaving(true);
    try {
      if (useRealApi) await api.updateProfile({ name, email, company: company || undefined });
      setUser({ ...user!, name, email, company: company || undefined });
      showMsg('success', 'Profile updated successfully');
    } catch { showMsg('error', 'Failed to update profile'); }
    finally { setSaving(false); }
  });

  const handleChangePassword = useDebounceCallback(async () => {
    if (!currentPassword) { showMsg('error', 'Please enter your current password'); return; }
    if (newPassword.length < 12) { showMsg('error', 'New password must be at least 12 characters'); return; }
    if (newPassword !== confirmPassword) { showMsg('error', 'Passwords do not match'); return; }
    setSaving(true);
    try {
      if (useRealApi) await api.changePassword(currentPassword, newPassword);
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      showMsg('success', 'Password changed successfully');
    } catch { showMsg('error', 'Failed to change password. Check your current password.'); }
    finally { setSaving(false); }
  });

  const handleExportData = async () => {
    try {
      const data = { profile: { name: user?.name, email: user?.email }, resumes, exportedAt: new Date().toISOString() };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url;
      a.download = `hireq-data-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click(); URL.revokeObjectURL(url);
      showMsg('success', 'Data exported successfully');
    } catch { showMsg('error', 'Failed to export data'); }
  };

  const handleDeleteAccount = useDebounceCallback(async () => {
    if (!deletePassword) { showMsg('error', 'Please enter your password to confirm deletion'); return; }
    try {
      if (useRealApi) await api.deleteAccount(deletePassword);
      logout(); router.push('/login');
    } catch { showMsg('error', 'Failed to delete account. Check your password.'); }
  });

  const handleLogout = async () => {
    if (useRealApi) { try { await api.logout(); } catch (e) { console.error('Logout error:', e); } }
    logout(); router.push('/login');
  };

  if (!isAuthenticated || !user) return null;

  const tabs = [
    { id: 'profile', name: 'Profile Information', icon: User },
    { id: 'notifications', name: 'Notification Preferences', icon: BellRing },
    { id: 'security', name: 'Security & Access', icon: Shield },
    { id: 'preferences', name: 'Workspace Preferences', icon: Palette },
    { id: 'activity', name: 'Activity Log', icon: Activity },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] text-[#18181B] dark:text-white py-10 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ── Header ── */}
        <div className="mb-8 pb-6 border-b border-[#E5E7EB] dark:border-[#27272A]">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-white">
            Account Settings
          </h1>
          <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#A1A1AA] mt-1">
            Manage personal credentials, notification channels, security policies, and workspace activity.
          </p>
        </div>

        {/* ── Toast ── */}
        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className={`mb-6 p-4 rounded-xl border flex items-center gap-3 text-xs font-medium ${
                message.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/60 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200/60 dark:border-rose-900/40 text-rose-800 dark:text-rose-300'
              }`}
            >
              {message.type === 'success' ? <CheckCircle2 className="h-4 w-4 flex-shrink-0" /> : <XCircle className="h-4 w-4 flex-shrink-0" />}
              <span>{message.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-col lg:flex-row gap-6">

          {/* ── Sidebar ── */}
          <div className="lg:w-64 flex-shrink-0">
            <div className="rounded-2xl bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] shadow-xs overflow-hidden">

              {/* Avatar hero */}
              <div className="p-5 border-b border-[#E5E7EB] dark:border-[#27272A]">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center font-bold text-sm flex-shrink-0">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#18181B] dark:text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">{user.email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider rounded-md bg-[#F4F4F5] dark:bg-[#1E202E] text-[#71717A] dark:text-[#A1A1AA] border border-[#E5E7EB] dark:border-[#27272A]">
                      {user.role || 'Recruiter'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Nav */}
              <nav className="p-2 space-y-1">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-all ${
                        isActive
                          ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] font-semibold'
                          : 'text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1D26] hover:text-[#18181B] dark:hover:text-white'
                      }`}
                    >
                      <tab.icon className="h-4 w-4 flex-shrink-0" />
                      <span className="text-xs">{tab.name}</span>
                      <ChevronRight className={`h-3.5 w-3.5 ml-auto transition-transform ${isActive ? 'opacity-100' : 'opacity-0'}`} />
                    </button>
                  );
                })}
              </nav>

              {/* Logout */}
              <div className="p-2 pt-0">
                <div className="border-t border-[#E5E7EB] dark:border-[#27272A] pt-2">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all text-xs font-semibold"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── Main Content ── */}
          <div className="flex-1 min-w-0">
            <AnimatePresence mode="wait">

              {/* ═══════ PROFILE TAB ═══════ */}
              {activeTab === 'profile' && (
                <motion.div key="profile" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">
                  <GlassCard>
                    <SectionHeading icon={User} title="Profile Information" subtitle="Update your personal recruiter credentials and company association" />

                    <div className="space-y-4">
                      <GlassInput icon={User} label="Full Name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your full name" />
                      <GlassInput icon={Mail} label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your work email" />
                      <GlassInput icon={Building} label="Organization / Company" type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Acme Corp" />
                      <GlassInput icon={Briefcase} label="Platform Role" type="text" value={user.role || 'Recruiter'} disabled />

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={handleUpdateProfile} disabled={saving}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] text-xs font-semibold shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
                        </button>
                      </div>
                    </div>
                  </GlassCard>

                  {/* Account info snippet */}
                  <GlassCard>
                    <SectionHeading icon={Globe} title="Account Details" subtitle="Workspace metadata and access status" />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { label: 'Member Since', value: 'Jan 2025', icon: Clock },
                        { label: 'Account Tier', value: 'Enterprise Recruiter', icon: Zap },
                        { label: 'Status', value: 'Active', icon: CheckCircle2 },
                      ].map((item) => (
                        <div key={item.label} className="p-3.5 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A]">
                          <div className="flex items-center gap-2 mb-1.5">
                            <item.icon className="h-3.5 w-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                            <span className="text-[10px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">{item.label}</span>
                          </div>
                          <p className="text-xs font-bold text-[#18181B] dark:text-white">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                </motion.div>
              )}

              {/* ═══════ NOTIFICATIONS TAB ═══════ */}
              {activeTab === 'notifications' && (
                <motion.div key="notifications" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">
                  <GlassCard>
                    <SectionHeading icon={BellRing} title="Notification Channels" subtitle="Select which real-time hiring events trigger notifications" />

                    <div className="space-y-2.5">
                      {[
                        { key: 'resume_uploads', label: 'Resume Upload Ingestion', desc: 'Alert when batches are uploaded and ready for parsing', icon: Upload },
                        { key: 'candidate_scoring', label: 'Evaluation Scoring Completed', desc: 'Alert when semantic alignment results finish calculating', icon: Zap },
                        { key: 'new_applications', label: 'Inbound Candidate Applications', desc: 'Alert when candidates apply through the job portal', icon: Briefcase },
                        { key: 'messages', label: 'Direct Candidate Messages', desc: 'Alert upon receipt of candidate chat communications', icon: MessageSquare },
                        { key: 'job_updates', label: 'Requisition Lifecycle Updates', desc: 'Alert when positions are opened, modified, or archived', icon: Building },
                        { key: 'interviews', label: 'Interview Intelligence Alerts', desc: 'Alert when speech transcription and sentiment analysis completes', icon: Clock },
                      ].map((item) => (
                        <div key={item.key} className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A]">
                          <div className="flex items-center gap-3 min-w-0 pr-3">
                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white flex-shrink-0">
                              <item.icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#18181B] dark:text-white">{item.label}</p>
                              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">{item.desc}</p>
                            </div>
                          </div>
                          <Toggle
                            enabled={notifPrefs[item.key] !== false}
                            onChange={() => setNotifPrefs(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                          />
                        </div>
                      ))}
                    </div>

                    {/* Save Button */}
                    <div className="flex items-center justify-between pt-4 mt-2 border-t border-[#E5E7EB] dark:border-[#27272A]">
                      {saveStatus ? (
                        <span className={`text-xs font-medium ${saveStatus.type === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {saveStatus.message}
                        </span>
                      ) : <span />}
                      <button
                        onClick={async () => {
                          setSavingNotifPrefs(true);
                          try {
                            const { updateNotificationPreferences } = await import('@/lib/api');
                            await updateNotificationPreferences(notifPrefs);
                            if (user) {
                              setUser({ ...user, notification_preferences: notifPrefs });
                            }
                            setSaveStatus({ type: 'success', message: 'Preferences updated successfully' });
                          } catch {
                            setSaveStatus({ type: 'error', message: 'Failed to update preferences' });
                          } finally {
                            setSavingNotifPrefs(false);
                            setTimeout(() => setSaveStatus(null), 3000);
                          }
                        }}
                        disabled={savingNotifPrefs}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] shadow-xs transition-all disabled:opacity-50"
                      >
                        {savingNotifPrefs ? (
                          <div className="w-3.5 h-3.5 border-2 border-[#18181B] dark:border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>{savingNotifPrefs ? 'Saving...' : 'Save Notification Preferences'}</span>
                      </button>
                    </div>
                  </GlassCard>
                </motion.div>
              )}

              {/* ═══════ SECURITY TAB ═══════ */}
              {activeTab === 'security' && (
                <motion.div key="security" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">
                  <GlassCard>
                    <SectionHeading icon={KeyRound} title="Change Password" subtitle="Ensure your account uses a robust, unique password" />

                    <div className="space-y-4">
                      {/* Current */}
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">Current Password</label>
                        <div className="relative group">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA] group-focus-within:text-[#18181B] dark:group-focus-within:text-white transition-colors" />
                          <input
                            type={showCurrentPassword ? 'text' : 'password'} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}
                            className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B] text-xs font-medium text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                            placeholder="Enter current password"
                          />
                          <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white transition-colors">
                            {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      {/* New */}
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">New Password</label>
                        <div className="relative group">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA] group-focus-within:text-[#18181B] dark:group-focus-within:text-white transition-colors" />
                          <input
                            type={showNewPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B] text-xs font-medium text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                            placeholder="Enter new password (minimum 12 characters)"
                          />
                          <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white transition-colors">
                            {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        <PasswordStrength password={newPassword} />
                      </div>

                      {/* Confirm */}
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">Confirm New Password</label>
                        <div className="relative group">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA] group-focus-within:text-[#18181B] dark:group-focus-within:text-white transition-colors" />
                          <input
                            type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B] text-xs font-medium text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                            placeholder="Re-enter new password"
                          />
                          {confirmPassword && (
                            <span className="absolute right-3.5 top-1/2 -translate-y-1/2">
                              {confirmPassword === newPassword ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={handleChangePassword} disabled={saving}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] text-xs font-semibold shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span>{saving ? 'Updating...' : 'Update Password'}</span>
                        </button>
                      </div>
                    </div>
                  </GlassCard>

                  {/* Session info */}
                  <GlassCard>
                    <SectionHeading icon={Smartphone} title="Active Sessions" subtitle="Devices and browsers currently logged into this account" />
                    <div className="space-y-2.5">
                      {[
                        { device: 'Current Browser Session', location: 'This workstation', active: true, time: 'Active now' },
                        { device: 'macOS Chrome Client', location: 'Authenticated session', active: false, time: '2 hours ago' },
                      ].map((s, i) => (
                        <div key={i} className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A]">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${s.active ? 'bg-emerald-500' : 'bg-[#A1A1AA]'}`} />
                            <div>
                              <p className="text-xs font-semibold text-[#18181B] dark:text-white">{s.device}</p>
                              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">{s.location}</p>
                            </div>
                          </div>
                          <span className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">{s.time}</span>
                        </div>
                      ))}
                    </div>
                  </GlassCard>

                  {/* Danger Zone */}
                  <GlassCard danger>
                    <SectionHeading icon={AlertTriangle} title="Danger Zone" subtitle="Irreversible account actions" />
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-4 leading-relaxed">
                      Deleting your account will permanently delete your candidate pipelines, requisitions, and scoring evaluations. This action cannot be undone.
                    </p>
                    {!showDeleteConfirm ? (
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete Account</span>
                      </button>
                    ) : (
                      <div className="space-y-3 pt-2">
                        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-900/40">
                          <p className="text-xs text-rose-800 dark:text-rose-300 font-semibold flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4" />
                            Please confirm your password to permanently delete this account.
                          </p>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">Enter Password to Confirm</label>
                          <div className="relative group">
                            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]" />
                            <input
                              type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)}
                              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-900 bg-white dark:bg-[#18181B] text-xs font-medium text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-rose-500 transition-all"
                              placeholder="Your current password"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={handleDeleteAccount}
                            disabled={!deletePassword}
                            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Permanently Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => { setShowDeleteConfirm(false); setDeletePassword(''); }}
                            className="px-4 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] text-[#18181B] dark:text-white text-xs font-semibold hover:bg-[#F4F4F5] dark:hover:bg-[#1C1D26] transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </GlassCard>
                </motion.div>
              )}

              {/* ═══════ PREFERENCES TAB ═══════ */}
              {activeTab === 'preferences' && (
                <motion.div key="preferences" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">

                  {/* Appearance */}
                  <GlassCard>
                    <SectionHeading icon={Palette} title="Appearance & Theme" subtitle="Toggle light or dark architectural workspace mode" />
                    <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A]">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                          {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#18181B] dark:text-white">Dark Mode</p>
                          <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">{theme === 'dark' ? 'Obsidian palette active' : 'Paper light palette active'}</p>
                        </div>
                      </div>
                      <Toggle enabled={theme === 'dark'} onChange={toggleTheme} />
                    </div>
                  </GlassCard>

                  {/* Data & Privacy */}
                  <GlassCard>
                    <SectionHeading icon={Download} title="Data Governance & Export" subtitle="Export structured workspace records and logs" />
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-4 leading-relaxed">
                      Download a structured JSON archive containing your requisitions, candidate profile records, and evaluation results.
                    </p>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleExportData}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white text-xs font-semibold hover:border-[#18181B] dark:hover:border-white transition-all"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export Workspace Data (JSON)</span>
                      </button>
                    </div>
                  </GlassCard>
                </motion.div>
              )}

              {/* ═══════ ACTIVITY TAB ═══════ */}
              {activeTab === 'activity' && (
                <motion.div key="activity" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">

                  {/* Stats */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { label: 'Total Ingested', value: resumes.length, icon: User },
                      { label: 'Strong Fit', value: resumes.filter(r => r.score >= 75).length, icon: CheckCircle2 },
                      { label: 'Avg Similarity', value: `${resumes.length > 0 ? Math.round(resumes.reduce((a, b) => a + b.score, 0) / resumes.length) : 0}%`, icon: Zap },
                      { label: 'Unique Competencies', value: new Set(resumes.flatMap(r => r.skills)).size, icon: Globe },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] p-4 shadow-xs"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white mb-2.5">
                          <stat.icon className="h-4 w-4" />
                        </div>
                        <p className="text-xl font-mono font-bold text-[#18181B] dark:text-white">{stat.value}</p>
                        <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">{stat.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Recent Activity — Timeline */}
                  <GlassCard>
                    <SectionHeading icon={History} title="Candidate Processing History" subtitle={`${resumes.length} total profiles evaluated`} />

                    {resumes.length > 0 ? (
                      <div className="space-y-2.5">
                        {resumes.slice(0, 6).map((resume) => (
                          <div
                            key={resume.id}
                            className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A]"
                          >
                            <div className="flex items-center gap-3 min-w-0 pr-3">
                              <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white flex-shrink-0">
                                <FileText className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate">{resume.name}</p>
                                <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">{resume.email}</p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#3F3F46] text-[#18181B] dark:text-white flex-shrink-0">
                              {resume.score}%
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-10">
                        <FileText className="h-8 w-8 text-[#A1A1AA] mx-auto mb-2" />
                        <p className="text-xs font-semibold text-[#18181B] dark:text-white">No candidate activity recorded</p>
                        <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">Ingest resumes to populate the evaluation stream</p>
                      </div>
                    )}
                  </GlassCard>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white rounded-full animate-spin" />
      </div>
    }>
      <ProfileContent />
    </Suspense>
  );
}
