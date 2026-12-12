'use client';

import { motion } from 'motion/react';
import { FileText, Clock, Users, Award, ChevronRight } from 'lucide-react';

export interface ApplicationsOverviewRibbonProps {
  total: number;
  inFlightCount: number;
  interviewCount: number;
  offersCount: number;
  activeFilter: string;
  onSelectFilter: (status: string) => void;
  className?: string;
}

export default function ApplicationsOverviewRibbon({
  total,
  inFlightCount,
  interviewCount,
  offersCount,
  activeFilter,
  onSelectFilter,
  className = '',
}: ApplicationsOverviewRibbonProps) {
  const cards = [
    {
      id: '',
      label: 'All Applications',
      subtitle: 'Complete pipeline history',
      value: total,
      icon: FileText,
      active: activeFilter === '',
    },
    {
      id: 'screening',
      label: 'In Review',
      subtitle: 'Applied & screening stage',
      value: inFlightCount,
      icon: Clock,
      active: activeFilter === 'screening' || activeFilter === 'applied',
      onClickTarget: activeFilter === 'screening' ? '' : 'screening',
    },
    {
      id: 'interview',
      label: 'Interviews',
      subtitle: 'Technical & hiring rounds',
      value: interviewCount,
      icon: Users,
      active: activeFilter === 'interview',
      onClickTarget: activeFilter === 'interview' ? '' : 'interview',
    },
    {
      id: 'offer',
      label: 'Offers',
      subtitle: 'Offers & confirmed hires',
      value: offersCount,
      icon: Award,
      active: activeFilter === 'offer' || activeFilter === 'hired',
      onClickTarget: activeFilter === 'offer' ? '' : 'offer',
    },
  ];

  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 ${className}`}>
      {cards.map((card, i) => {
        const Icon = card.icon;
        const targetId = card.onClickTarget !== undefined ? card.onClickTarget : card.id;

        return (
          <motion.button
            key={card.label}
            type="button"
            onClick={() => onSelectFilter(targetId)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.2 }}
            className={`group relative rounded-2xl p-4 sm:p-5 text-left transition-all border shadow-xs ${
              card.active
                ? 'bg-white dark:bg-[#262626] border-[#18181B] dark:border-white ring-1 ring-[#18181B] dark:ring-white'
                : 'bg-white dark:bg-[#262626] border-[#E5E7EB] dark:border-[#363636] hover:border-zinc-400 dark:hover:border-zinc-600'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div
                className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
                  card.active
                    ? 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] border-transparent'
                    : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#9F9F9F] border-[#E5E7EB] dark:border-[#363636] group-hover:text-[#18181B] dark:group-hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <ChevronRight
                className={`h-3.5 w-3.5 transition-transform ${
                  card.active
                    ? 'text-[#18181B] dark:text-white translate-x-0.5'
                    : 'text-[#A1A1AA] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5'
                }`}
              />
            </div>

            <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#18181B] dark:text-white">
              {card.value}
            </p>
            <p className="text-xs font-semibold text-[#18181B] dark:text-white mt-1">
              {card.label}
            </p>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5 line-clamp-1">
              {card.subtitle}
            </p>
          </motion.button>
        );
      })}
    </div>
  );
}
