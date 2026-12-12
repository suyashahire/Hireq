'use client';

import { Pencil, MapPin, Mail, Phone, Briefcase, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';

interface CandidateIdentityCardProps {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  experienceYears: number;
  education: string;
  skillsCount: number;
  onAvatarClick?: () => void;
  onPreviewClick?: () => void;
}

export default function CandidateIdentityCard({
  name,
  title,
  email,
  phone,
  location,
  experienceYears,
  education,
  skillsCount,
  onAvatarClick,
  onPreviewClick,
}: CandidateIdentityCardProps) {
  const initial = name?.trim() ? name.trim().charAt(0).toUpperCase() : 'C';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs overflow-hidden"
    >
      {/* Editorial Card Banner */}
      <div className="h-24 bg-gradient-to-r from-[#F4F4F5] via-[#E4E4E7] to-[#F4F4F5] dark:from-[#18181B] dark:via-[#202129] dark:to-[#18181B] border-b border-[#E5E7EB] dark:border-[#363636] relative flex items-end justify-end p-3">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-[#262626]/80 backdrop-blur-md border border-[#E5E7EB] dark:border-[#363636] font-mono text-[10px] text-[#71717A] dark:text-[#9F9F9F]">
          <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
          <span>Verified Candidate</span>
        </div>
      </div>

      <div className="px-6 pb-6">
        {/* Monogram Squircle with Active Indicator */}
        <div className="relative -mt-12 mb-4 flex items-end justify-between">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] border-4 border-white dark:border-[#12131A] flex items-center justify-center font-serif text-3xl font-normal shadow-md">
              {initial}
            </div>
            <span
              className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#12131A]"
              title="Active in hiring network"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAvatarClick}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[#71717A] hover:text-[#18181B] dark:hover:text-[#FAFAFA] font-mono text-xs transition-colors"
              title="Jump to contact details"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Info</span>
            </button>
          </div>
        </div>

        {/* Identity Headings */}
        <div className="space-y-1">
          <h2 className="font-serif text-xl sm:text-2xl font-normal text-[#18181B] dark:text-[#EDEDED]">
            {name || 'Candidate Name'}
          </h2>
          <p className="text-xs font-mono text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1.5">
            <Briefcase className="h-3 w-3 text-[#A1A1AA]" />
            {title || 'Professional Title not specified'}
          </p>
        </div>

        {/* Contact Strip */}
        <div className="mt-4 pt-4 border-t border-[#E5E7EB] dark:border-[#363636] space-y-2 text-xs">
          {email && (
            <div className="flex items-center gap-2 text-[#71717A] dark:text-[#9F9F9F]">
              <Mail className="h-3.5 w-3.5 text-[#A1A1AA] flex-shrink-0" />
              <span className="font-mono text-[11px] truncate">{email}</span>
            </div>
          )}
          {phone ? (
            <div className="flex items-center gap-2 text-[#71717A] dark:text-[#9F9F9F]">
              <Phone className="h-3.5 w-3.5 text-[#A1A1AA] flex-shrink-0" />
              <span className="font-mono text-[11px]">{phone}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[#A1A1AA] dark:text-[#52525B]">
              <Phone className="h-3.5 w-3.5 flex-shrink-0" />
              <span className="font-mono text-[11px] italic">No direct phone added</span>
            </div>
          )}
          {location ? (
            <div className="flex items-center gap-2 text-[#71717A] dark:text-[#9F9F9F]">
              <MapPin className="h-3.5 w-3.5 text-[#A1A1AA] flex-shrink-0" />
              <span className="text-[11px]">{location}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[#A1A1AA] dark:text-[#52525B]">
              <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
              <span className="text-[11px] italic">No primary location set</span>
            </div>
          )}
        </div>

        {/* Key Indicators Ribbon */}
        <div className="mt-4 pt-4 border-t border-[#E5E7EB] dark:border-[#363636] grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
            <p className="font-mono text-sm font-semibold text-[#18181B] dark:text-[#EDEDED]">
              {experienceYears > 0 ? `${experienceYears}y` : '0y'}
            </p>
            <p className="font-mono text-[9px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
              Experience
            </p>
          </div>
          <div className="p-2 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
            <p className="font-mono text-sm font-semibold text-[#18181B] dark:text-[#EDEDED]">
              {skillsCount}
            </p>
            <p className="font-mono text-[9px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
              Skills
            </p>
          </div>
          <div className="p-2 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
            <p className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              Active
            </p>
            <p className="font-mono text-[9px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
              Pipeline
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
