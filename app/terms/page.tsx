import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';

export const metadata = {
  title: 'Terms of Service — HireQ',
  description: 'Terms governing use of the HireQ candidate and recruitment workspace.',
};

export default function TermsOfServicePage() {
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
            <FileText className="h-3.5 w-3.5" />
            Terms of Use
          </span>
        </div>

        <article className="rounded-2xl border border-[#EBE8E1] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6 sm:p-10 space-y-8">
          <header className="pb-6 border-b border-[#E5E7EB] dark:border-[#363636]">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#787570] dark:text-[#9F9F9F] mb-2">
              Legal Documentation
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#1A1915] dark:text-white">
              Terms of Service
            </h1>
            <p className="mt-2 text-xs font-mono text-[#787570] dark:text-[#9F9F9F]">
              Effective Date: January 1, 2026
            </p>
          </header>

          <section className="space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            <h2 className="text-base font-semibold text-[#1A1915] dark:text-white">
              1. Acceptance of Terms
            </h2>
            <p>
              By creating an account or accessing HireQ, you agree to comply with these Terms of Service and all
              applicable laws governing recruitment, career services, and digital communications.
            </p>
          </section>

          <section className="space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            <h2 className="text-base font-semibold text-[#1A1915] dark:text-white">
              2. Accurate Representation &amp; Permitted Use
            </h2>
            <p>
              Candidates and recruiters agree to provide truthful profile, resume, and job requisition information.
              Automated scraping, credential abuse, spam messaging, or uploading malicious files is strictly
              prohibited.
            </p>
          </section>

          <section className="space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            <h2 className="text-base font-semibold text-[#1A1915] dark:text-white">
              3. AI Analysis &amp; External Postings
            </h2>
            <p>
              ATS compatibility metrics, skill gap analyses, and Career Assistant responses are advisory tools designed
              to help structure applications. External job postings link directly to third-party hiring sites governed
              by their respective terms; HireQ is not responsible for external employer hiring decisions or site
              availability.
            </p>
          </section>

          <section className="space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            <h2 className="text-base font-semibold text-[#1A1915] dark:text-white">
              4. Contact
            </h2>
            <p>
              For legal or account inquiries, reach out to{' '}
              <a href="mailto:support@hireq.com" className="underline hover:text-[#1A1915] dark:hover:text-white">
                support@hireq.com
              </a>.
            </p>
          </section>

          <footer className="pt-6 border-t border-[#E5E7EB] dark:border-[#363636] flex flex-wrap items-center justify-between gap-4 text-xs text-[#787570] dark:text-[#9F9F9F]">
            <span>HireQ Technologies</span>
            <Link href="/privacy" className="underline hover:text-[#1A1915] dark:hover:text-white">
              Read Privacy Policy →
            </Link>
          </footer>
        </article>
      </div>
    </div>
  );
}
