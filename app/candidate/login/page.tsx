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
  Sparkles,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import * as api from '@/lib/api';

/* ─────────────────────────────────────────────
   Sub-components
   ───────────────────────────────────────────── */

/** Left panel — Sarvam-framed video showcase with continuous ambient animation */
function CandidateVideoChassis() {
  return (
    <div className="relative w-full max-w-[560px] aspect-[16/18] rounded-[28px] overflow-hidden border border-[#E5E7EB] shadow-[0_16px_50px_-12px_rgba(0,0,0,0.12)] bg-[#0C0D12] select-none">
      {/* Specular Ambient Glow */}
      <div
        className="absolute inset-0 pointer-events-none z-10 opacity-60"
        style={{
          background: 'radial-gradient(ellipse at 50% 15%, rgba(53, 89, 224, 0.22) 0%, transparent 65%)',
        }}
      />

      {/* Looping Candidate MP4 Video Animation */}
      <video
        src="/candidate_login_video.mp4"
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover z-0"
      />

      {/* Bottom Caption Overlaid on Video */}
      <div className="absolute bottom-0 inset-x-0 p-6 sm:p-7 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-20 text-white">
        <h3 className="font-editorial-serif text-[24px] sm:text-[26px] font-normal leading-[1.15] text-white tracking-tight">
          Launch your career journey,
          <br />
          <span className="italic">built for ambitious talent.</span>
        </h3>
      </div>
    </div>
  );
}

/** Reusable Sarvam-styled input field */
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
      <label htmlFor={id} className="block text-[13px] font-medium text-[#27272A] dark:text-[#EDEDED] mb-1.5">
        {label}
      </label>
      <div className="relative flex items-center">
        <Icon className="absolute left-3.5 w-4 h-4 text-[#A1A1AA] pointer-events-none" />
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
          className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#EDEAE5] dark:bg-[#262626] border border-[#EBE8E1] dark:border-[#363636] text-[14px] text-[#1A1915] dark:text-[#EDEDED] placeholder:text-[#787570] dark:placeholder:text-[#71717A] outline-none transition-all focus:bg-[#FCFBF9] dark:focus:bg-[#1E1E1E] focus:border-[#1A1915] dark:focus:border-[#EDEDED] focus:ring-2 focus:ring-[#1A1915]/5"
        />
        {endAdornment}
      </div>
      {hint && <p className="text-[11.5px] text-[#71717A] dark:text-[#9F9F9F] mt-1">{hint}</p>}
    </div>
  );
}

/** Operational Status Badge matching Footer */
function StatusBadge({ status }: { status: 'checking' | 'online' | 'offline' }) {
  if (status === 'online') {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-medium text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
        <span>Platform Live • 99.9%</span>
      </div>
    );
  }

  if (status === 'offline') {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-medium text-[#D97706] bg-[#FFFBEB] border border-[#FDE68A]">
        <WifiOff className="w-3 h-3 text-[#D97706]" />
        <span>Local Sandbox Mode • Offline</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-medium text-[#71717A] bg-[#F4F4F5] border border-[#E4E4E7]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#71717A] animate-ping" />
      <span>Connecting...</span>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main Candidate Login Page
   ───────────────────────────────────────────── */

export default function CandidateLoginPage() {
  const router = useRouter();
  const { setUser, setAuthToken, setIsAuthenticated, setUseRealApi } = useStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showRecoveryNote, setShowRecoveryNote] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');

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

  const persistSession = (token: string, user: { id: string; name: string; email: string; role: 'candidate'; [key: string]: any }) => {
    document.cookie = `auth_token=${token}; path=/; max-age=604800; SameSite=Lax`;
    document.cookie = `user_role=candidate; path=/; max-age=604800; SameSite=Lax`;

    setAuthToken(token);
    setUser(user);
    setIsAuthenticated(true);
  };

  const resolveRedirectPath = () => {
    if (typeof window !== 'undefined') {
      const nextParam = new URLSearchParams(window.location.search).get('redirect');
      if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
        return nextParam;
      }
    }
    return '/candidate';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (isRegistering) {
        const response = await api.register(name, email, password, 'candidate');

        persistSession(response.access_token, {
          id: response.user.id,
          name: response.user.name,
          email: response.user.email,
          role: 'candidate',
          account_status: response.user.account_status,
        });

        setIsLoading(false);
        const target = resolveRedirectPath();
        router.push(target);
        if (typeof window !== 'undefined') {
          window.location.href = target;
        }
      } else {
        const response = await api.login(email, password);

        if (response.user.role !== 'candidate') {
          setError('This portal is for candidate accounts only. Please use the Recruiter Portal.');
          setIsLoading(false);
          return;
        }

        persistSession(response.access_token, {
          id: response.user.id,
          name: response.user.name,
          email: response.user.email,
          role: 'candidate',
          account_status: response.user.account_status,
        });

        setIsLoading(false);
        const target = resolveRedirectPath();
        router.push(target);
        if (typeof window !== 'undefined') {
          window.location.href = target;
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Authentication failed';
      setError(errorMessage);
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegistering(!isRegistering);
    setError('');
  };

  const fillDemoCandidate = () => {
    setEmail('candidate@hireq.com');
    setPassword('Candidate123!');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#1A1915] dark:text-[#EDEDED] flex flex-col lg:flex-row selection:bg-[#EFF4FF] selection:text-[#3559E0]">
      
      {/* ── LEFT PANEL: Animated Video Showcase (Desktop) ── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col items-center justify-between p-8 xl:p-12 relative bg-[#EDEAE5] dark:bg-[#18181B] border-r border-[#EBE8E1] dark:border-[#363636] overflow-hidden">
        
        {/* Ambient Periwinkle Glow */}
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
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-white transition-colors group"
          >
            <ArrowRight className="w-3.5 h-3.5 rotate-180 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to HireQ</span>
          </Link>

          <span className="text-[11px] font-mono text-[#787570] dark:text-[#9F9F9F] uppercase tracking-wider">
            Candidate Portal
          </span>
        </div>

        {/* Centerpiece Animated Video Chassis */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="my-auto relative z-10 w-full flex justify-center"
        >
          <CandidateVideoChassis />
        </motion.div>

        {/* Bottom Micro Footer */}
        <div className="w-full flex items-center justify-between text-[11px] text-[#787570] dark:text-[#9F9F9F] font-mono relative z-10 max-w-[560px]">
          <span>© {new Date().getFullYear()} HireQ Technologies</span>
          <span>Candidate Access</span>
        </div>
      </div>

      {/* ── RIGHT PANEL: Form & Authentication Controls ── */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-16 bg-[#FCFBF9] dark:bg-[#1E1E1E] relative overflow-y-auto">
        
        {/* Mobile Top Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-[#EBE8E1] dark:border-[#363636] lg:hidden mb-6">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#18181B] dark:bg-[#EDEDED] flex items-center justify-center text-white dark:text-[#18181B] shadow-xs">
              <Brain className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-[18px] text-[#18181B] dark:text-[#EDEDED] tracking-tight">hireq</span>
          </Link>
          <StatusBadge status={backendStatus} />
        </div>

        {/* Desktop Top Right Header */}
        <div className="hidden lg:flex items-center justify-between w-full max-w-md mx-auto">
          <Link href="/" className="inline-flex items-center gap-2 group">
            <div className="w-7 h-7 rounded-lg bg-[#18181B] dark:bg-[#EDEDED] flex items-center justify-center text-white dark:text-[#18181B] shadow-xs transition-transform group-hover:scale-105">
              <Brain className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-[19px] text-[#18181B] dark:text-[#EDEDED] tracking-tight">hireq</span>
          </Link>
          <StatusBadge status={backendStatus} />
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
            <span className="inline-block text-[11px] font-mono uppercase tracking-[0.16em] text-[#3559E0] dark:text-sky-300 bg-[#EFF4FF] dark:bg-sky-950/40 border border-[#D5E2FF] dark:border-sky-800/50 px-3 py-1 rounded-full font-medium">
              Candidate Portal
            </span>
          </div>

          {/* Editorial Headline matching Recruiter Login */}
          <div className="mb-6">
            <h1 className="font-editorial-serif text-[32px] sm:text-[38px] font-normal text-[#18181B] dark:text-[#EDEDED] tracking-tight leading-[1.08] mb-2">
              {isRegistering ? 'Create your profile.' : 'Welcome back.'}
            </h1>
            <p className="text-[14px] text-[#71717A] dark:text-[#9F9F9F] leading-relaxed">
              {isRegistering
                ? 'Join HireQ to explore matched jobs and track your applications in real time.'
                : 'Sign in to monitor applications, view interview schedules, and check your ATS resume score.'}
            </p>
          </div>

          {/* Error Banner */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#DC2626] mb-5 flex items-start gap-2.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] shrink-0 mt-1.5" />
                <span className="flex-1 leading-snug">{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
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
                    placeholder="e.g. Alex Rivera"
                    required={isRegistering}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <InputField
              label="Email Address"
              icon={Mail}
              id="email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="candidate@example.com"
            />

            <InputField
              label="Password"
              icon={Lock}
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={setPassword}
              placeholder="••••••••••••"
              minLength={8}
              hint={isRegistering ? 'Must be at least 8 characters long.' : undefined}
              endAdornment={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-[#A1A1AA] hover:text-[#18181B] transition-colors p-1"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />

            {!isRegistering && (
              <div className="mb-4">
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    className="text-[12px] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white transition-colors"
                    onClick={() => setShowRecoveryNote((prev) => !prev)}
                  >
                    Forgot password?
                  </button>
                </div>
                {showRecoveryNote && (
                  <p className="mt-2 p-2.5 rounded-xl bg-[#EDEAE5] dark:bg-[#262626] border border-[#EBE8E1] dark:border-[#363636] text-[11.5px] text-[#71717A] dark:text-[#9F9F9F]">
                    Password recovery is managed via your registered email or workspace administrator, or sign in with Google below.
                  </p>
                )}
              </div>
            )}

            {/* Submit Button */}
            <motion.button
              type="submit"
              disabled={isLoading}
              whileHover={{ scale: isLoading ? 1 : 1.01 }}
              whileTap={{ scale: isLoading ? 1 : 0.99 }}
              className="w-full py-3 px-4 rounded-xl bg-[#18181B] hover:bg-black dark:bg-[#EDEDED] dark:hover:bg-white text-white dark:text-[#18181B] text-[14px] font-semibold flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>{isRegistering ? 'Create Candidate Account' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </motion.button>
          </form>

          {/* Demo Sandbox Auto-Fill Helper */}
          {!isRegistering && (
            <div className="mt-3.5 text-center">
              <button
                type="button"
                onClick={fillDemoCandidate}
                className="inline-flex items-center gap-1.5 text-[12px] text-[#787570] hover:text-[#3559E0] transition-colors py-1 px-2.5 rounded-lg hover:bg-[#EDEAE5]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#3559E0]" />
                <span>Auto-fill demo candidate credentials</span>
              </button>
            </div>
          )}

          {/* ── Google OAuth Button ── */}
          <div className="relative my-5">
            <div className="w-full h-px bg-[#EBE8E1] dark:bg-[#363636]" />
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-3 bg-[#FCFBF9] dark:bg-[#1E1E1E] text-[11px] font-mono uppercase text-[#787570] dark:text-[#9F9F9F]">
              or
            </span>
          </div>

          <motion.a
            href={
              typeof window !== 'undefined'
                ? `http://localhost:8000/api/auth/google/authorize${
                    new URLSearchParams(window.location.search).get('redirect')
                      ? `?redirect=${encodeURIComponent(new URLSearchParams(window.location.search).get('redirect')!)}`
                      : ''
                  }`
                : 'http://localhost:8000/api/auth/google/authorize'
            }
            whileHover={{ scale: 1.01, boxShadow: '0 2px 12px rgba(0,0,0,0.10)' }}
            whileTap={{ scale: 0.99 }}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-white dark:bg-[#262626] border border-[#DDD9D3] dark:border-[#363636] hover:border-[#C4BFB8] dark:hover:border-[#52525B] text-[#1A1915] dark:text-[#EDEDED] text-[14px] font-medium shadow-xs transition-all cursor-pointer no-underline"
          >
            {/* Official Google "G" logo */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/google-logo.svg" alt="Google" className="w-[18px] h-[18px] shrink-0" />
            <span>Continue with Google</span>
          </motion.a>

          {/* Guest External Jobs CTA */}
          <div className="mt-4 pt-4 border-t border-[#EBE8E1] dark:border-[#363636] text-center space-y-2">
            <Link
              href="/candidate/jobs"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#EDEAE5] hover:bg-[#E4E0D9] dark:bg-[#262626] dark:hover:bg-[#2F2F31] border border-[#DDD9D3] dark:border-[#363636] text-[#1A1915] dark:text-[#EDEDED] text-[13.5px] font-medium transition-colors"
            >
              <span>Browse External Jobs without signing in</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <p className="text-[11.5px] text-[#787570] dark:text-[#9F9F9F]">
              Explore public roles &amp; apply externally right away. Sign in anytime for Resume ATS, Saved Jobs &amp; HireQ Direct roles.
            </p>
          </div>

          {/* Spacer before toggle */}
          <div className="my-4" />

          {/* Toggle Sign-In / Register Mode */}
          <div className="text-center text-[13.5px] text-[#787570] dark:text-[#9F9F9F]">
            {isRegistering ? 'Already have an account?' : 'Looking for your next opportunity?'}{' '}
            <button
              type="button"
              onClick={toggleMode}
              className="font-medium text-[#1A1915] dark:text-[#EDEDED] hover:text-[#3559E0] underline underline-offset-4 transition-colors cursor-pointer"
            >
              {isRegistering ? 'Sign In' : 'Create an account'}
            </button>
          </div>

          {/* Recruiter Portal Bridge */}
          <div className="mt-8 pt-6 border-t border-[#EBE8E1] dark:border-[#363636] text-center">
            <p className="text-[13px] text-[#787570] dark:text-[#9F9F9F]">
              Are you a hiring manager or recruiter?{' '}
              <Link
                href="/login"
                className="font-semibold text-[#1A1915] dark:text-[#EDEDED] hover:text-[#3559E0] transition-colors inline-flex items-center gap-1 group ml-1"
              >
                <span>Switch to Recruiter Portal</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </p>
          </div>
        </motion.div>

        {/* Bottom Legal Footer */}
        <div className="w-full max-w-md mx-auto text-center text-[12px] text-[#787570] dark:text-[#9F9F9F] pt-4">
          By signing in, you agree to HireQ’s{' '}
          <Link href="/terms" className="underline hover:text-[#18181B] dark:hover:text-white transition-colors">Terms of Service</Link>
          {' '}and{' '}
          <Link href="/privacy" className="underline hover:text-[#18181B] dark:hover:text-white transition-colors">Privacy Policy</Link>.
        </div>
      </div>

    </div>
  );
}
