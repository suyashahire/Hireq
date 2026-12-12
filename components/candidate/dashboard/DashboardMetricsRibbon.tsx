'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  FileText,
  Calendar,
  Gift,
  ShieldCheck,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';

/* ── Animated counter hook ── */
function useCountUp(target: number, duration = 450) {
  const [value, setValue] = useState(0);
  const raf = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (target === 0) {
      setValue(0);
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - (1 - t) * (1 - t))));
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [target, duration]);

  return value;
}

interface DashboardMetricsRibbonProps {
  stats: {
    total: number;
    pending: number;
    screening: number;
    interview: number;
    offers: number;
    hired: number;
    rejected: number;
  };
  atsScore?: number | null;
  upcomingCount?: number;
}

export default function DashboardMetricsRibbon({
  stats,
  atsScore = null,
  upcomingCount = 0,
}: DashboardMetricsRibbonProps) {
  const activeCount = stats.pending + stats.screening + stats.interview;
  const interviewCount = Math.max(stats.interview, upcomingCount);
  const offerCount = stats.offers + stats.hired;

  const displayActive = useCountUp(activeCount);
  const displayInterview = useCountUp(interviewCount);
  const displayOffers = useCountUp(offerCount);
  const displayATS = useCountUp(atsScore ?? 0);

  const tiles = [
    {
      id: 'active',
      label: 'Active Applications',
      value: displayActive,
      isPercentage: false,
      subtitle:
        activeCount > 0
          ? `${stats.interview} interview • ${stats.screening} screening`
          : 'Ready for job exploration',
      icon: FileText,
      href: '/candidate/applications',
      pulse: false,
    },
    {
      id: 'interviews',
      label: 'Scheduled Rounds',
      value: displayInterview,
      isPercentage: false,
      subtitle:
        interviewCount > 0
          ? 'Technical prep session ready'
          : 'Awaiting round invitations',
      icon: Calendar,
      href: '/candidate/applications?tab=interview',
      pulse: interviewCount > 0,
    },
    {
      id: 'offers',
      label: 'Offers & Placements',
      value: displayOffers,
      isPercentage: false,
      subtitle:
        offerCount > 0
          ? `${stats.offers} active offer pending review`
          : 'Market compensation tracking',
      icon: Gift,
      href: '/candidate/applications?tab=offer',
      pulse: stats.offers > 0,
    },
    {
      id: 'ats',
      label: 'ATS Resume Readiness',
      value: atsScore !== null ? displayATS : '—',
      isPercentage: atsScore !== null,
      subtitle:
        atsScore === null
          ? 'Upload resume to score'
          : atsScore >= 80
          ? 'Strong keyword & format parity'
          : 'Bullet optimization recommended',
      icon: ShieldCheck,
      href: '/candidate/resume/insights',
      pulse: false,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-8">
      {tiles.map((tile, i) => {
        const Icon = tile.icon;
        return (
          <motion.div
            key={tile.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.2 }}
          >
            <Link
              href={tile.href}
              className="group block p-4 sm:p-5 rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs hover:border-zinc-400 dark:hover:border-zinc-600 transition-all text-left relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED] transition-colors">
                  <Icon className="h-4 w-4" />
                </div>
                {tile.pulse ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-800/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    LIVE
                  </span>
                ) : (
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#A1A1AA] opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-bold font-mono text-[#18181B] dark:text-[#EDEDED] tracking-tight tabular-nums">
                  {tile.value}
                </span>
                {tile.isPercentage && (
                  <span className="text-base sm:text-lg font-mono font-medium text-[#71717A] dark:text-[#9F9F9F]">
                    %
                  </span>
                )}
              </div>

              <p className="text-xs font-semibold text-[#18181B] dark:text-[#EDEDED] mt-1 truncate">
                {tile.label}
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5 truncate">
                {tile.subtitle}
              </p>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
