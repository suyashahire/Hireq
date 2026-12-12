'use client';

import { motion } from 'motion/react';
import {
  LayoutDashboard,
  Shield,
  Target,
  Lightbulb,
  Wand2,
} from 'lucide-react';

export type InsightTab = 'overview' | 'ats' | 'job-match' | 'improvements' | 'optimize';

interface TabDef {
  id: InsightTab;
  label: string;
  icon: React.ElementType;
}

const TABS: TabDef[] = [
  { id: 'overview', label: 'Score Overview', icon: LayoutDashboard },
  { id: 'ats', label: 'ATS Breakdown', icon: Shield },
  { id: 'job-match', label: 'Role Alignment', icon: Target },
  { id: 'improvements', label: 'Action Items', icon: Lightbulb },
  { id: 'optimize', label: 'STAR Optimizer', icon: Wand2 },
];

interface ResumeInsightsTabsProps {
  activeTab: InsightTab;
  onChange: (tab: InsightTab) => void;
}

export default function ResumeInsightsTabs({ activeTab, onChange }: ResumeInsightsTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Resume insights views"
      className="flex gap-1 p-1 rounded-2xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] overflow-x-auto scrollbar-none"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
              isActive
                ? 'text-[#18181B] dark:text-[#EDEDED]'
                : 'text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="insight-tab-bg"
                className="absolute inset-0 bg-white dark:bg-[#262626] rounded-xl shadow-sm border border-[#E5E7EB] dark:border-[#363636]"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
