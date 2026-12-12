'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Brain,
  Sparkles,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';
import { getTodayQuestion, DailyQuestion } from '@/lib/data/dailyQuestions';

interface DailyQuestionCardProps {
  candidateSkills?: string[];
  className?: string;
}

export default function DailyQuestionCard({
  candidateSkills = [],
  className = '',
}: DailyQuestionCardProps) {
  const [showHint, setShowHint] = useState(false);
  const question: DailyQuestion = getTodayQuestion(candidateSkills);

  const handlePracticeWithAI = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('open-candidate-chat', {
          detail: {
            prompt: `I'd like to practice answering today's interview question: "${question.question}". Can you act as the interviewer, evaluate my response using high hiring standards, and suggest improvements?`,
          },
        })
      );
    }
  };

  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 sm:p-6 ${className}`}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 mb-3.5 pb-3 border-b border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
            <Brain className="h-4 w-4" />
          </div>
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#18181B] dark:text-white font-semibold">
            Interview Question of the Day
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636]">
            {question.category}
          </span>
        </div>
      </div>

      {/* Question Headline */}
      <div className="mb-4">
        <h3 className="font-editorial-serif text-base sm:text-lg font-normal text-[#18181B] dark:text-white leading-snug">
          &ldquo;{question.question}&rdquo;
        </h3>
      </div>

      {/* Expandable Hint / Key Points */}
      <div className="mb-4">
        <button
          type="button"
          onClick={() => setShowHint((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-white transition-colors"
        >
          <HelpCircle className="h-3 w-3" />
          <span>{showHint ? 'Hide interview guidance' : 'View interview guidance'}</span>
          {showHint ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        <AnimatePresence>
          {showHint && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden mt-3 p-3.5 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] space-y-2"
            >
              <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] leading-relaxed">
                <strong className="text-[#18181B] dark:text-white font-medium">Recruiter focus: </strong>
                {question.hint}
              </p>

              <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#363636] space-y-1.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
                  Key points to address:
                </p>
                {question.keyPoints.map((point, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-xs text-[#18181B] dark:text-[#EDEDED]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* CTA Footer */}
      <div className="pt-3.5 border-t border-[#E5E7EB] dark:border-[#363636] flex items-center justify-between">
        <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] hidden sm:block">
          Evaluated via STAR & technical frameworks
        </p>

        <button
          type="button"
          onClick={handlePracticeWithAI}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#18181B] dark:hover:bg-neutral-100 transition-colors shadow-2xs ml-auto"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Practice with Assistant
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
