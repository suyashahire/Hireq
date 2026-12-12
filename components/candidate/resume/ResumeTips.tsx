'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lightbulb, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';

const CORE_TIPS = [
  'Keep your resume concise (1–2 pages) with clear section headings.',
  'Lead with measurable impact and numbers (e.g., grew revenue 25%, reduced latency 40%).',
  'Use clean, single-column formatting so ATS systems can easily parse it.',
];

const EXTENDED_TIPS = [
  'Include relevant keywords from the job descriptions you are targeting.',
  'Focus on accomplishments and results rather than just listing daily tasks.',
  'List specific tools, frameworks, and technologies you have used in production.',
  'Use the Action Verb + Context + Measurable Outcome formula for bullet points.',
];

interface ResumeTipsProps {
  className?: string;
}

export default function ResumeTips({ className = '' }: ResumeTipsProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm p-5 sm:p-6 flex flex-col justify-between ${className}`}
    >
      <div>
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E5E7EB] dark:border-[#363636]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
              <Lightbulb className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-medium text-sm text-[#18181B] dark:text-[#EDEDED]">
                Resume Tips
              </h3>
              <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">Best practices for ATS readiness and recruiter impact</p>
            </div>
          </div>
        </div>

        <ul className="space-y-2.5">
          {CORE_TIPS.map((tip, i) => (
            <li key={i} className="flex items-start gap-2.5 text-xs text-[#71717A] dark:text-[#9F9F9F]">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>

        <AnimatePresence>
          {expanded && (
            <motion.ul
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-2.5 mt-2.5 pt-2.5 border-t border-dashed border-[#E5E7EB] dark:border-[#363636] overflow-hidden"
            >
              {EXTENDED_TIPS.map((tip, i) => (
                <li key={i} className="flex items-start gap-2.5 text-xs text-[#71717A] dark:text-[#9F9F9F]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#363636]">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center gap-1.5 text-xs font-medium text-[#18181B] dark:text-[#EDEDED] hover:opacity-80 transition-opacity"
        >
          {expanded ? 'Fewer tips' : 'More tips'}
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>
    </motion.div>
  );
}
