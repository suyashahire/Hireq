'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle2, Globe, ArrowUpRight, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import * as api from '@/lib/api';
import {
  CandidateDossierHeader,
  CandidateIdentityCard,
  ProfileReadinessGauge,
  CareerPreferencesCard,
  BasicIdentityCard,
  ExecutiveBioCard,
  ExperienceCredentialsCard,
  SkillsTaxonomyCard,
  VerifiedPortfoliosCard,
  FloatingSaveBar,
  CompletenessItemData,
  AvailabilityStatus,
  type WorkModality,
  type NoticePeriod,
} from '@/components/candidate/profile';

interface ProfileState {
  name: string;
  email: string;
  phone: string;
  location: string;
  title: string;
  bio: string;
  website: string;
  linkedin: string;
  github: string;
  experience_years: number;
  education: string;
  skills: string[];
  availability_status: AvailabilityStatus;
  work_modality: WorkModality;
  open_to_relocate: boolean;
  notice_period: NoticePeriod;
  target_compensation: string;
  is_public_profile: boolean;
  public_slug: string;
}

export default function CandidateProfilePage() {
  const { user, setUser, primaryAtsScore, setPrimaryAtsScore } = useStore();

  const [profile, setProfile] = useState<ProfileState>({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    location: '',
    title: '',
    bio: '',
    website: '',
    linkedin: '',
    github: '',
    experience_years: 0,
    education: '',
    skills: [],
    availability_status: 'active',
    work_modality: 'remote',
    open_to_relocate: true,
    notice_period: '2weeks',
    target_compensation: '',
    is_public_profile: false,
    public_slug: '',
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const data = await api.getCandidateProfile();
      setProfile({
        name: data.name || user?.name || '',
        email: data.email || user?.email || '',
        phone: data.phone || '',
        location: data.location || '',
        title: data.title || '',
        bio: data.bio || '',
        website: data.website || '',
        linkedin: data.linkedin || '',
        github: data.github || '',
        experience_years: data.experience_years || 0,
        education: data.education || '',
        skills: Array.isArray(data.skills) ? data.skills : [],
        availability_status: (data.availability_status || 'active') as AvailabilityStatus,
        work_modality: (data.work_modality || 'remote') as WorkModality,
        open_to_relocate: data.open_to_relocate ?? true,
        notice_period: (data.notice_period || '2weeks') as NoticePeriod,
        target_compensation: data.target_compensation || '',
        is_public_profile: Boolean(data.is_public_profile),
        public_slug: data.public_slug || '',
      });
      setHasChanges(false);

      if (primaryAtsScore === null) {
        api
          .getCandidateResumes()
          .then((list) => {
            const primary = list.find((r) => r.is_primary) || list[0];
            if (primary?.id) {
              return api.getResumeInsights(primary.id);
            }
            return null;
          })
          .then((ins) => {
            if (ins && typeof ins.match_score === 'number') {
              const avg = Math.round(
                (ins.match_score + ins.keyword_coverage + ins.formatting_health) / 3
              );
              setPrimaryAtsScore(avg);
            }
          })
          .catch(() => {});
      }
    } catch {
      if (user) {
        setProfile((prev) => ({
          ...prev,
          name: user.name || prev.name,
          email: user.email || prev.email,
        }));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleFieldChange = <K extends keyof ProfileState>(
    field: K,
    value: ProfileState[K]
  ) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleAddSkill = (skill: string) => {
    if (!profile.skills.includes(skill)) {
      setProfile((prev) => ({ ...prev, skills: [...prev.skills, skill] }));
      setHasChanges(true);
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setProfile((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');

    try {
      setIsSaving(true);
      const payload = {
        ...profile,
        public_slug: profile.public_slug.trim() ? profile.public_slug.trim() : undefined,
      };
      const updated = await api.updateCandidateProfile(payload);
      setProfile((prev) => ({
        ...prev,
        availability_status: (updated.availability_status || prev.availability_status) as AvailabilityStatus,
        work_modality: (updated.work_modality || prev.work_modality) as WorkModality,
        open_to_relocate: updated.open_to_relocate ?? prev.open_to_relocate,
        notice_period: (updated.notice_period || prev.notice_period) as NoticePeriod,
        target_compensation: updated.target_compensation ?? prev.target_compensation,
        is_public_profile: Boolean(updated.is_public_profile),
        public_slug: updated.public_slug || prev.public_slug,
      }));

      if (user && profile.name !== user.name) {
        setUser({ ...user, name: profile.name });
      }

      setSuccess('Profile updated successfully.');
      setHasChanges(false);
      setTimeout(() => setSuccess(''), 4500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update profile'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    fetchProfile();
  };

  const scrollToSection = (targetSectionId: string) => {
    const el = document.getElementById(targetSectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-2', 'ring-[#18181B]', 'dark:ring-[#FAFAFA]');
      setTimeout(() => {
        el.classList.remove('ring-2', 'ring-[#18181B]', 'dark:ring-[#FAFAFA]');
      }, 1500);
    }
  };

  // Completeness criteria
  const completenessItems: CompletenessItemData[] = [
    {
      id: 'name',
      label: 'Full Name',
      completed: !!profile.name.trim(),
      targetSectionId: 'section-identity',
    },
    {
      id: 'phone',
      label: 'Phone & Location',
      completed: !!profile.phone.trim() && !!profile.location.trim(),
      targetSectionId: 'section-identity',
    },
    {
      id: 'title',
      label: 'Professional Title',
      completed: !!profile.title.trim(),
      targetSectionId: 'section-credentials',
    },
    {
      id: 'bio',
      label: 'Professional Summary',
      completed: !!profile.bio.trim() && profile.bio.length >= 40,
      targetSectionId: 'section-bio',
    },
    {
      id: 'credentials',
      label: 'Experience & Education',
      completed: profile.experience_years > 0 && !!profile.education.trim(),
      targetSectionId: 'section-credentials',
    },
    {
      id: 'skills',
      label: 'Skills (≥ 3)',
      completed: profile.skills.length >= 3,
      targetSectionId: 'section-skills',
    },
    {
      id: 'links',
      label: 'Links & Portfolio',
      completed: !!profile.linkedin.trim() || !!profile.github.trim() || !!profile.website.trim(),
      targetSectionId: 'section-portfolios',
    },
  ];

  if (isLoading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#18181B] dark:border-[#FAFAFA] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-mono text-xs text-[#71717A] dark:text-[#9F9F9F]">
            Loading profile…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dossier Header */}
        <CandidateDossierHeader
          userName={profile.name || user?.name || 'Candidate'}
          availabilityStatus={profile.availability_status}
          onStatusChange={(val) => handleFieldChange('availability_status', val)}
          atsScore={primaryAtsScore}
          publicSlug={profile.public_slug || null}
          isPublicProfile={profile.is_public_profile}
        />

        {/* Global Floating Notification Alerts */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-800/40 flex items-start gap-3 shadow-xs"
            >
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-rose-700 dark:text-rose-300 flex-1 font-mono">{error}</p>
              <button
                type="button"
                onClick={() => setError('')}
                className="text-rose-500 hover:text-rose-700"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-between shadow-xs"
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                  {success}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSuccess('')}
                className="text-emerald-600 hover:text-emerald-800"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Symmetrical 12-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (5 Cols) — Sticky Identity & Readiness Rail */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            {/* Identity Card */}
            <CandidateIdentityCard
              name={profile.name}
              title={profile.title}
              email={profile.email}
              phone={profile.phone}
              location={profile.location}
              experienceYears={profile.experience_years}
              education={profile.education}
              skillsCount={profile.skills.length}
              onAvatarClick={() => scrollToSection('section-identity')}
            />

            {/* Dossier Readiness Gauge */}
            <ProfileReadinessGauge
              items={completenessItems}
              onItemClick={scrollToSection}
            />

            {/* Career & Work Preferences */}
            <CareerPreferencesCard
              modality={profile.work_modality}
              relocate={profile.open_to_relocate}
              notice={profile.notice_period}
              targetComp={profile.target_compensation}
              onModalityChange={(val) => handleFieldChange('work_modality', val)}
              onRelocateChange={(val) => handleFieldChange('open_to_relocate', val)}
              onNoticeChange={(val) => handleFieldChange('notice_period', val)}
              onTargetCompChange={(val) => handleFieldChange('target_compensation', val)}
            />
          </div>

          {/* Right Column (7 Cols) — Editable Dossier Sections */}
          <div className="lg:col-span-7 space-y-6">
            {/* Legal Identity & Coordinates */}
            <BasicIdentityCard
              name={profile.name}
              email={profile.email}
              phone={profile.phone}
              location={profile.location}
              onNameChange={(val) => handleFieldChange('name', val)}
              onPhoneChange={(val) => handleFieldChange('phone', val)}
              onLocationChange={(val) => handleFieldChange('location', val)}
            />

            {/* Executive Bio & Leadership Summary */}
            <ExecutiveBioCard
              bio={profile.bio}
              onChange={(val) => handleFieldChange('bio', val)}
            />

            {/* Experience & Credentials */}
            <ExperienceCredentialsCard
              title={profile.title}
              experienceYears={profile.experience_years}
              education={profile.education}
              onTitleChange={(val) => handleFieldChange('title', val)}
              onExperienceChange={(val) => handleFieldChange('experience_years', val)}
              onEducationChange={(val) => handleFieldChange('education', val)}
            />

            {/* Skills Taxonomy */}
            <SkillsTaxonomyCard
              skills={profile.skills}
              onAddSkill={handleAddSkill}
              onRemoveSkill={handleRemoveSkill}
            />

            {/* Portfolios & Verified Links */}
            <VerifiedPortfoliosCard
              website={profile.website}
              linkedin={profile.linkedin}
              github={profile.github}
              onWebsiteChange={(val) => handleFieldChange('website', val)}
              onLinkedinChange={(val) => handleFieldChange('linkedin', val)}
              onGithubChange={(val) => handleFieldChange('github', val)}
            />

            {/* Opt-In Public Shareable Dossier (/u/[slug]) */}
            <div
              id="section-visibility"
              className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-serif text-base font-normal text-[#18181B] dark:text-[#EDEDED]">
                      Public Shareable Profile
                    </h3>
                    <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
                      Opt in to share a read-only profile URL (omits email, phone, and applications)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.is_public_profile}
                  onClick={() => handleFieldChange('is_public_profile', !profile.is_public_profile)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
                    profile.is_public_profile
                      ? 'bg-emerald-600'
                      : 'bg-[#E4E4E7] dark:bg-[#3F3F46]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      profile.is_public_profile ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {profile.is_public_profile && (
                <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#363636] space-y-3">
                  <div className="space-y-1">
                    <label className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] block">
                      Custom URL Slug
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#71717A] dark:text-[#9F9F9F]">hireq.io/u/</span>
                      <input
                        type="text"
                        value={profile.public_slug}
                        onChange={(e) =>
                          handleFieldChange(
                            'public_slug',
                            e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')
                          )
                        }
                        placeholder="auto-generated-on-save"
                        className="flex-1 px-3 py-2 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs font-mono text-[#18181B] dark:text-[#EDEDED] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA]"
                      />
                      {profile.public_slug && !hasChanges && (
                        <Link
                          href={`/u/${profile.public_slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#363636] text-xs font-mono hover:border-[#18181B] dark:hover:border-white transition-colors"
                        >
                          Preview
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Floating Save Bar */}
        <FloatingSaveBar
          hasChanges={hasChanges}
          isSaving={isSaving}
          onSave={handleSave}
          onDiscard={handleDiscard}
        />
      </div>
    </div>
  );
}
