'use client';

import { Compass, Globe, Building2, MapPin, DollarSign } from 'lucide-react';
import { motion } from 'motion/react';

export type WorkModality = 'remote' | 'hybrid' | 'onsite';
export type NoticePeriod = 'immediate' | '2weeks' | '30days' | 'exploring';

interface CareerPreferencesCardProps {
  modality: WorkModality;
  relocate: boolean;
  notice: NoticePeriod;
  targetComp: string;
  onModalityChange: (m: WorkModality) => void;
  onRelocateChange: (relocate: boolean) => void;
  onNoticeChange: (n: NoticePeriod) => void;
  onTargetCompChange: (comp: string) => void;
}

export default function CareerPreferencesCard({
  modality,
  relocate,
  notice,
  targetComp,
  onModalityChange,
  onRelocateChange,
  onNoticeChange,
  onTargetCompChange,
}: CareerPreferencesCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-5 space-y-4"
    >
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
          <Compass className="h-3.5 w-3.5" />
        </div>
        <div>
          <h3 className="font-serif text-sm font-normal text-[#18181B] dark:text-[#EDEDED]">
            Career & Work Preferences
          </h3>
          <p className="text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F]">
            Visible to recruiters when you apply
          </p>
        </div>
      </div>

      {/* Work Arrangement Selector */}
      <div className="space-y-1.5">
        <label className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
          Work Arrangement
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            { id: 'remote', label: 'Remote', icon: Globe },
            { id: 'hybrid', label: 'Hybrid', icon: Building2 },
            { id: 'onsite', label: 'Onsite', icon: MapPin },
          ] as const).map((item) => {
            const Icon = item.icon;
            const active = modality === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onModalityChange(item.id)}
                className={`py-1.5 px-2 rounded-xl border text-xs font-mono transition-all flex items-center justify-center gap-1.5 ${
                  active
                    ? 'bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] border-[#18181B] dark:border-[#FAFAFA] shadow-xs'
                    : 'bg-[#F8F9FD] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#363636] text-[#71717A] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Relocation & Notice Period */}
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E5E7EB] dark:border-[#363636]">
        <div>
          <label className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] block mb-1">
            Relocation
          </label>
          <button
            type="button"
            onClick={() => onRelocateChange(!relocate)}
            className={`w-full py-1.5 px-2 rounded-xl border text-xs font-mono transition-all text-center ${
              relocate
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-[#F8F9FD] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#363636] text-[#71717A]'
            }`}
          >
            {relocate ? 'Open to Relocate' : 'Not Relocating'}
          </button>
        </div>

        <div>
          <label className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] block mb-1">
            Notice Period
          </label>
          <select
            value={notice}
            onChange={(e) => onNoticeChange(e.target.value as NoticePeriod)}
            className="w-full py-1.5 px-2 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] text-xs font-mono text-[#18181B] dark:text-[#EDEDED] focus:outline-none"
          >
            <option value="immediate">Immediate</option>
            <option value="2weeks">2 Weeks</option>
            <option value="30days">30 Days</option>
            <option value="exploring">Exploring</option>
          </select>
        </div>
      </div>

      {/* Target Base Compensation Range */}
      <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex items-center justify-between mb-1">
          <label className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1">
            <DollarSign className="h-3 w-3 text-[#A1A1AA]" />
            Target Base Salary
          </label>
          <span className="font-mono text-[10px] text-[#A1A1AA]">Annual</span>
        </div>
        <input
          type="text"
          value={targetComp}
          onChange={(e) => onTargetCompChange(e.target.value)}
          placeholder="e.g. $180k – $220k or 24 LPA"
          className="w-full px-3 py-1.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs font-mono text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors"
        />
      </div>
    </motion.div>
  );
}
