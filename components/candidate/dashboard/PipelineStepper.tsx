'use client';

import { LucideIcon, CheckCircle2, X } from 'lucide-react';
import { motion } from 'motion/react';

export interface PipelineStage {
  key: string;
  label: string;
  icon: LucideIcon;
  count: number;
}

interface PipelineStepperProps {
  stages: PipelineStage[];
  contextTip?: string;
  selectedStage?: string | null;
  onSelectStage?: (stageKey: string | null) => void;
  className?: string;
}

export default function PipelineStepper({
  stages,
  contextTip,
  selectedStage,
  onSelectStage,
  className = '',
}: PipelineStepperProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: 0.05 }}
      className={`rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 sm:p-6 flex flex-col justify-between ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <CheckCircle2 className="h-3.5 w-3.5" />
          </span>
          <h2 className="text-xs font-semibold text-[#18181B] dark:text-[#EDEDED] uppercase font-mono tracking-wider">
            Application Pipeline
          </h2>
        </div>

        {selectedStage && onSelectStage && (
          <button
            type="button"
            onClick={() => onSelectStage(null)}
            className="inline-flex items-center gap-1 text-[11px] font-mono text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
          >
            <X className="h-3 w-3" />
            Clear Stage Filter
          </button>
        )}
      </div>

      {/* Stepper */}
      <div className="relative flex items-start justify-between">
        {stages.map((stage, i) => {
          const isActive = stage.count > 0;
          const isSelected = selectedStage === stage.key;
          const Icon = stage.icon;

          return (
            <div key={stage.key} className="relative flex flex-col items-center flex-1">
              {/* Connector line (not on first) */}
              {i > 0 && (
                <div className="absolute top-4.5 right-1/2 w-full h-px -translate-y-1/2 pointer-events-none">
                  <div
                    className={`h-full ${
                      isActive ? 'bg-[#18181B] dark:bg-white' : 'bg-[#E5E7EB] dark:bg-[#27272A]'
                    }`}
                  />
                </div>
              )}

              {/* Step Circle / Button */}
              <button
                type="button"
                onClick={() => onSelectStage?.(isSelected ? null : stage.key)}
                className="group relative z-10 focus:outline-none flex flex-col items-center"
                title={`Filter by ${stage.label}`}
              >
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.1 + i * 0.05, type: 'spring', stiffness: 300, damping: 25 }}
                  className={`
                    w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer
                    ${
                      isSelected
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] ring-4 ring-emerald-500/30 dark:ring-emerald-400/30 shadow-sm'
                        : isActive
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] ring-2 ring-zinc-200 dark:ring-zinc-800 shadow-xs group-hover:scale-105'
                        : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#A1A1AA] dark:text-[#71717A] border border-[#E5E7EB] dark:border-[#363636] group-hover:border-zinc-400'
                    }
                  `}
                >
                  <Icon className="h-4 w-4" />
                </motion.div>

                {/* Label + count */}
                <div className="mt-2 text-center">
                  <p
                    className={`text-xs font-medium transition-colors ${
                      isSelected
                        ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                        : isActive
                        ? 'text-[#18181B] dark:text-[#EDEDED]'
                        : 'text-[#71717A] dark:text-[#9F9F9F]'
                    }`}
                  >
                    {stage.label}
                  </p>
                  <p
                    className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                      isSelected
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isActive
                        ? 'text-[#18181B] dark:text-[#EDEDED]'
                        : 'text-[#A1A1AA] dark:text-[#71717A]'
                    }`}
                  >
                    {stage.count}
                  </p>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Context tip */}
      {contextTip && (
        <div className="mt-5 p-3 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-center">
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] font-mono leading-relaxed">
            {contextTip}
          </p>
        </div>
      )}
    </motion.div>
  );
}
