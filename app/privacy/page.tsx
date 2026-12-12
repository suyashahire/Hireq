import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy — HireQ',
  description: 'How HireQ collects, protects, and processes candidate and recruiter data.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E] text-[#1A1915] dark:text-[#EDEDED]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link
            href="/candidate"
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to HireQ</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#EDEAE5] dark:bg-[#262626] border border-[#EBE8E1] dark:border-[#363636] text-[#787570] dark:text-[#9F9F9F]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Privacy &amp; Security
          </span>
        </div>

        <article className="rounded-2xl border border-[#EBE8E1] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6 sm:p-10 space-y-8">
          <header className="pb-6 border-b border-[#E5E7EB] dark:border-[#363636]">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#787570] dark:text-[#9F9F9F] mb-2">
              Legal Documentation
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#1A1915] dark:text-white">
              Privacy Policy
            </h1>
            <p className="mt-2 text-xs font-mono text-[#787570] dark:text-[#9F9F9F]">
              Effective Date: January 1, 2026
            </p>
          </header>

          <section className="space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            <h2 className="text-base font-semibold text-[#1A1915] dark:text-white">
              1. Information We Collect
            </h2>
            <p>
              HireQ collects information you provide directly when creating an account, completing your candidate
              profile, uploading resumes, submitting applications, saving private application notes, or messaging
              hiring teams. This includes your name, email address, work experience, skills, uploaded resume files,
              and optional portfolio links.
            </p>
          </section>

          <section className="space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            <h2 className="text-base font-semibold text-[#1A1915] dark:text-white">
              2. How We Use Your Data
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Evaluating resume structure, semantic skill alignment, and ATS compatibility.</li>
              <li>Surfacing relevant job openings, match scores, and hiring stage updates.</li>
              <li>Sharing submitted application materials with recruiters for roles you explicitly apply to.</li>
              <li>Protecting account integrity via HttpOnly authentication sessions and rate limiting.</li>
            </ul>
          </section>

          <section className="space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            <h2 className="text-base font-semibold text-[#1A1915] dark:text-white">
              3. Private Notes &amp; Public Profiles
            </h2>
            <p>
              Private notes attached to your job applications are visible strictly to your candidate account and are
              never disclosed to recruiters. Your public profile at <code className="px-1.5 py-0.5 rounded bg-[#F4F4F5] dark:bg-[#18181B] font-mono text-xs">/u/[slug]</code> is disabled by default
              and becomes accessible only if you explicitly enable public visibility in Profile settings.
            </p>
          </section>

          <section className="space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            <h2 className="text-base font-semibold text-[#1A1915] dark:text-white">
              4. Data Retention &amp; Control
            </h2>
            <p>
              You may replace or delete uploaded resume versions, withdraw active applications, pause or delete job
              alerts, or revoke public profile access at any time from your workspace.
            </p>
          </section>

          <footer className="pt-6 border-t border-[#E5E7EB] dark:border-[#363636] flex flex-wrap items-center justify-between gap-4 text-xs text-[#787570] dark:text-[#9F9F9F]">
            <span>Questions? Contact <a href="mailto:support@hireq.com" className="underline hover:text-[#1A1915] dark:hover:text-white">support@hireq.com</a></span>
            <Link href="/terms" className="underline hover:text-[#1A1915] dark:hover:text-white">
              Read Terms of Service →
            </Link>
          </footer>
        </article>
      </div>
    </div>
  );
}
