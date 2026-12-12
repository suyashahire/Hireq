'use client';

import { motion } from 'motion/react';
import { FileText, Search, Users, Gift, ChevronRight, X, Sparkles } from 'lucide-react';

interface StageConfig {
  key: string;
  label: string;
  icon: React.ElementType;
  count: number;
  description: string;
}

interface ApplicationFunnelStepperProps {
  total: number;
  applied: number;
  screening: number;
  interview: number;
  offers: number;
  activeStage: string | null;
  onSelectStage: (stage: string | null) => void;
  className?: string;
}

export default function ApplicationFunnelStepper({
  total,
  applied,
  screening,
  interview,
  offers,
  activeStage,
  onSelectStage,
  className = '',
}: ApplicationFunnelStepperProps) {
  const stages: StageConfig[] = [
    { key: 'applied', label: 'Applied', icon: FileText, count: applied, description: 'Submitted for recruiter review' },
    { key: 'screening', label: 'Screening', icon: Search, count: screening, description: 'Under initial review' },
    { key: 'interview', label: 'Interview', icon: Users, count: interview, description: 'Technical & team rounds' },
    { key: 'offer', label: 'Offer', icon: Gift, count: offers, description: 'Offer received' },
  ];

  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 sm:p-6 ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[#E5E7EB] dark:border-[#363636]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
              Application Pipeline
            </h2>
            <span className="text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
              ({total} total submitted)
            </span>
          </div>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
            Click any stage to filter your applications below
          </p>
        </div>

        {activeStage && (
          <button
            type="button"
            onClick={() => onSelectStage(null)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono text-[#71717A] hover:text-[#18181B] dark:hover:text-white bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] transition-colors"
          >
            <span>Reset filter</span>
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Stepper Pipeline */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isSelected = activeStage === stage.key;

          return (
            <div key={stage.key} className="relative">
              <button
                type="button"
                onClick={() => onSelectStage(isSelected ? null : stage.key)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 relative group ${
                  isSelected
                    ? 'border-[#18181B] dark:border-white bg-[#F8F9FD] dark:bg-[#18181B] shadow-xs'
                    : 'border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD]/50 dark:bg-[#262626] hover:border-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                        : 'bg-white dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>

                  <span
                    className={`font-mono text-sm font-semibold tabular-nums px-2 py-0.5 rounded-md ${
                      isSelected
                        ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B]'
                        : stage.count > 0
                        ? 'bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white border border-[#E5E7EB] dark:border-[#363636]'
                        : 'text-[#A1A1AA] dark:text-[#71717A]'
                    }`}
                  >
                    {stage.count}
                  </span>
                </div>

                <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                  {stage.label}
                </p>
                <p className="text-[10px] text-[#71717A] dark:text-[#9F9F9F] truncate mt-0.5">
                  {stage.description}
                </p>
              </button>
            </div>
          );
        })}
      </div>

      {/* Helpful Context Guidance */}
      {interview > 0 && (
        <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#363636] flex items-center gap-2 text-xs text-[#71717A] dark:text-[#9F9F9F]">
          <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          <span>
            You have active interviews! Use the <strong>HireQ Assistant</strong> to practice role-specific technical questions.
          </span>
        </div>
      )}
    </div>
  );
}
