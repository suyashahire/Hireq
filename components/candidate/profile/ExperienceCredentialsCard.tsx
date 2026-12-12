'use client';

import { Briefcase, GraduationCap, Clock, Award, Plus, Minus } from 'lucide-react';
import { motion } from 'motion/react';

interface ExperienceCredentialsCardProps {
  title: string;
  experienceYears: number;
  education: string;
  onTitleChange: (value: string) => void;
  onExperienceChange: (value: number) => void;
  onEducationChange: (value: string) => void;
}

const commonTitles = [
  'Senior Software Engineer',
  'Staff Systems Architect',
  'Full Stack Lead',
  'Principal Engineer',
  'AI / ML Platform Engineer',
];

export default function ExperienceCredentialsCard({
  title,
  experienceYears,
  education,
  onTitleChange,
  onExperienceChange,
  onEducationChange,
}: ExperienceCredentialsCardProps) {
  const handleIncrement = () => onExperienceChange(Math.min(50, experienceYears + 1));
  const handleDecrement = () => onExperienceChange(Math.max(0, experienceYears - 1));

  return (
    <motion.div
      id="section-credentials"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6 space-y-5"
    >
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
          <Briefcase className="h-4 w-4" />
        </div>
        <div>
          <h3 className="font-serif text-base font-normal text-[#18181B] dark:text-[#EDEDED]">
            Experience & Education
          </h3>
          <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
            Your current role title, total years of experience, and education
          </p>
        </div>
      </div>

      {/* Professional Title with Quick Chips */}
      <div className="space-y-2">
        <label className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1.5">
          <Briefcase className="h-3.5 w-3.5 text-[#A1A1AA]" />
          Professional Title
          <span className="text-rose-500">*</span>
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="e.g. Senior Software Engineer"
          className="w-full px-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors"
        />

        <div className="flex flex-wrap gap-1.5 pt-1">
          {commonTitles.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onTitleChange(t)}
              className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono transition-all ${
                title === t
                  ? 'bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] border-[#18181B] dark:border-[#FAFAFA]'
                  : 'bg-[#F8F9FD] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#363636] text-[#71717A] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E7EB] dark:border-[#363636]">
        {/* Years of Experience Stepper */}
        <div className="space-y-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#A1A1AA]" />
            Years of Experience
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDecrement}
              className="w-10 h-10 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] flex items-center justify-center text-[#71717A] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
              title="Decrease years"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <div className="flex-1 text-center py-2 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl">
              <span className="font-mono text-base font-semibold text-[#18181B] dark:text-[#EDEDED]">
                {experienceYears} {experienceYears === 1 ? 'Year' : 'Years'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleIncrement}
              className="w-10 h-10 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] flex items-center justify-center text-[#71717A] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
              title="Increase years"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Education */}
        <div className="space-y-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1.5">
            <GraduationCap className="h-3.5 w-3.5 text-[#A1A1AA]" />
            Degree & Institution
          </label>
          <input
            type="text"
            value={education}
            onChange={(e) => onEducationChange(e.target.value)}
            placeholder="e.g. M.S. in Computer Science — Stanford"
            className="w-full px-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors"
          />
        </div>
      </div>
    </motion.div>
  );
}
