'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Briefcase,
  MapPin,
  GraduationCap,
  Globe,
  Compass,
  Calendar,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
  Lock,
} from 'lucide-react';
import { Github, Linkedin } from '@/components/ui/SocialIcons';
import { getPublicCandidateProfile, type PublicCandidateProfile } from '@/lib/api';

const AVAILABILITY_BADGE: Record<string, { label: string; dot: string; style: string }> = {
  active: {
    label: 'Actively Looking for Roles',
    dot: 'bg-emerald-500',
    style: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50',
  },
  open: {
    label: 'Open to Opportunities',
    dot: 'bg-amber-500',
    style: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50',
  },
  unavailable: {
    label: 'Not Currently Looking',
    dot: 'bg-zinc-400',
    style: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700',
  },
};

const NOTICE_LABEL: Record<string, string> = {
  immediate: 'Immediate Availability',
  '2weeks': '2 Weeks Notice',
  '30days': '30 Days Notice',
  exploring: 'Exploring Timeline',
};

export default function PublicCandidateProfilePage() {
  const params = useParams();
  const slug = (params?.slug as string) || '';
  const [profile, setProfile] = useState<PublicCandidateProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }
    let mounted = true;
    getPublicCandidateProfile(slug)
      .then((data) => {
        if (mounted) setProfile(data);
      })
      .catch(() => {
        if (mounted) setNotFound(true);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#18181B] dark:border-[#EDEDED] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-mono text-xs uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
            Loading Public Dossier...
          </p>
        </div>
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-8 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center mx-auto mb-4 text-[#71717A]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-editorial-serif text-2xl text-[#18181B] dark:text-white mb-2">
            Profile Private or Unavailable
          </h1>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-6 leading-relaxed">
            This candidate profile either does not exist or has public sharing turned off by its owner.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] text-xs font-medium transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to HireQ
          </Link>
        </div>
      </div>
    );
  }

  const avail = AVAILABILITY_BADGE[profile.availability_status || 'active'] || AVAILABILITY_BADGE.active;
  const initial = profile.name?.trim() ? profile.name.trim().charAt(0).toUpperCase() : 'C';

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED]">
      <header className="border-b border-[#E5E7EB] dark:border-[#363636] bg-[#FCFBF9]/90 dark:bg-[#1E1E1E]/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 font-bold text-sm tracking-tight">
            <span className="w-6 h-6 rounded-md bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] flex items-center justify-center text-xs">
              H
            </span>
            <span>hireq</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Public Candidate Profile
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Identity Hero Card */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-[#EDEAE5] via-[#F4F4F5] to-[#EDEAE5] dark:from-[#18181B] dark:via-[#22232A] dark:to-[#18181B] border-b border-[#E5E7EB] dark:border-[#363636] flex items-end justify-end p-4">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono border ${avail.style}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${avail.dot}`} />
              {avail.label}
            </span>
          </div>
          <div className="px-6 sm:px-8 pb-7">
            <div className="-mt-10 mb-4 flex items-end justify-between gap-4">
              <div className="w-20 h-20 rounded-2xl bg-[#18181B] dark:bg-[#FAFAFA] text-white dark:text-[#18181B] border-4 border-white dark:border-[#262626] flex items-center justify-center font-editorial-serif text-3xl shadow-sm">
                {initial}
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.website && (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] font-mono text-xs hover:border-[#18181B] dark:hover:border-white transition-colors"
                  >
                    <Globe className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Portfolio
                    <ArrowUpRight className="h-3 w-3 text-[#71717A]" />
                  </a>
                )}
                {profile.linkedin && (
                  <a
                    href={profile.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] font-mono text-xs hover:border-[#18181B] dark:hover:border-white transition-colors"
                  >
                    <Linkedin className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                    LinkedIn
                    <ArrowUpRight className="h-3 w-3 text-[#71717A]" />
                  </a>
                )}
                {profile.github && (
                  <a
                    href={profile.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] font-mono text-xs hover:border-[#18181B] dark:hover:border-white transition-colors"
                  >
                    <Github className="h-3.5 w-3.5" />
                    GitHub
                    <ArrowUpRight className="h-3 w-3 text-[#71717A]" />
                  </a>
                )}
              </div>
            </div>

            <h1 className="font-editorial-serif text-3xl text-[#18181B] dark:text-white tracking-tight">
              {profile.name}
            </h1>
            {profile.title && (
              <p className="text-sm font-mono text-[#71717A] dark:text-[#9F9F9F] mt-1 flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5" />
                {profile.title}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 mt-4 text-xs text-[#71717A] dark:text-[#9F9F9F] font-mono">
              {profile.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.location}
                </span>
              )}
              {typeof profile.experience_years === 'number' && profile.experience_years > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  {profile.experience_years}+ years experience
                </span>
              )}
              {profile.work_modality && (
                <span className="inline-flex items-center gap-1 capitalize">
                  <Compass className="h-3.5 w-3.5" />
                  {profile.work_modality}
                </span>
              )}
              {profile.notice_period && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {NOTICE_LABEL[profile.notice_period] || profile.notice_period}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bio & Credentials */}
        {profile.bio && (
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-6 shadow-xs">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-2">
              Executive Summary
            </h2>
            <p className="text-sm leading-relaxed text-[#18181B] dark:text-[#EDEDED] whitespace-pre-line">
              {profile.bio}
            </p>
          </section>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Skills */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-6 shadow-xs">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-3">
              Verified Technical Skills
            </h2>
            {profile.skills && profile.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-lg text-xs font-mono bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#71717A]">No skills listed.</p>
            )}
          </section>

          {/* Education & Work Preferences */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-6 shadow-xs space-y-4">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
              Education & Work Preferences
            </h2>
            {profile.education && (
              <div className="flex items-start gap-2.5 text-sm">
                <GraduationCap className="h-4 w-4 text-[#71717A] mt-0.5 flex-shrink-0" />
                <span>{profile.education}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-2 text-xs font-mono pt-1">
              <span className="px-2.5 py-1 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
                Relocation: {profile.open_to_relocate ? 'Open' : 'Local Only'}
              </span>
              {profile.work_modality && (
                <span className="px-2.5 py-1 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] capitalize">
                  Preference: {profile.work_modality}
                </span>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
