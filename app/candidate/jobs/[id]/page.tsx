'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getJobDetail, applyToJob, unapplyFromJob, getCandidateApplications, getCandidateResume, getCandidateProfile } from '@/lib/api';
import { useStore } from '@/store/useStore';
import {
  JobHeader,
  JobDescription,
  ApplySidebar,
  JobATSPreview,
  JobDetailSkeleton,
} from '@/components/candidate/job-detail';

export default function JobDetailPage() {
  const params = useParams();
  const jobId = params?.id as string;
  const { isAuthenticated } = useStore();

  const [job, setJob] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isApplying, setIsApplying] = useState(false);
  const [isUnapplying, setIsUnapplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [applicationId, setApplicationId] = useState<string | undefined>(undefined);
  const [applicationStatus, setApplicationStatus] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [applyError, setApplyError] = useState<string | null>(null);
  const [hasResume, setHasResume] = useState(false);
  const [profileCompleteness, setProfileCompleteness] = useState<number | undefined>(undefined);

  const formatDate = useCallback((dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, []);

  useEffect(() => {
    async function fetchData() {
      if (!jobId) return;
      try {
        setIsLoading(true);
        setError('');
        const jobData = await getJobDetail(jobId);
        setJob(jobData);

        if (!isAuthenticated) {
          return;
        }

        const [applicationsData, resumeData, profileData] = await Promise.all([
          getCandidateApplications(),
          getCandidateResume().catch(() => null),
          getCandidateProfile().catch(() => null),
        ]);
        const matchingApp = (applicationsData.applications || []).find(
          (a: { id?: string; job_id: string; status?: string }) => a.job_id === jobId
        );
        setApplied(!!matchingApp);
        if (matchingApp) {
          setApplicationId(matchingApp.id);
          setApplicationStatus(matchingApp.status || 'applied');
        }
        const resolvedResume = resumeData && 'resume' in resumeData ? resumeData.resume : resumeData;
        setHasResume(!!(resolvedResume && (resolvedResume.id || resolvedResume.file_name)));
        const profile = profileData ?? {} as Partial<import('@/lib/api').CandidateProfile>;
        const checks = [
          profile?.name,
          profile?.email,
          profile?.phone,
          profile?.resume_url ?? resolvedResume,
        ].filter(Boolean).length;
        setProfileCompleteness(checks ? Math.round((checks / 4) * 100) : undefined);
      } catch (err: unknown) {
        console.error('Failed to fetch job:', err);
        setError(err instanceof Error ? err.message : 'Failed to load job details');
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [jobId, isAuthenticated]);

  const handleApply = async () => {
    setIsApplying(true);
    setApplyError(null);
    try {
      const created = await applyToJob(jobId);
      setApplied(true);
      setApplicationId(created?.id);
      setApplicationStatus(created?.status || 'applied');
    } catch (err: unknown) {
      setApplyError(err instanceof Error ? err.message : 'Failed to apply');
    } finally {
      setIsApplying(false);
    }
  };

  const handleUnapply = async () => {
    setIsUnapplying(true);
    setApplyError(null);
    try {
      await unapplyFromJob(jobId);
      setApplied(false);
      setApplicationId(undefined);
      setApplicationStatus(undefined);
    } catch (err: unknown) {
      setApplyError(err instanceof Error ? err.message : 'Failed to remove tracking');
    } finally {
      setIsUnapplying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E]">
        <JobDetailSkeleton />
      </div>
    );
  }

  if ((error && !job) || !jobId) {
    return (
      <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center py-12 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-8 shadow-xs">
            <h2 className="text-xl font-normal font-editorial-serif text-[#18181B] dark:text-[#EDEDED] mb-2">
              Job Unavailable
            </h2>
            <p className="text-xs text-[#787570] dark:text-[#9F9F9F] mb-6">{error || 'This position has expired or has been archived.'}</p>
            <Link
              href="/candidate/jobs"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-[#EDEDED] dark:text-[#1E1E1E] dark:hover:bg-white text-xs font-medium transition-colors shadow-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Jobs
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#18181B] dark:text-[#EDEDED]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <JobHeader
          job={{
            title: job.title,
            company: job.company,
            location: job.location,
            salary_range: job.salary_range,
            job_type: job.job_type,
            remote: job.remote,
            created_at: job.created_at,
            match_score: job.match_score,
            is_external: job.is_external,
            source_platform: job.source_platform,
          }}
          formatDate={formatDate}
        />

        <div className="h-px bg-[#E5E7EB] dark:bg-[#363636] my-6" aria-hidden />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          <main className="lg:col-span-8">
            <JobDescription
              description={job.description || ''}
              experience_required={job.experience_required}
              education_required={job.education_required}
            />
          </main>
          <aside className="lg:col-span-4 space-y-6">
            <ApplySidebar
              jobId={jobId}
              jobTitle={job.title}
              company={job.company}
              applied={applied}
              applicationId={applicationId}
              applicationStatus={applicationStatus}
              isApplying={isApplying}
              isUnapplying={isUnapplying}
              onApply={handleApply}
              onUnapply={handleUnapply}
              applyError={applyError}
              requiredSkills={job.required_skills}
              preferredSkills={job.preferred_skills}
              hasResume={hasResume}
              profileCompleteness={profileCompleteness}
              isExternal={job.is_external}
              sourcePlatform={job.source_platform}
              externalApplyUrl={job.external_apply_url}
              isAuthenticated={isAuthenticated}
            />
            <JobATSPreview
              jobId={jobId}
              requiredSkills={job.required_skills}
              jobTitle={job.title}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
