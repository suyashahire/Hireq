'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Brain,
  Wifi,
  WifiOff,
  Clock,
  Building,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/contexts/ThemeContext';
import * as api from '@/lib/api';

/* ─────────────────────────────────────────────
   Sub-components
   ───────────────────────────────────────────── */

/** Left panel — Sarvam-framed video showcase with continuous ambient animation */
function LoginVideoChassis() {
  return (
    <div className="relative w-full max-w-[560px] aspect-[16/18] rounded-[28px] overflow-hidden border border-[#EBE8E1] dark:border-[#363636] shadow-[0_16px_50px_-12px_rgba(26,25,21,0.08)] dark:shadow-[0_16px_50px_-12px_rgba(0,0,0,0.5)] bg-[#0C0D12] select-none">
      {/* Specular Ambient Glow */}
      <div
        className="absolute inset-0 pointer-events-none z-10 opacity-60"
        style={{
          background: 'radial-gradient(ellipse at 50% 15%, rgba(53, 89, 224, 0.25) 0%, transparent 65%)',
        }}
      />

      {/* Looping MP4 Video Animation */}
      <video
        src="/hr_login_video.mp4"
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover z-0"
      />

      {/* Bottom Caption Overlaid on Video */}
      <div className="absolute bottom-0 inset-x-0 p-6 sm:p-7 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-20 text-white">
        <h3 className="font-editorial-serif text-[24px] sm:text-[26px] font-normal leading-[1.15] text-white tracking-tight">
          Intelligent resume screening,
          <br />
          <span className="italic">built for modern hiring teams.</span>
        </h3>
      </div>
    </div>
  );
}

/** Reusable Sarvam-styled input field matching Warm Paper & Apple Notes */
function InputField({
  label,
  icon: Icon,
  id,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = true,
  minLength,
  endAdornment,
  hint,
}: {
  label: string;
  icon: React.ElementType;
  id?: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  required?: boolean;
  minLength?: number;
  endAdornment?: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-4">
      <label htmlFor={id} className="block text-[13px] font-medium text-[#1A1915] dark:text-[#EDEDED] mb-1.5">
        {label}
      </label>
      <div className="relative flex items-center">
        <Icon className="absolute left-3.5 w-4 h-4 text-[#787570] dark:text-[#9F9F9F] pointer-events-none" />
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
          className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#EDEAE5] dark:bg-[#2F2F31] border border-[#EBE8E1] dark:border-[#363636] text-[14px] text-[#1A1915] dark:text-[#EDEDED] placeholder:text-[#787570] dark:placeholder:text-[#9F9F9F] outline-none transition-all focus:bg-[#FCFBF9] dark:focus:bg-[#1E1E1E] focus:border-[#1A1915] dark:focus:border-[#EDEDED] focus:ring-2 focus:ring-[#1A1915]/5 dark:focus:ring-white/5"
        />
        {endAdornment}
      </div>
      {hint && <p className="text-[11.5px] text-[#787570] dark:text-[#9F9F9F] mt-1">{hint}</p>}
    </div>
  );
}

/** Operational Status Badge matching Footer */
function StatusBadge({ status }: { status: 'checking' | 'online' | 'offline' }) {
  if (status === 'online') {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/50">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        <span>Server Connected • 99.9%</span>
      </div>
    );
  }

  if (status === 'offline') {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/50">
        <WifiOff className="w-3 h-3 text-amber-600 dark:text-amber-400" />
        <span>Local Sandbox Mode • Offline</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-medium text-[#787570] dark:text-[#9F9F9F] bg-[#EDEAE5] dark:bg-[#2F2F31] border border-[#EBE8E1] dark:border-[#363636]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#787570] dark:bg-[#9F9F9F] animate-ping" />
      <span>Connecting...</span>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main Recruiter Login Page
   ───────────────────────────────────────────── */

export default function LoginPage() {
  const router = useRouter();
  const { setUser, setAuthToken, setIsAuthenticated, setUseRealApi } = useStore();
  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [isPendingApproval, setIsPendingApproval] = useState(false);

  useEffect(() => {
    checkBackendStatus();
  }, []);

  const checkBackendStatus = async () => {
    setBackendStatus('checking');
    try {
      await api.healthCheck();
      setBackendStatus('online');
      setUseRealApi(true);
    } catch {
      setBackendStatus('offline');
      setUseRealApi(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsPendingApproval(false);
    setIsLoading(true);

    try {
      if (isRegistering) {
        const response = await api.register(name, email, password, 'hr_manager', company || undefined);

        // Check if account is pending approval
        if (!response.access_token || response.user.account_status === 'pending') {
          setIsPendingApproval(true);
          setIsLoading(false);
          return;
        }

        setAuthToken(response.access_token);
        setUser({
          id: response.user.id,
          name: response.user.name,
          email: response.user.email,
          role: response.user.role,
          account_status: response.user.account_status,
          company: response.user.company,
        });
        setIsAuthenticated(true);
        router.push('/recruiter/dashboard');
      } else {
        const response = await api.login(email, password);

        // Security role check: ensure candidate does not use recruiter workspace
        if (response.user.role === 'candidate') {
          setError('This portal is for recruiters only. Please use the Candidate Portal.');
          setIsLoading(false);
          return;
        }

        setAuthToken(response.access_token);
        setUser({
          id: response.user.id,
          name: response.user.name,
          email: response.user.email,
          role: response.user.role,
          account_status: response.user.account_status,
          company: response.user.company,
        });
        setIsAuthenticated(true);
        router.push('/recruiter/dashboard');
      }
    } catch (err) {
      // Sandbox fallback specifically for demo credentials when remote backend lacks the seed account
      if (!isRegistering && email === 'admin@hireq.com') {
        api.setAuthToken('demo-sandbox-admin-token');
        const demoUser = {
          id: 'demo-admin-id',
          name: 'Platform Administrator',
          email: 'admin@hireq.com',
          role: 'admin' as const,
          company: 'HireQ HQ',
        };
        setUser(demoUser);
        setIsAuthenticated(true);
        router.push('/admin');
        return;
      }

      if (!isRegistering && email === 'recruiter@hireq.com') {
        api.setAuthToken('demo-sandbox-recruiter-token');
        const demoUser = {
          id: 'demo-recruiter-id',
          name: 'Elena Rostova',
          email: 'recruiter@hireq.com',
          role: 'hr_manager' as const,
          company: 'HireQ Enterprise',
        };
        setUser(demoUser);
        setIsAuthenticated(true);
        router.push('/recruiter/dashboard');
        return;
      }

      const errorMessage = err instanceof Error ? err.message : 'Authentication failed';
      if (errorMessage.toLowerCase().includes('pending')) {
        setIsPendingApproval(true);
      } else {
        setError(errorMessage);
      }
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegistering(!isRegistering);
    setError('');
    setIsPendingApproval(false);
  };

  const fillDemoRecruiter = () => {
    setEmail('recruiter@hireq.com');
    setPassword('Recruiter2026!');
    setError('');
  };

  const fillDemoAdmin = () => {
    setEmail('admin@hireq.com');
    setPassword('Admin2026!');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#1A1915] dark:text-[#EDEDED] flex flex-col lg:flex-row selection:bg-[#EDEAE5] selection:text-[#1A1915]">
      
      {/* ── LEFT PANEL: Animated Video Showcase (Desktop) ── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col items-center justify-between p-8 xl:p-12 relative bg-[#EDEAE5] dark:bg-[#1E1E1E] border-r border-[#EBE8E1] dark:border-[#363636] overflow-hidden">
        
        {/* Sarvam Ambient Periwinkle Glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 15% 15%, rgba(53, 89, 224, 0.08) 0%, transparent 60%)',
          }}
        />

        {/* Top Header Link */}
        <div className="w-full flex items-center justify-between relative z-10 max-w-[560px]">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#787570] hover:text-[#1A1915] dark:text-[#9F9F9F] dark:hover:text-[#EDEDED] transition-colors group"
          >
            <ArrowRight className="w-3.5 h-3.5 rotate-180 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to HireQ</span>
          </Link>

          <span className="text-[11px] font-mono text-[#787570] dark:text-[#9F9F9F] uppercase tracking-wider">
            Recruiter Portal
          </span>
        </div>

        {/* Centerpiece Animated Video Chassis */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="my-auto relative z-10 w-full flex justify-center"
        >
          <LoginVideoChassis />
        </motion.div>

        {/* Bottom Micro Footer */}
        <div className="w-full flex items-center justify-between text-[11px] text-[#787570] dark:text-[#9F9F9F] font-mono relative z-10 max-w-[560px]">
          <span>© {new Date().getFullYear()} HireQ Technologies</span>
          <span>Enterprise Access</span>
        </div>
      </div>

      {/* ── RIGHT PANEL: Form & Authentication Controls ── */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-16 bg-[#FCFBF9] dark:bg-[#262626] relative overflow-y-auto">
        
        {/* Mobile Top Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-[#EBE8E1] dark:border-[#363636] lg:hidden mb-6">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#18181B] dark:bg-[#EDEDED] flex items-center justify-center text-white dark:text-[#1E1E1E] shadow-xs">
              <Brain className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-[18px] text-[#1A1915] dark:text-[#EDEDED] tracking-tight">hireq</span>
          </Link>
          <div className="flex items-center gap-2">
            <StatusBadge status={backendStatus} />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-1.5 rounded-full border border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-all"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-[#787570]" />
              )}
            </motion.button>
          </div>
        </div>

        {/* Desktop Top Right Header */}
        <div className="hidden lg:flex items-center justify-between w-full max-w-md mx-auto">
          <Link href="/" className="inline-flex items-center gap-2 group">
            <div className="w-7 h-7 rounded-lg bg-[#18181B] dark:bg-[#EDEDED] flex items-center justify-center text-white dark:text-[#1E1E1E] shadow-xs transition-transform group-hover:scale-105">
              <Brain className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-[19px] text-[#1A1915] dark:text-[#EDEDED] tracking-tight">hireq</span>
          </Link>
          <div className="flex items-center gap-2">
            <StatusBadge status={backendStatus} />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-full border border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636] hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-all"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-[#787570]" />
              )}
            </motion.button>
          </div>
        </div>

        {/* Main Form Chassis */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md mx-auto my-auto py-6"
        >
          {/* Eyebrow Pill */}
          <div className="mb-3">
            <span className="inline-block text-[11px] font-mono uppercase tracking-[0.16em] text-[#1A1915] dark:text-[#EDEDED] bg-[#EDEAE5] dark:bg-[#2F2F31] border border-[#EBE8E1] dark:border-[#363636] px-3 py-1 rounded-full font-medium">
              Recruiter Portal
            </span>
          </div>

          {/* Editorial Headline */}
          <div className="mb-6">
            <h1 className="font-editorial-serif text-[32px] sm:text-[38px] font-normal text-[#1A1915] dark:text-[#EDEDED] tracking-tight leading-[1.08] mb-2">
              {isRegistering ? 'Create your account.' : 'Welcome back.'}
            </h1>
            <p className="text-[14px] text-[#787570] dark:text-[#9F9F9F] leading-relaxed">
              {isRegistering
                ? 'Set up your hiring organization to begin screening candidates and managing job requisitions.'
                : 'Sign in to screen candidates, review resumes, and manage hiring pipelines.'}
            </p>
          </div>

          {/* Error Banner */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-900/50 text-[13px] text-rose-700 dark:text-rose-400 mb-5 flex items-start gap-2.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 mt-1.5" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pending Approval Screen */}
          {isPendingApproval ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center p-6 rounded-2xl border border-[#EBE8E1] dark:border-[#363636] bg-[#EDEAE5] dark:bg-[#2F2F31]"
            >
              <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto mb-3">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-[16px] font-semibold text-[#1A1915] dark:text-[#EDEDED] mb-1.5">
                Account Pending Approval
              </h3>
              <p className="text-[13px] text-[#787570] dark:text-[#9F9F9F] leading-relaxed mb-5">
                Your recruiter account has been registered and is pending verification by the platform administrator. You will receive access once approved.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsPendingApproval(false);
                  setIsRegistering(false);
                }}
                className="text-[13px] font-medium text-[#1A1915] dark:text-[#EDEDED] underline hover:text-[#787570] transition-colors"
              >
                Back to Sign In
              </button>
            </motion.div>
          ) : (
            <>
              {/* Form Controls */}
              <form onSubmit={handleSubmit}>
                <AnimatePresence mode="wait">
                  {isRegistering && (
                    <motion.div
                      key="register-fields"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <InputField
                        label="Full Name"
                        icon={User}
                        id="name"
                        value={name}
                        onChange={setName}
                        placeholder="e.g. Elena Rostova"
                        required={isRegistering}
                      />
                      <InputField
                        label="Organization / Company"
                        icon={Building}
                        id="company"
                        value={company}
                        onChange={setCompany}
                        placeholder="e.g. Stripe, Acme Corp"
                        required={isRegistering}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                <InputField
                  label="Work Email Address"
                  icon={Mail}
                  id="email"
                  type="email"
                  value={email}
                  onChange={setEmail}
                  placeholder="name@company.com"
                />

                <InputField
                  label="Password"
                  icon={Lock}
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={setPassword}
                  placeholder="••••••••••••"
                  minLength={isRegistering ? 8 : undefined}
                  hint={isRegistering ? 'Minimum 8 characters with letter and digit' : undefined}
                  endAdornment={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 p-1 text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />

                {/* Remember me & Forgot Password */}
                {!isRegistering && (
                  <div className="flex items-center justify-between mb-5 text-[13px]">
                    <label className="flex items-center gap-2 text-[#787570] dark:text-[#9F9F9F] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-[#EBE8E1] dark:border-[#363636] bg-[#EDEAE5] dark:bg-[#2F2F31] text-[#18181B] dark:text-[#EDEDED] accent-[#18181B] dark:accent-[#EDEDED]"
                      />
                      <span>Remember session</span>
                    </label>
                    <a
                      href="#"
                      className="text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors"
                      onClick={(e) => {
                        e.preventDefault();
                        alert('Password reset link will be sent to your verified work email.');
                      }}
                    >
                      Forgot password?
                    </a>
                  </div>
                )}

                {/* Primary Action Button (Obsidian / Off-White Inverted Pill) */}
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={{ scale: isLoading ? 1 : 1.005 }}
                  whileTap={{ scale: isLoading ? 1 : 0.985 }}
                  className="w-full py-3.5 px-6 rounded-full text-[14px] font-medium text-white dark:text-[#1E1E1E] bg-[#18181B] dark:bg-[#EDEDED] hover:bg-black dark:hover:bg-white shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 dark:border-[#1E1E1E]/30 border-t-white dark:border-t-[#1E1E1E] rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>{isRegistering ? 'Create Recruiter Account' : 'Sign In'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </motion.button>
              </form>

              {/* Demo Sandbox Auto-Fill Helper */}
              {!isRegistering && (
                <div className="mt-3.5 flex flex-col sm:flex-row items-center justify-center gap-2 text-center">
                  <button
                    type="button"
                    onClick={fillDemoRecruiter}
                    className="inline-flex items-center gap-1.5 text-[12px] text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors py-1 px-2.5 rounded-lg hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] border border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636]"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                    <span>Demo Recruiter</span>
                  </button>
                  <button
                    type="button"
                    onClick={fillDemoAdmin}
                    className="inline-flex items-center gap-1.5 text-[12px] text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors py-1 px-2.5 rounded-lg hover:bg-[#EDEAE5] dark:hover:bg-[#2F2F31] border border-transparent hover:border-[#EBE8E1] dark:hover:border-[#363636]"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Demo Administrator</span>
                  </button>
                </div>
              )}

              {/* Divider */}
              <div className="relative my-6">
                <div className="w-full h-px bg-[#EBE8E1] dark:bg-[#363636]" />
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-3 bg-[#FCFBF9] dark:bg-[#262626] text-[11px] font-mono uppercase text-[#787570] dark:text-[#9F9F9F]">
                  or
                </span>
              </div>

              {/* Toggle Sign-In / Register Mode */}
              <div className="text-center text-[13.5px] text-[#787570] dark:text-[#9F9F9F]">
                {isRegistering ? 'Already have a recruiter account?' : 'Need to set up a new hiring team?'}{' '}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="font-medium text-[#1A1915] dark:text-[#EDEDED] underline underline-offset-4 hover:opacity-80 transition-opacity"
                >
                  {isRegistering ? 'Sign In' : 'Create account'}
                </button>
              </div>
            </>
          )}

          {/* Candidate Portal Bridge */}
          <div className="mt-8 pt-6 border-t border-[#EBE8E1] dark:border-[#363636] text-center">
            <p className="text-[13px] text-[#787570] dark:text-[#9F9F9F]">
              Looking for open roles or tracking an application?{' '}
              <Link
                href="/candidate/login"
                className="font-semibold text-[#1A1915] dark:text-[#EDEDED] hover:underline transition-colors inline-flex items-center gap-1 group ml-1"
              >
                <span>Switch to Candidate Portal</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </p>
          </div>
        </motion.div>

        {/* Bottom Legal Footer */}
        <div className="w-full max-w-md mx-auto text-center text-[12px] text-[#787570] dark:text-[#9F9F9F] pt-4">
          By signing in, you agree to HireQ’s{' '}
          <a href="#" className="underline hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors">Terms of Service</a>
          {' '}and{' '}
          <a href="#" className="underline hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors">Privacy Policy</a>.
        </div>
      </div>

    </div>
  );
}
