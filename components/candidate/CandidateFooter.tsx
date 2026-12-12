'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { Github, Linkedin, Twitter } from '@/components/ui/SocialIcons';
import {
  Briefcase,
  FileText,
  MessageSquare,
  Shield,
  Brain,
  LayoutDashboard,
  ArrowUpRight,
  ShieldCheck,
  User,
  Compass,
  FileCheck2,
  Mail,
  HelpCircle,
} from 'lucide-react';

export default function CandidateFooter() {
  const careerLinks = [
    { name: 'Discover Jobs', href: '/candidate/jobs', icon: Briefcase },
    { name: 'My Applications', href: '/candidate/applications', icon: FileText },
    { name: 'Interview Schedule', href: '/candidate/dashboard', icon: LayoutDashboard },
    { name: 'Candidate Profile', href: '/candidate/profile', icon: User },
    { name: 'Messages & Inquiries', href: '/candidate/messages', icon: MessageSquare },
  ];

  const resumeTools = [
    { name: 'ATS Score & Insights', href: '/candidate/resume/insights', desc: 'Compatibility & keyword audit' },
    { name: 'Job Match Analysis', href: '/candidate/resume/insights?tab=job-match', desc: 'Targeted role alignment' },
    { name: 'Bullet Point Optimizer', href: '/candidate/resume/insights?tab=optimize', desc: 'Action-verb & impact rewrite' },
  ];

  const socialLinks = [
    { name: 'GitHub', icon: Github, href: 'https://github.com', label: 'GitHub' },
    { name: 'LinkedIn', icon: Linkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
    { name: 'Twitter / X', icon: Twitter, href: 'https://twitter.com', label: 'Twitter / X' },
    { name: 'Email', icon: Mail, href: 'mailto:support@hireq.com', label: 'Contact Support' },
  ];

  return (
    <footer className="relative bg-[#EDEAE5] dark:bg-[#1E1E1E] text-[#787570] dark:text-[#9F9F9F] mt-auto border-t border-[#EBE8E1] dark:border-[#363636] overflow-hidden select-none">
      {/* Background Watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-0">
        <span
          className="candidate-footer-watermark font-serif text-[100px] sm:text-[150px] md:text-[200px] lg:text-[240px] font-normal tracking-tight leading-none select-none pointer-events-none"
          style={{ color: 'var(--footer-watermark-color, rgba(26, 25, 21, 0.035))' }}
        >
          hireq
        </span>
      </div>

      {/* Top Status Strip */}
      <div className="relative z-10 border-b border-[#EBE8E1] dark:border-[#363636] bg-[#E5E1D8]/80 dark:bg-[#1A1A1C] backdrop-blur-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-[#1A1915] dark:text-[#EDEDED] font-medium">Systems Operational</span>
              <span className="text-[#9B978F] dark:text-[#707073]">·</span>
              <span className="text-[#787570] dark:text-[#9F9F9F]">Candidate Engine Active</span>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#787570] dark:text-[#9F9F9F]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Candidate Privacy Protected</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Grid */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8">
          
          {/* Column 1: Brand & Overview (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/candidate" className="inline-flex items-center gap-2.5 group">
              <div className="w-7 h-7 rounded-lg bg-[#1A1915] text-white dark:bg-[#EDEDED] dark:text-[#1E1E1E] flex items-center justify-center shadow-xs transition-transform group-hover:scale-105">
                <Brain className="h-4 w-4" />
              </div>
              <span className="font-bold text-[18px] text-[#1A1915] dark:text-[#EDEDED] tracking-tight">
                hireq
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#E5E1D8] text-[#787570] border border-[#EBE8E1] dark:bg-[#2F2F31] dark:text-[#9F9F9F] dark:border-[#363636]">
                Candidate Portal
              </span>
            </Link>

            <p className="text-[#787570] dark:text-[#9F9F9F] text-xs leading-relaxed max-w-sm">
              AI-assisted job discovery, resume optimization, and application tracking for candidates.
            </p>

            <div className="pt-0.5">
              <div className="flex items-center gap-2">
                {socialLinks.map((social) => (
                  <motion.a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    aria-label={social.label}
                    className="p-1.5 bg-[#FCFBF9] hover:bg-[#E5E1D8] text-[#787570] hover:text-[#1A1915] border border-[#EBE8E1] dark:bg-[#2F2F31] dark:hover:bg-[#363638] dark:text-[#9F9F9F] dark:hover:text-[#EDEDED] dark:border-[#363636] rounded-lg transition-all"
                  >
                    <social.icon className="h-3.5 w-3.5" />
                  </motion.a>
                ))}
              </div>
            </div>
          </div>

          {/* Column 2: Career Pathways (3 cols) */}
          <div className="lg:col-span-3">
            <h3 className="text-[#1A1915] dark:text-[#EDEDED] text-xs font-mono uppercase tracking-[0.16em] mb-3 flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-[#787570] dark:text-[#9F9F9F]" />
              Career Pathways
            </h3>
            <ul className="space-y-2">
              {careerLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-center gap-2 text-xs text-[#787570] hover:text-[#1A1915] dark:text-[#9F9F9F] dark:hover:text-[#EDEDED] transition-colors"
                  >
                    <item.icon className="h-3 w-3 text-[#9B978F] group-hover:text-[#1A1915] dark:text-[#707073] dark:group-hover:text-[#EDEDED] transition-colors flex-shrink-0" />
                    <span className="truncate">{item.name}</span>
                    <ArrowUpRight className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-all text-[#787570] group-hover:text-[#1A1915] dark:text-[#707073] dark:group-hover:text-[#EDEDED] flex-shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Resume Optimization (3 cols - exactly 3 items) */}
          <div className="lg:col-span-3">
            <h3 className="text-[#1A1915] dark:text-[#EDEDED] text-xs font-mono uppercase tracking-[0.16em] mb-3 flex items-center gap-1.5">
              <FileCheck2 className="h-3.5 w-3.5 text-[#787570] dark:text-[#9F9F9F]" />
              Resume Optimization
            </h3>
            <ul className="space-y-2.5">
              {resumeTools.map((tool) => (
                <li key={tool.name}>
                  <Link href={tool.href} className="group block">
                    <div className="text-xs text-[#1A1915] dark:text-[#EDEDED] group-hover:text-black dark:group-hover:text-white transition-colors flex items-center justify-between">
                      <span className="truncate">{tool.name}</span>
                      <ArrowUpRight className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#787570] group-hover:text-[#1A1915] dark:text-[#707073] dark:group-hover:text-[#EDEDED] flex-shrink-0 ml-1" />
                    </div>
                    <div className="text-[11px] text-[#787570] dark:text-[#9F9F9F] font-mono mt-0.5">
                      {tool.desc}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Direct Actions (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-[#1A1915] dark:text-[#EDEDED] text-xs font-mono uppercase tracking-[0.16em]">
              Direct Actions
            </h3>
            <div className="space-y-2">
              <Link
                href="/candidate/jobs"
                className="block w-full py-2 px-3 bg-[#1A1915] hover:bg-neutral-800 text-white dark:bg-[#EDEDED] dark:hover:bg-white dark:text-[#1E1E1E] text-xs font-medium rounded-xl transition-colors text-center shadow-xs"
              >
                Find Jobs
              </Link>
              <Link
                href="/candidate/resume"
                className="block w-full py-2 px-3 bg-[#FCFBF9] hover:bg-[#E5E1D8] text-[#1A1915] hover:text-black border border-[#EBE8E1] dark:bg-[#2F2F31] dark:hover:bg-[#363638] dark:text-[#EDEDED] dark:hover:text-white dark:border-[#363636] text-xs font-medium rounded-xl transition-colors text-center"
              >
                Upload Resume
              </Link>
            </div>

            <div className="pt-2.5 border-t border-[#EBE8E1] dark:border-[#363636]">
              <Link
                href="/candidate/messages"
                className="flex items-center gap-1.5 text-xs text-[#787570] hover:text-[#1A1915] dark:text-[#9F9F9F] dark:hover:text-[#EDEDED] transition-colors group"
              >
                <HelpCircle className="h-3.5 w-3.5 group-hover:text-[#1A1915] dark:group-hover:text-[#EDEDED] transition-colors" />
                <span>Candidate Support</span>
              </Link>
            </div>
          </div>

        </div>
      </div>

      {/* Bottom Utility Bar */}
      <div className="relative z-10 border-t border-[#EBE8E1] dark:border-[#363636] bg-[#E5E1D8]/60 dark:bg-[#1A1A1C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#787570] dark:text-[#9F9F9F]">
            <div className="flex items-center gap-1.5">
              <span>© {new Date().getFullYear()} HireQ Technologies.</span>
              <span className="hidden sm:inline">All rights reserved.</span>
            </div>

            {/* Recruiter Workspace Gateway */}
            <div className="flex items-center">
              <Link
                href="/login"
                className="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FCFBF9] hover:bg-[#E5E1D8] border border-[#EBE8E1] dark:bg-[#2F2F31] dark:hover:bg-[#363638] dark:border-[#363636] transition-colors text-[11px]"
              >
                <span className="text-[#787570] dark:text-[#9F9F9F]">Recruiting team?</span>
                <span className="font-medium text-[#1A1915] dark:text-[#EDEDED]">Recruiter Portal</span>
                <ArrowUpRight className="h-3 w-3 text-[#787570] dark:text-[#9F9F9F] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Link>
            </div>

            <div className="flex items-center gap-4 text-xs text-[#787570] dark:text-[#9F9F9F]">
              <Link href="/privacy" className="hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors flex items-center gap-1">
                <Shield className="h-3 w-3" />
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors">Terms</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
