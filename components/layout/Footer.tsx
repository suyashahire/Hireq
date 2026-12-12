'use client';

import { Mail, Brain, FileText, Users, BarChart3, Mic, Briefcase, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { Github, Linkedin } from '@/components/ui/SocialIcons';
import Link from 'next/link';
import { motion } from 'motion/react';

export default function Footer() {
  const productLinks = [
    { name: 'Upload Resume', path: '/upload-resume', icon: FileText },
    { name: 'Jobs', path: '/jobs', icon: Briefcase },
    { name: 'Candidates', path: '/results', icon: Users },
    { name: 'Interview Analyzer', path: '/interview-analyzer', icon: Mic },
    { name: 'Dashboard', path: '/recruiter/dashboard', icon: BarChart3 },
  ];

  const features = [
    { name: 'Resume Parsing', description: 'Deterministic NER entity extraction' },
    { name: 'Semantic Matching', description: 'Dense vector similarity' },
    { name: 'Interview Evaluation', description: 'Speech analysis & sentiment' },
    { name: 'Pipeline Management', description: 'Candidate tracking & scorecards' },
  ];

  const socialLinks = [
    { name: 'GitHub', icon: Github, href: '#', label: 'GitHub' },
    { name: 'LinkedIn', icon: Linkedin, href: '#', label: 'LinkedIn' },
    { name: 'Email', icon: Mail, href: 'mailto:hello@hireq.com', label: 'Email' },
  ];

  return (
    <footer className="relative bg-[#EDEAE5] dark:bg-[#1E1E1E] text-[#787570] dark:text-[#9F9F9F] mt-auto border-t border-[#EBE8E1] dark:border-[#363636] overflow-hidden select-none">
      {/* Background Watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-0">
        <span
          className="recruiter-footer-watermark font-serif text-[100px] sm:text-[150px] md:text-[200px] lg:text-[240px] font-normal tracking-tight leading-none select-none pointer-events-none"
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
              <span className="text-[#787570] dark:text-[#9F9F9F]">Recruiter Engine Active</span>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#787570] dark:text-[#9F9F9F]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Enterprise Data Protected</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Section */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/home" className="inline-flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-[#18181B] dark:bg-white flex items-center justify-center text-white dark:text-[#18181B] shadow-xs transition-transform group-hover:scale-105">
                <Brain className="h-4 w-4" />
              </div>
              <span className="font-bold text-[19px] text-[#1A1915] dark:text-[#EDEDED] tracking-tight">
                hireq
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#E5E1D8] dark:bg-[#2F2F31] text-[#787570] dark:text-[#9F9F9F] border border-[#EBE8E1] dark:border-[#363636]">
                Recruiter
              </span>
            </Link>

            <p className="text-[#787570] dark:text-[#9F9F9F] text-[13px] leading-relaxed max-w-xs">
              Deterministic resume parsing, vector-based candidate matching, and automated interview intelligence for sovereign hiring teams.
            </p>

            {/* Social Links */}
            <div className="flex items-center gap-2 pt-1">
              {socialLinks.map((social) => (
                <motion.a
                  key={social.name}
                  href={social.href}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="p-2 bg-[#FCFBF9] hover:bg-[#E5E1D8] dark:bg-[#262626] dark:hover:bg-[#2F2F31] rounded-lg text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-all border border-[#EBE8E1] dark:border-[#363636]"
                  aria-label={social.label}
                >
                  <social.icon className="h-4 w-4" />
                </motion.a>
              ))}
            </div>
          </div>

          {/* Product Links */}
          <div className="lg:col-span-3">
            <h3 className="text-[#1A1915] dark:text-[#EDEDED] text-xs font-mono uppercase tracking-[0.16em] mb-4">
              Recruiter Tools
            </h3>
            <ul className="space-y-2.5">
              {productLinks.map((item) => (
                <li key={item.path}>
                  <Link
                    href={item.path}
                    className="group flex items-center gap-2.5 text-[13px] text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors"
                  >
                    <item.icon className="h-3.5 w-3.5 text-[#9B978F] dark:text-[#707073] group-hover:text-[#1A1915] dark:group-hover:text-[#EDEDED] transition-colors" />
                    <span>{item.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Capabilities */}
          <div className="lg:col-span-3">
            <h3 className="text-[#1A1915] dark:text-[#EDEDED] text-xs font-mono uppercase tracking-[0.16em] mb-4">
              Evaluation Features
            </h3>
            <ul className="space-y-2.5">
              {features.map((feature) => (
                <li key={feature.name} className="group">
                  <div className="text-[13px] text-[#1A1915] dark:text-[#EDEDED] transition-colors">
                    {feature.name}
                  </div>
                  <div className="text-[11px] text-[#787570] dark:text-[#9F9F9F]">
                    {feature.description}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Actions */}
          <div className="lg:col-span-2">
            <h3 className="text-[#1A1915] dark:text-[#EDEDED] text-xs font-mono uppercase tracking-[0.16em] mb-4">
              Workspace
            </h3>
            <div className="space-y-2.5">
              <Link href="/upload-resume" className="block">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className="w-full py-2 px-3.5 bg-[#18181B] hover:bg-black dark:bg-[#EDEDED] dark:hover:bg-white text-white dark:text-[#1E1E1E] text-xs font-medium rounded-full transition-all shadow-xs"
                >
                  Upload Resumes
                </motion.button>
              </Link>
              <Link href="/jobs" className="block">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className="w-full py-2 px-3.5 bg-[#FCFBF9] hover:bg-[#E5E1D8] dark:bg-[#262626] dark:hover:bg-[#2F2F31] text-[#1A1915] dark:text-[#EDEDED] text-xs font-medium rounded-full transition-all border border-[#EBE8E1] dark:border-[#363636]"
                >
                  Manage Jobs
                </motion.button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="relative z-10 py-4 border-t border-[#EBE8E1] dark:border-[#363636] bg-[#E5E1D8]/60 dark:bg-[#1A1A1C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#787570] dark:text-[#9F9F9F]">
            <div>
              &copy; {new Date().getFullYear()} HireQ Technologies. All rights reserved.
            </div>
            <div className="flex items-center gap-4 text-xs">
              <Link href="#" className="hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors">Privacy</Link>
              <Link href="#" className="hover:text-[#1A1915] dark:hover:text-[#EDEDED] transition-colors">Terms</Link>
              <Link
                href="/candidate/login"
                className="group inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FCFBF9] hover:bg-[#E5E1D8] border border-[#EBE8E1] dark:bg-[#2F2F31] dark:hover:bg-[#363638] dark:border-[#363636] text-[11px] text-[#1A1915] dark:text-[#EDEDED] transition-colors"
              >
                <span>Candidate Portal</span>
                <ArrowUpRight className="h-3 w-3 text-[#787570] dark:text-[#9F9F9F] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
