'use client';

import { FileText, Sparkles, Lightbulb } from 'lucide-react';
import { motion } from 'motion/react';

interface ExecutiveBioCardProps {
  bio: string;
  onChange: (value: string) => void;
}

const tonePrompts = [
  'Architected distributed systems scaling to high throughput',
  'Spearheaded full-stack platform modernization with Next.js',
  'Led cross-functional engineering pods delivering zero-downtime APIs',
];

export default function ExecutiveBioCard({ bio, onChange }: ExecutiveBioCardProps) {
  const maxLength = 500;
  const remaining = maxLength - (bio?.length || 0);

  const handleApplyPrompt = (promptText: string) => {
    const combined = bio ? `${bio.trim()} ${promptText}` : promptText;
    onChange(combined.slice(0, maxLength));
  };

  return (
    <motion.div
      id="section-bio"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-serif text-base font-normal text-[#18181B] dark:text-[#EDEDED]">
              Professional Summary
            </h3>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
              Brief overview of your background, core strengths, and key focus areas
            </p>
          </div>
        </div>

        <span
          className={`font-mono text-[11px] ${
            remaining < 30 ? 'text-amber-500 font-semibold' : 'text-[#71717A] dark:text-[#9F9F9F]'
          }`}
        >
          {bio?.length || 0}/{maxLength}
        </span>
      </div>

      {/* Clean Textarea */}
      <div>
        <textarea
          value={bio}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          rows={5}
          placeholder="Summarize your engineering journey, key system architectures delivered, and the organizational impact of your work..."
          className="w-full p-4 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs sm:text-sm text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors resize-none leading-relaxed"
        />
      </div>

      {/* Summary Prompts */}
      <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mb-2">
          <Lightbulb className="h-3 w-3 text-amber-500" />
          Sample Prompts
        </div>
        <div className="flex flex-wrap gap-1.5">
          {tonePrompts.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleApplyPrompt(prompt)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-[11px] text-[#71717A] hover:text-[#18181B] dark:hover:text-[#FAFAFA] hover:border-[#18181B] dark:hover:border-[#FAFAFA] transition-all"
            >
              <Sparkles className="h-2.5 w-2.5 text-amber-500" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
