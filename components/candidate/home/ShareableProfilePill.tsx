'use client';

import { useState } from 'react';
import { Copy, Check, Globe, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

interface ShareableProfilePillProps {
  userName?: string;
  userId?: string;
  publicSlug?: string | null;
  isPublic?: boolean;
  className?: string;
}

export default function ShareableProfilePill({
  userName = 'candidate',
  userId,
  publicSlug,
  isPublic = false,
  className = '',
}: ShareableProfilePillProps) {
  const [copied, setCopied] = useState(false);

  const computedSlug =
    publicSlug ||
    (userName || 'candidate')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const isShareable = Boolean(isPublic && computedSlug);
  const displayUrl = isShareable ? `hireq.io/u/${computedSlug}` : 'Public profile off';

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isShareable) return;
    try {
      const fullUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://hireq.io'}/u/${computedSlug}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] shadow-2xs text-xs font-mono transition-colors ${className}`}
    >
      <div className="flex items-center gap-1.5 text-[#71717A] dark:text-[#9F9F9F]">
        <Globe className={`h-3 w-3 ${isShareable ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#A1A1AA]'}`} />
        <span className="text-[#18181B] dark:text-[#EDEDED] font-medium tracking-tight">
          {displayUrl}
        </span>
      </div>

      <div className="flex items-center gap-1 border-l border-[#E5E7EB] dark:border-[#363636] pl-2 ml-0.5">
        {isShareable ? (
          <>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-[11px] text-[#71717A] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors p-0.5 rounded"
              title="Copy shareable link"
              aria-label="Copy public link"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <Link
              href={`/u/${computedSlug}`}
              target="_blank"
              className="p-0.5 text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
              title="Open public profile"
              aria-label="Preview public profile"
            >
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </>
        ) : (
          <Link
            href="/candidate/profile#section-visibility"
            className="inline-flex items-center gap-1 text-[11px] text-[#71717A] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors p-0.5 rounded"
          >
            <span>Enable</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}
