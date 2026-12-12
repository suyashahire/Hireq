'use client';

import { useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { FileText, ListChecks, Target, Sparkles } from 'lucide-react';

const CARD_CLASS =
  'rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs';

interface JobDescriptionProps {
  description: string;
  experience_required?: string;
  education_required?: string;
}

interface ParsedSections {
  overview: string[];
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
}

function formatInlineText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-[#18181B] dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

const KNOWN_HTML_TAG_REGEX =
  /<\/?(?:p|div|span|strong|b|em|i|u|s|sub|sup|br|hr|ul|ol|li|h[1-6]|a|section|article|header|footer|aside|main|nav|table|thead|tbody|tr|td|th|blockquote|pre|code)\b[^>]*>/gi;

function decodeHtmlEntities(raw: string): string {
  let text = raw;
  for (let i = 0; i < 3; i++) {
    const decoded = text
      .replace(/&#39;|&#x27;|&apos;|&rsquo;|&lsquo;/gi, "'")
      .replace(/&quot;|&rdquo;|&ldquo;/gi, '"')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&mdash;/gi, '—')
      .replace(/&ndash;/gi, '–')
      .replace(/&bull;/gi, '•')
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
        const n = parseInt(hex, 16);
        return Number.isFinite(n) && n >= 32 && n <= 0x10ffff ? String.fromCodePoint(n) : ' ';
      })
      .replace(/&#(\d+);/g, (_, code) => {
        const n = parseInt(code, 10);
        return Number.isFinite(n) && n >= 32 && n <= 0x10ffff ? String.fromCodePoint(n) : ' ';
      })
      .replace(/&amp;/gi, '&');
    if (decoded === text) break;
    text = decoded;
  }
  return text;
}

function cleanAndNormalizeDescription(raw: string): string {
  if (!raw) return '';
  let text = decodeHtmlEntities(raw);

  // Convert real HTML structure while preserving literal math/generics like "< 50ms" or "<T>"
  text = text
    .replace(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi, (_, inner) => {
      const clean = inner.replace(KNOWN_HTML_TAG_REGEX, ' ').replace(/\s+/g, ' ').trim().replace(/:$/, '');
      return clean ? `\n\n### ${clean}\n` : '\n';
    })
    .replace(
      /<p\b[^>]*>\s*(?:<span\b[^>]*>)?\s*<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>\s*(?:<\/span>)?\s*:?\s*<\/p>/gi,
      (_, inner) => {
        const clean = inner.replace(KNOWN_HTML_TAG_REGEX, ' ').replace(/\s+/g, ' ').trim();
        const heading = clean.replace(/:$/, '');
        if (heading.length >= 3 && heading.length <= 65 && !heading.includes('.') && !heading.startsWith('http')) {
          return `\n\n### ${heading}\n`;
        }
        return `\n\n**${clean}**\n\n`;
      }
    )
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => {
      const clean = inner
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<\/?(?:p|div|span)\b[^>]*>/gi, ' ')
        .replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
        .replace(KNOWN_HTML_TAG_REGEX, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return clean ? `\n• ${clean}` : '';
    })
    .replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|section|article|ul|ol)>/gi, '\n\n')
    .replace(KNOWN_HTML_TAG_REGEX, ' ');

  return text;
}

function parseJobSections(rawText: string): ParsedSections {
  const sections: ParsedSections = {
    overview: [],
    responsibilities: [],
    requirements: [],
    benefits: [],
  };

  const text = cleanAndNormalizeDescription(rawText);
  if (!text?.trim()) return sections;

  // Find all header positions (### Heading or Header:)
  const headerRegex = /(?:^|\n+)#{2,4}\s+([^\n]+)\n+|(?:^|\n+)\*\*([A-Z][^*\n]{2,55}):?\*\*\s*(?:\n+|$)|(?:^|\n+)([A-Z][A-Za-z0-9\s&/,'-]{3,45}):\s*\n+/g;
  const matches: { header: string; index: number; length: number }[] = [];
  let match;
  while ((match = headerRegex.exec(text)) !== null) {
    matches.push({
      header: (match[1] || match[2] || match[3] || '').trim(),
      index: match.index,
      length: match[0].length,
    });
  }

  const isBoilerplate = (chunk: string): boolean => {
    const lower = chunk.toLowerCase();
    return (
      lower.includes('equal opportunity employer') ||
      lower.includes('equal employment opportunity') ||
      lower.includes('without regard to race, color, religion') ||
      lower.includes('reasonable accommodation') ||
      lower.includes('e-verify') ||
      lower.includes('all qualified applicants will receive consideration') ||
      lower.includes('applicant privacy notice') ||
      lower.includes('do not accept unsolicited resumes from')
    );
  };

  const cleanParagraphs = (raw: string): string[] =>
    raw
      .split(/\n\n+/)
      .map((p) => p.replace(/^(?:•|\-|\*)\s+/, '').trim())
      .filter((p) => p.length > 0 && !isBoilerplate(p));

  if (matches.length === 0) {
    // Fallback: split by lines
    const allLines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const bullets = allLines
      .filter((l) => l.startsWith('•') || l.startsWith('-') || l.startsWith('*'))
      .map((l) => l.replace(/^[•\-\*]\s*/, '').trim())
      .filter((l) => l.length > 0 && !isBoilerplate(l));
    const prose = allLines
      .filter((l) => !l.startsWith('•') && !l.startsWith('-') && !l.startsWith('*'))
      .filter((l) => !isBoilerplate(l));

    if (bullets.length) sections.responsibilities = bullets;
    if (prose.length) sections.overview = prose;
    return sections;
  }

  const companyOverview: string[] = [];

  // Pre-header text is lead overview
  const preText = text.substring(0, matches[0].index).trim();
  if (preText) {
    sections.overview.push(...cleanParagraphs(preText));
  }

  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const startIndex = cur.index + cur.length;
    const endIndex = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const content = text.substring(startIndex, endIndex).trim();
    if (!content) continue;
    const title = cur.header.toLowerCase().trim();

    const lines = content
      .split('\n')
      .map((l) => l.replace(/^[•\-\*]\s*/, '').trim())
      .filter((l) => l.length > 0 && !isBoilerplate(l));
    const bullets = content
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('•') || l.startsWith('-') || l.startsWith('*'))
      .map((l) => l.replace(/^[•\-\*]\s*/, '').trim())
      .filter((l) => l.length > 0 && !isBoilerplate(l));
    const proseLines = content
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('•') && !l.startsWith('-') && !l.startsWith('*') && !isBoilerplate(l));

    if (
      title.includes('what you\'ll do') ||
      title.includes('what you will do') ||
      title.includes('what you\'ll build') ||
      title.includes('in this role') ||
      (title.includes('what you') && !title.includes('bring') && !title.includes('need') && !title.includes('get')) ||
      title.includes('responsibilit') ||
      title.includes('day to day') ||
      title.includes('day-to-day') ||
      title.includes('your mission') ||
      title.includes('your impact') ||
      title.includes('key duties') ||
      title.includes('core duties')
    ) {
      if (bullets.length) {
        sections.responsibilities.push(...bullets);
        if (proseLines.length) sections.overview.push(...proseLines);
      } else if (lines.length) {
        sections.responsibilities.push(...lines);
      }
    } else if (
      title.includes('qualification') ||
      title.includes('requirement') ||
      title.includes('what you bring') ||
      title.includes('what you\'ll bring') ||
      title.includes('what we look') ||
      title.includes('what we\'re looking') ||
      title.includes('who you are') ||
      title.includes('about you') ||
      title.includes('ideal candidate') ||
      title.includes('what you need') ||
      title.includes('your background') ||
      title.includes('must have') ||
      title.includes('nice to have') ||
      title.includes('preferred') ||
      title.includes('skills') ||
      title.includes('tech stack') ||
      title.includes('experience')
    ) {
      if (bullets.length) {
        sections.requirements.push(...bullets);
        if (proseLines.length) sections.overview.push(...proseLines);
      } else if (lines.length) {
        sections.requirements.push(...lines);
      }
    } else if (
      title.includes('benefit') ||
      title.includes('perk') ||
      title.includes('what we offer') ||
      title.includes('what you\'ll get') ||
      title.includes('compensation') ||
      title.includes('why join') ||
      title.includes('total rewards')
    ) {
      if (bullets.length) {
        sections.benefits.push(...bullets);
        if (proseLines.length) sections.overview.push(...proseLines);
      } else if (lines.length) {
        sections.benefits.push(...lines);
      }
    } else if (
      title.includes('equal opportunity') ||
      title.includes('eeo') ||
      title.includes('accommodation') ||
      title.includes('privacy notice')
    ) {
      // Omit legal EEO boilerplate from core Role Overview
      continue;
    } else if (
      (title.startsWith('about ') && !title.includes('role') && !title.includes('position') && !title.includes('job') && !title.includes('you')) ||
      title.includes('who we are') ||
      title.includes('our company')
    ) {
      companyOverview.push(...cleanParagraphs(content));
    } else {
      sections.overview.push(...cleanParagraphs(content));
    }
  }

  // Place core role overview paragraphs before company background so the role comes first
  if (companyOverview.length > 0) {
    if (sections.overview.length === 0) {
      sections.overview.push(...companyOverview.slice(0, 2));
    } else {
      sections.overview.push(...companyOverview.slice(0, 1));
    }
  }

  return sections;
}

export default function JobDescription({
  description,
  experience_required,
  education_required,
}: JobDescriptionProps) {
  const overviewRef = useRef<HTMLDivElement>(null);
  const responsibilitiesRef = useRef<HTMLDivElement>(null);
  const requirementsRef = useRef<HTMLDivElement>(null);
  const benefitsRef = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => parseJobSections(description), [description]);
  const fallbackOverviewText = useMemo(() => cleanAndNormalizeDescription(description).trim(), [description]);
  const hasOtherSections =
    sections.responsibilities.length > 0 ||
    sections.requirements.length > 0 ||
    sections.benefits.length > 0;
  const showOverview = sections.overview.length > 0 || !hasOtherSections;

  const navItems = [
    { id: 'overview', label: 'Overview', show: showOverview },
    { id: 'responsibilities', label: 'Responsibilities', show: sections.responsibilities.length > 0 },
    {
      id: 'requirements',
      label: 'Requirements',
      show: sections.requirements.length > 0 || !!experience_required || !!education_required,
    },
    { id: 'benefits', label: 'Benefits', show: sections.benefits.length > 0 },
  ].filter((item) => item.show);

  return (
    <div className="space-y-6">
      {/* Anchor links */}
      {navItems.length > 1 && (
        <nav className="flex flex-wrap gap-2">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white bg-white dark:bg-[#262626] border border-[#E5E7EB] dark:border-[#363636] shadow-xs transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}

      {/* Role Overview */}
      {showOverview && (
        <motion.section
          ref={overviewRef}
          id="overview"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={CARD_CLASS}
        >
          <div className="p-6">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white flex items-center gap-2 mb-4 font-semibold">
              <span className="w-7 h-7 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
                <FileText className="h-3.5 w-3.5" />
              </span>
              Role Overview
            </h2>
            <div className="h-px bg-[#E5E7EB] dark:bg-[#27272A] mb-4" aria-hidden />
            <div className="space-y-3.5 text-xs sm:text-sm text-[#71717A] dark:text-[#9F9F9F] leading-relaxed">
              {sections.overview.length > 0 ? (
                sections.overview.map((p, i) => <p key={i}>{formatInlineText(p)}</p>)
              ) : (
                <p className="whitespace-pre-wrap">{fallbackOverviewText || 'No description provided.'}</p>
              )}
            </div>
          </div>
        </motion.section>
      )}

      {/* Core Responsibilities */}
      {sections.responsibilities.length > 0 && (
        <motion.section
          ref={responsibilitiesRef}
          id="responsibilities"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className={CARD_CLASS}
        >
          <div className="p-6">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white flex items-center gap-2 mb-4 font-semibold">
              <span className="w-7 h-7 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
                <ListChecks className="h-3.5 w-3.5" />
              </span>
              Core Responsibilities
            </h2>
            <div className="h-px bg-[#E5E7EB] dark:bg-[#27272A] mb-4" aria-hidden />
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#71717A] dark:text-[#9F9F9F]">
              {sections.responsibilities.map((b, i) => (
                <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#18181B] dark:bg-white mt-1.5 flex-shrink-0" />
                  <span>{formatInlineText(b)}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.section>
      )}

      {/* Requirements & Qualifications */}
      {(sections.requirements.length > 0 || experience_required || education_required) && (
        <motion.section
          ref={requirementsRef}
          id="requirements"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={CARD_CLASS}
        >
          <div className="p-6">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white flex items-center gap-2 mb-4 font-semibold">
              <span className="w-7 h-7 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
                <Target className="h-3.5 w-3.5" />
              </span>
              Prerequisite Qualifications & Requirements
            </h2>
            <div className="h-px bg-[#E5E7EB] dark:bg-[#27272A] mb-4" aria-hidden />

            {sections.requirements.length > 0 && (
              <ul className="space-y-2.5 text-xs sm:text-sm text-[#71717A] dark:text-[#9F9F9F] mb-6">
                {sections.requirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-1.5 flex-shrink-0" />
                    <span>{formatInlineText(req)}</span>
                  </li>
                ))}
              </ul>
            )}

            {(experience_required || education_required) && (
              <div className="grid sm:grid-cols-2 gap-4 text-xs sm:text-sm pt-2">
                {experience_required && (
                  <div className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B]">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-1">
                      Experience Required
                    </p>
                    <p className="font-semibold text-[#18181B] dark:text-white">
                      {experience_required}
                    </p>
                  </div>
                )}
                {education_required && (
                  <div className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B]">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-1">
                      Education Credential
                    </p>
                    <p className="font-semibold text-[#18181B] dark:text-white">
                      {education_required}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.section>
      )}

      {/* Benefits & Perks */}
      {sections.benefits.length > 0 && (
        <motion.section
          ref={benefitsRef}
          id="benefits"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className={CARD_CLASS}
        >
          <div className="p-6">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white flex items-center gap-2 mb-4 font-semibold">
              <span className="w-7 h-7 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              What We Offer & Benefits
            </h2>
            <div className="h-px bg-[#E5E7EB] dark:bg-[#27272A] mb-4" aria-hidden />
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#71717A] dark:text-[#9F9F9F]">
              {sections.benefits.map((b, i) => (
                <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 flex-shrink-0" />
                  <span>{formatInlineText(b)}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.section>
      )}
    </div>
  );
}
