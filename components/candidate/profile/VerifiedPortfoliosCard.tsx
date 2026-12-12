'use client';

import { Link as LinkIcon, Globe, ArrowUpRight } from 'lucide-react';
import { Github, Linkedin } from '@/components/ui/SocialIcons';
import { motion } from 'motion/react';

interface VerifiedPortfoliosCardProps {
  website: string;
  linkedin: string;
  github: string;
  onWebsiteChange: (val: string) => void;
  onLinkedinChange: (val: string) => void;
  onGithubChange: (val: string) => void;
}

export default function VerifiedPortfoliosCard({
  website,
  linkedin,
  github,
  onWebsiteChange,
  onLinkedinChange,
  onGithubChange,
}: VerifiedPortfoliosCardProps) {
  return (
    <motion.div
      id="section-portfolios"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6 space-y-4"
    >
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
          <LinkIcon className="h-4 w-4" />
        </div>
        <div>
          <h3 className="font-serif text-base font-normal text-[#18181B] dark:text-[#EDEDED]">
            Links & Portfolio
          </h3>
          <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
            Add your personal website, LinkedIn, or GitHub profile
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {/* Website / Portfolio */}
        <div className="space-y-1">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-[#A1A1AA]" />
            Website / Portfolio
          </label>
          <div className="relative">
            <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A] pointer-events-none" />
            <input
              type="url"
              value={website}
              onChange={(e) => onWebsiteChange(e.target.value)}
              placeholder="https://yourname.dev"
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors font-mono"
            />
          </div>
        </div>

        {/* LinkedIn */}
        <div className="space-y-1">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1.5">
            <Linkedin className="h-3.5 w-3.5 text-[#A1A1AA]" />
            LinkedIn Profile
          </label>
          <div className="relative">
            <Linkedin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A] pointer-events-none" />
            <input
              type="url"
              value={linkedin}
              onChange={(e) => onLinkedinChange(e.target.value)}
              placeholder="https://linkedin.com/in/username"
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors font-mono"
            />
          </div>
        </div>

        {/* GitHub */}
        <div className="space-y-1">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1.5">
            <Github className="h-3.5 w-3.5 text-[#A1A1AA]" />
            GitHub Profile
          </label>
          <div className="relative">
            <Github className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A] pointer-events-none" />
            <input
              type="url"
              value={github}
              onChange={(e) => onGithubChange(e.target.value)}
              placeholder="https://github.com/username"
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors font-mono"
            />
          </div>
        </div>
      </div>

      {/* Saved Links */}
      {(website || linkedin || github) && (
        <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#363636]">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-2">
            Saved Links
          </p>
          <div className="flex flex-wrap gap-2">
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] font-mono text-xs text-[#18181B] dark:text-[#EDEDED] hover:border-[#18181B] dark:hover:border-[#FAFAFA] transition-all shadow-2xs"
              >
                <Globe className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Portfolio</span>
                <ArrowUpRight className="h-3 w-3 text-[#71717A]" />
              </a>
            )}
            {linkedin && (
              <a
                href={linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] font-mono text-xs text-[#18181B] dark:text-[#EDEDED] hover:border-[#18181B] dark:hover:border-[#FAFAFA] transition-all shadow-2xs"
              >
                <Linkedin className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span>LinkedIn</span>
                <ArrowUpRight className="h-3 w-3 text-[#71717A]" />
              </a>
            )}
            {github && (
              <a
                href={github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] font-mono text-xs text-[#18181B] dark:text-[#EDEDED] hover:border-[#18181B] dark:hover:border-[#FAFAFA] transition-all shadow-2xs"
              >
                <Github className="h-3.5 w-3.5 text-[#18181B] dark:text-[#EDEDED]" />
                <span>GitHub</span>
                <ArrowUpRight className="h-3 w-3 text-[#71717A]" />
              </a>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
