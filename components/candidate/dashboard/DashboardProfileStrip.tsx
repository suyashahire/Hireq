'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  User,
  FileText,
  Briefcase,
  Award,
  Compass,
  Link2,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  X,
  ArrowUpRight,
  Save,
  RotateCcw,
  Globe,
  MapPin,
  Phone,
  Mail,
  Sparkles,
} from 'lucide-react';
import {
  updateCandidateProfile,
  type CandidateProfile,
  type AvailabilityStatusType,
  type WorkModalityType,
  type NoticePeriodType,
} from '@/lib/api';

export type ProfileTabId =
  | 'overview'
  | 'contact'
  | 'summary'
  | 'experience'
  | 'skills'
  | 'preferences'
  | 'links';

interface DashboardProfileStripProps {
  profile: CandidateProfile | null;
  fallbackUser?: { name?: string; email?: string } | null;
  activeTab?: ProfileTabId;
  onActiveTabChange?: (tab: ProfileTabId) => void;
  isExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  onProfileUpdated: (updated: CandidateProfile) => void;
}

const PROFILE_TABS: Array<{
  id: ProfileTabId;
  label: string;
  icon: typeof User;
}> = [
  { id: 'overview', label: 'Overview', icon: User },
  { id: 'contact', label: 'Contact & Personal Info', icon: Phone },
  { id: 'summary', label: 'Professional Summary', icon: FileText },
  { id: 'experience', label: 'Experience & Education', icon: Briefcase },
  { id: 'skills', label: 'Skills', icon: Award },
  { id: 'preferences', label: 'Work Preferences', icon: Compass },
  { id: 'links', label: 'Links & Visibility', icon: Link2 },
];

const SUGGESTED_SKILLS = [
  'TypeScript',
  'Python',
  'React',
  'Next.js',
  'FastAPI',
  'PostgreSQL',
  'AWS',
  'Docker',
];

const SUMMARY_PROMPTS = [
  'Led full-stack web architecture and API reliability improvements.',
  'Built scalable data pipelines and automated developer workflows.',
  'Collaborated across product and design to ship high-impact releases.',
];

const INPUT_CLASS =
  'w-full px-3 py-2 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors';

const LABEL_CLASS =
  'block font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-1';

interface ProfileDraft {
  name: string;
  email: string;
  phone: string;
  location: string;
  title: string;
  bio: string;
  experience_years: number;
  education: string;
  skills: string[];
  availability_status: AvailabilityStatusType;
  work_modality: WorkModalityType;
  open_to_relocate: boolean;
  notice_period: NoticePeriodType;
  target_compensation: string;
  website: string;
  linkedin: string;
  github: string;
  is_public_profile: boolean;
  public_slug: string;
}

function toDraft(
  profile: CandidateProfile | null,
  fallbackUser?: { name?: string; email?: string } | null
): ProfileDraft {
  return {
    name: profile?.name || fallbackUser?.name || '',
    email: profile?.email || fallbackUser?.email || '',
    phone: profile?.phone || '',
    location: profile?.location || '',
    title: profile?.title || '',
    bio: profile?.bio || '',
    experience_years: profile?.experience_years ?? 0,
    education: profile?.education || '',
    skills: Array.isArray(profile?.skills) ? profile.skills : [],
    availability_status: (profile?.availability_status || 'active') as AvailabilityStatusType,
    work_modality: (profile?.work_modality || 'remote') as WorkModalityType,
    open_to_relocate: profile?.open_to_relocate ?? true,
    notice_period: (profile?.notice_period || '2weeks') as NoticePeriodType,
    target_compensation: profile?.target_compensation || '',
    website: profile?.website || '',
    linkedin: profile?.linkedin || '',
    github: profile?.github || '',
    is_public_profile: Boolean(profile?.is_public_profile),
    public_slug: profile?.public_slug || '',
  };
}

export default function DashboardProfileStrip({
  profile,
  fallbackUser,
  activeTab: controlledTab,
  onActiveTabChange,
  isExpanded: controlledExpanded,
  onExpandedChange,
  onProfileUpdated,
}: DashboardProfileStripProps) {
  const [internalTab, setInternalTab] = useState<ProfileTabId>('overview');
  const [internalExpanded, setInternalExpanded] = useState(true);
  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(profile, fallbackUser));
  const [skillInput, setSkillInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const activeTab = controlledTab ?? internalTab;
  const isExpanded = controlledExpanded ?? internalExpanded;

  const setActiveTab = (tab: ProfileTabId) => {
    if (onActiveTabChange) onActiveTabChange(tab);
    else setInternalTab(tab);
  };

  const setExpanded = (next: boolean) => {
    if (onExpandedChange) onExpandedChange(next);
    else setInternalExpanded(next);
  };

  const baseline = useMemo(() => toDraft(profile, fallbackUser), [profile, fallbackUser]);

  useEffect(() => {
    setDraft(baseline);
  }, [baseline]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(baseline),
    [draft, baseline]
  );

  const updateField = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => {
    setSaveMessage(null);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleTabClick = (tabId: ProfileTabId) => {
    if (activeTab === tabId && isExpanded) {
      setExpanded(false);
      return;
    }
    setActiveTab(tabId);
    if (!isExpanded) setExpanded(true);
  };

  const hasSkill = (candidate: string) =>
    draft.skills.some((s) => s.trim().toLowerCase() === candidate.trim().toLowerCase());

  const handleAddSkill = (raw?: string) => {
    const val = (raw ?? skillInput).trim();
    if (!val || hasSkill(val)) return;
    updateField('skills', [...draft.skills, val]);
    if (!raw) setSkillInput('');
  };

  const handleRemoveSkill = (target: string) => {
    updateField(
      'skills',
      draft.skills.filter((s) => s !== target)
    );
  };

  const handleDiscard = () => {
    setDraft(baseline);
    setSaveMessage(null);
  };

  const handleSave = async () => {
    setSaveMessage(null);
    try {
      setIsSaving(true);
      const updated = await updateCandidateProfile({
        name: draft.name,
        phone: draft.phone,
        location: draft.location,
        title: draft.title,
        bio: draft.bio,
        experience_years: draft.experience_years,
        education: draft.education,
        skills: draft.skills,
        availability_status: draft.availability_status,
        work_modality: draft.work_modality,
        open_to_relocate: draft.open_to_relocate,
        notice_period: draft.notice_period,
        target_compensation: draft.target_compensation,
        website: draft.website,
        linkedin: draft.linkedin,
        github: draft.github,
        is_public_profile: draft.is_public_profile,
        public_slug: draft.public_slug.trim() ? draft.public_slug.trim() : undefined,
      });
      onProfileUpdated(updated);
      setSaveMessage({ type: 'success', text: 'Profile saved.' });
      setTimeout(() => setSaveMessage(null), 3500);
    } catch (err) {
      setSaveMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save profile changes',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const initial = (draft.name || 'C').trim().charAt(0).toUpperCase();
  const availabilityLabels: Record<AvailabilityStatusType, string> = {
    active: 'Actively Looking',
    open: 'Open to Opportunities',
    unavailable: 'Not Looking',
  };
  const arrangementLabels: Record<WorkModalityType, string> = {
    remote: 'Remote',
    hybrid: 'Hybrid',
    onsite: 'On-site',
  };

  return (
    <section
      id="dashboard-profile-strip"
      className="mb-6 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs overflow-hidden"
    >
      {/* Horizontally Scrollable Tab Header */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-[#E5E7EB] dark:border-[#363636] bg-[#FAFAFA] dark:bg-[#202022] flex items-center gap-2">
        <div
          role="tablist"
          aria-label="Profile sections"
          className="flex-1 flex items-center gap-1.5 overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden"
        >
          {PROFILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id && isExpanded;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => handleTabClick(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all border ${
                  isActive
                    ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#EDEDED] dark:text-[#18181B] dark:border-[#EDEDED] shadow-2xs'
                    : 'bg-white dark:bg-[#262626] text-[#71717A] dark:text-[#A1A1AA] border-[#E5E7EB] dark:border-[#363636] hover:text-[#18181B] dark:hover:text-white hover:border-zinc-300 dark:hover:border-zinc-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0 pl-1 border-l border-[#E5E7EB] dark:border-[#363636]">
          <Link
            href="/candidate/profile"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#2E2E30] transition-colors whitespace-nowrap"
          >
            Full Page
            <ArrowUpRight className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => setExpanded(!isExpanded)}
            aria-label={isExpanded ? 'Collapse profile panel' : 'Expand profile panel'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#2E2E30] transition-colors"
          >
            <span className="hidden md:inline">{isExpanded ? 'Hide' : 'Show'}</span>
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Profile View / Inline Edit Content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="p-4 sm:p-5"
          >
            {activeTab === 'overview' && (
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#18181B] flex items-center justify-center font-serif text-lg flex-shrink-0">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm sm:text-base font-semibold text-[#18181B] dark:text-white truncate">
                        {draft.name || 'Add your name'}
                      </h2>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {availabilityLabels[draft.availability_status]}
                      </span>
                    </div>
                    <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] truncate mt-0.5">
                      {draft.title || 'Add current role title'}
                      {draft.experience_years > 0 ? ` · ${draft.experience_years} yrs exp` : ''}
                      {draft.education ? ` · ${draft.education}` : ''}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                      {draft.email && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Mail className="h-3 w-3" /> {draft.email}
                        </span>
                      )}
                      {draft.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {draft.phone}
                        </span>
                      )}
                      {draft.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {draft.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Compass className="h-3 w-3" /> {arrangementLabels[draft.work_modality]}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                  {draft.skills.slice(0, 4).map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 rounded-lg text-[10px] font-mono bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] text-[#18181B] dark:text-[#EDEDED]"
                    >
                      {skill}
                    </span>
                  ))}
                  {draft.skills.length > 4 && (
                    <button
                      type="button"
                      onClick={() => handleTabClick('skills')}
                      className="px-2 py-0.5 rounded-lg text-[10px] font-mono text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
                    >
                      +{draft.skills.length - 4} more
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTabClick('contact')}
                    className="ml-1 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] text-[#18181B] dark:text-white hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors"
                  >
                    Edit Sections
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'contact' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Full Name</label>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="e.g. Alex Rivera"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Primary Email</label>
                  <input
                    type="email"
                    disabled
                    value={draft.email}
                    className={`${INPUT_CLASS} opacity-65 cursor-not-allowed font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Phone Number</label>
                  <input
                    type="tel"
                    value={draft.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+1 (555) 019-2834"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Location</label>
                  <input
                    type="text"
                    value={draft.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    placeholder="e.g. Bengaluru, India"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            )}

            {activeTab === 'summary' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className={LABEL_CLASS}>Professional Summary</label>
                  <span className="font-mono text-[10px] text-[#71717A] dark:text-[#9F9F9F]">
                    {draft.bio.length}/500
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={draft.bio}
                  onChange={(e) => updateField('bio', e.target.value)}
                  placeholder="Summarize your experience, core technical strengths, and key outcomes..."
                  className={`${INPUT_CLASS} resize-none leading-relaxed`}
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                    Prompts:
                  </span>
                  {SUMMARY_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() =>
                        updateField(
                          'bio',
                          (draft.bio ? `${draft.bio.trim()} ${prompt}` : prompt).slice(0, 500)
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[10px] text-[#71717A] hover:text-[#18181B] dark:hover:text-white transition-colors"
                    >
                      <Sparkles className="h-2.5 w-2.5 text-amber-500" />
                      <span className="truncate max-w-[260px]">{prompt}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'experience' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Current Role / Title</label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="e.g. Senior Software Engineer"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Years of Experience</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateField('experience_years', Math.max(0, draft.experience_years - 1))
                      }
                      className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-xs font-mono hover:border-zinc-400"
                    >
                      −
                    </button>
                    <div className="flex-1 text-center py-2 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-xs font-mono font-semibold">
                      {draft.experience_years} {draft.experience_years === 1 ? 'Year' : 'Years'}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateField('experience_years', Math.min(50, draft.experience_years + 1))
                      }
                      className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-xs font-mono hover:border-zinc-400"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Degree & Institution</label>
                  <input
                    type="text"
                    value={draft.education}
                    onChange={(e) => updateField('education', e.target.value)}
                    placeholder="e.g. B.Tech Computer Science — IIT"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            )}

            {activeTab === 'skills' && (
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSkill();
                      }
                    }}
                    placeholder="Add a skill and press Enter (e.g. Kubernetes, GraphQL)"
                    className={`${INPUT_CLASS} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSkill()}
                    disabled={!skillInput.trim()}
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#18181B] disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Skill
                  </button>
                </div>

                {draft.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {draft.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] text-xs font-mono"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill)}
                          aria-label={`Remove ${skill}`}
                          className="text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
                    Suggested:
                  </span>
                  {SUGGESTED_SKILLS.map((s) => {
                    const added = hasSkill(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={added}
                        onClick={() => handleAddSkill(s)}
                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono ${
                          added
                            ? 'opacity-50 border-transparent bg-[#E5E7EB] dark:bg-[#27272A]'
                            : 'border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400'
                        }`}
                      >
                        {added ? s : `+ ${s}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'preferences' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Availability</label>
                  <select
                    value={draft.availability_status}
                    onChange={(e) =>
                      updateField('availability_status', e.target.value as AvailabilityStatusType)
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="active">Actively Looking</option>
                    <option value="open">Open to Opportunities</option>
                    <option value="unavailable">Not Looking</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Work Arrangement</label>
                  <select
                    value={draft.work_modality}
                    onChange={(e) =>
                      updateField('work_modality', e.target.value as WorkModalityType)
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">On-site</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Notice Period</label>
                  <select
                    value={draft.notice_period}
                    onChange={(e) =>
                      updateField('notice_period', e.target.value as NoticePeriodType)
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="immediate">Immediate</option>
                    <option value="2weeks">2 Weeks</option>
                    <option value="30days">30 Days</option>
                    <option value="exploring">Exploring</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Relocation</label>
                  <button
                    type="button"
                    onClick={() => updateField('open_to_relocate', !draft.open_to_relocate)}
                    className={`w-full py-2 px-3 rounded-xl border text-xs font-mono text-center transition-colors ${
                      draft.open_to_relocate
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : 'bg-[#F8F9FD] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#363636] text-[#71717A]'
                    }`}
                  >
                    {draft.open_to_relocate ? 'Open to Relocate' : 'Not Relocating'}
                  </button>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Target Base Salary</label>
                  <input
                    type="text"
                    value={draft.target_compensation}
                    onChange={(e) => updateField('target_compensation', e.target.value)}
                    placeholder="e.g. $180k – $220k or 24 LPA"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              </div>
            )}

            {activeTab === 'links' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={LABEL_CLASS}>Website / Portfolio</label>
                    <input
                      type="url"
                      value={draft.website}
                      onChange={(e) => updateField('website', e.target.value)}
                      placeholder="https://yourname.dev"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>LinkedIn</label>
                    <input
                      type="url"
                      value={draft.linkedin}
                      onChange={(e) => updateField('linkedin', e.target.value)}
                      placeholder="https://linkedin.com/in/username"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>GitHub</label>
                    <input
                      type="url"
                      value={draft.github}
                      onChange={(e) => updateField('github', e.target.value)}
                      placeholder="https://github.com/username"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5E7EB] dark:border-[#363636]">
                  <label className="inline-flex items-center gap-2 text-xs text-[#18181B] dark:text-[#EDEDED] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.is_public_profile}
                      onChange={(e) => updateField('is_public_profile', e.target.checked)}
                      className="rounded border-[#E5E7EB]"
                    />
                    <Globe className="h-3.5 w-3.5 text-[#71717A]" />
                    <span>Enable public read-only profile URL</span>
                  </label>

                  {draft.is_public_profile && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-[#71717A]">/u/</span>
                      <input
                        type="text"
                        value={draft.public_slug}
                        onChange={(e) =>
                          updateField(
                            'public_slug',
                            e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')
                          )
                        }
                        placeholder="custom-slug"
                        className="px-2.5 py-1.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-lg text-xs font-mono w-44"
                      />
                      {draft.public_slug && !isDirty && (
                        <Link
                          href={`/u/${draft.public_slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#363636] text-[11px] font-mono hover:border-[#18181B] dark:hover:border-white"
                        >
                          View
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Shared Inline Save / Status Footer */}
            {(isDirty || saveMessage) && (
              <div className="mt-3 pt-3 border-t border-[#E5E7EB] dark:border-[#363636] flex flex-wrap items-center justify-between gap-2">
                <div>
                  {saveMessage ? (
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-mono ${
                        saveMessage.type === 'success'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {saveMessage.type === 'success' && <Check className="h-3.5 w-3.5" />}
                      {saveMessage.text}
                    </span>
                  ) : (
                    <span className="text-xs font-mono text-amber-600 dark:text-amber-400">
                      Unsaved changes
                    </span>
                  )}
                </div>

                {isDirty && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDiscard}
                      disabled={isSaving}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] text-xs font-mono text-[#71717A] hover:text-[#18181B] dark:hover:text-white disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Discard
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#18181B] text-white dark:bg-[#EDEDED] dark:text-[#18181B] text-xs font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {isSaving ? 'Saving…' : 'Save Changes'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
