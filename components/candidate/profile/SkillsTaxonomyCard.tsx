'use client';

import { useState } from 'react';
import { Award, Plus, X, Hash, Sparkles, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SkillsTaxonomyCardProps {
  skills: string[];
  onAddSkill: (skill: string) => void;
  onRemoveSkill: (skill: string) => void;
}

const suggestedCategories = [
  {
    name: 'Languages',
    items: ['TypeScript', 'Python', 'Go', 'Rust', 'SQL'],
  },
  {
    name: 'Frameworks & Web',
    items: ['React', 'Next.js', 'Node.js', 'FastAPI', 'TailwindCSS'],
  },
  {
    name: 'Cloud & Infrastructure',
    items: ['AWS', 'Docker', 'Kubernetes', 'PostgreSQL', 'Redis'],
  },
];

export default function SkillsTaxonomyCard({
  skills,
  onAddSkill,
  onRemoveSkill,
}: SkillsTaxonomyCardProps) {
  const [input, setInput] = useState('');

  const hasSkillIgnoreCase = (target: string) => {
    const norm = target.trim().toLowerCase();
    return skills.some((s) => s.trim().toLowerCase() === norm);
  };

  const handleAdd = () => {
    const trimmed = input.trim();
    if (trimmed && !hasSkillIgnoreCase(trimmed)) {
      onAddSkill(trimmed);
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <motion.div
      id="section-skills"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
            <Award className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-serif text-base font-normal text-[#18181B] dark:text-[#EDEDED]">
              Skills
            </h3>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
              Core skills used for job matching and recruiter search
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          {skills.length >= 3 ? (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              {skills.length} skills (Target met)
            </span>
          ) : (
            <span className="text-amber-500">
              {skills.length}/3 minimum recommended
            </span>
          )}
        </div>
      </div>

      {/* Input Field */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A] pointer-events-none" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type skill & press Enter (e.g. Distributed Systems, GraphQL)..."
            className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors"
          />
        </div>
        <button
          type="button"
          onClick={handleAdd}
          disabled={!input.trim()}
          className="px-4 py-2.5 bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white rounded-xl text-xs font-medium transition-all disabled:opacity-40 shadow-xs flex items-center gap-1"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* Current Skills Cloud */}
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          <AnimatePresence>
            {skills.map((skill) => (
              <motion.span
                key={skill}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F4F4F5] dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] text-xs font-mono rounded-xl border border-[#E5E7EB] dark:border-[#363636] shadow-2xs group"
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => onRemoveSkill(skill)}
                  className="w-4 h-4 rounded-full hover:bg-[#E5E7EB] dark:hover:bg-[#27272A] flex items-center justify-center transition-colors text-[#71717A] group-hover:text-[#18181B] dark:group-hover:text-[#FAFAFA]"
                  title={`Remove ${skill}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Recommended 1-Click Suggestions */}
      <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#363636] space-y-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F]">
          <Sparkles className="h-3 w-3 text-amber-500" />
          Suggested Skills
        </div>
        <div className="space-y-2">
          {suggestedCategories.map((cat) => (
            <div key={cat.name} className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[10px] text-[#A1A1AA] w-24 flex-shrink-0">
                {cat.name}:
              </span>
              <div className="flex flex-wrap gap-1">
                {cat.items.map((item) => {
                  const alreadyAdded = hasSkillIgnoreCase(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => onAddSkill(item)}
                      className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono transition-all flex items-center gap-1 ${
                        alreadyAdded
                          ? 'bg-[#E5E7EB] dark:bg-[#27272A] border-transparent text-[#A1A1AA] cursor-default opacity-60'
                          : 'bg-[#F8F9FD] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#363636] text-[#71717A] hover:text-[#18181B] dark:hover:text-[#FAFAFA] hover:border-[#18181B] dark:hover:border-[#FAFAFA]'
                      }`}
                    >
                      <span>{item}</span>
                      {!alreadyAdded && <Plus className="h-2.5 w-2.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
