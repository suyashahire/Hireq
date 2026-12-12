'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';

/* ── Animated counter hook ── */
function useCountUp(target: number, duration = 500) {
  const [value, setValue] = useState(0);
  const raf = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (target === 0) { setValue(0); return; }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - (1 - t) * (1 - t))));
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [target, duration]);

  return value;
}

interface KpiCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  accentColor?: string;
  href?: string;
  progressPercent?: number;
  trend?: string;
  index?: number;
}

export default function KpiCard({
  label,
  value,
  icon: Icon,
  href = '/candidate/applications',
  progressPercent,
  trend,
  index = 0,
}: KpiCardProps) {
  const display = useCountUp(value);

  const inner = (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.2 }}
      className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs transition-all duration-150 hover:border-zinc-400 dark:hover:border-zinc-600 hover:shadow-sm"
    >
      <div className="p-4 sm:p-5">
        {/* Icon squircle */}
        <div
          className="w-8 h-8 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white mb-2.5 transition-colors"
          aria-hidden
        >
          <Icon className="h-4 w-4" />
        </div>

        {/* Value + trend */}
        <p className="text-2xl font-bold font-mono tabular-nums text-[#18181B] dark:text-white leading-none">
          {display}
        </p>
        <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] mt-1.5">
          {label}
        </p>

        {trend && (
          <span className="inline-block mt-1.5 text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F] bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded px-1.5 py-0.5">
            {trend}
          </span>
        )}

        {/* Sparkline bar */}
        {progressPercent !== undefined && (
          <div className="mt-3 h-1 w-full rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, progressPercent)}%` }}
              transition={{ delay: index * 0.03 + 0.15, duration: 0.4, ease: 'easeOut' }}
              className="h-full rounded-full bg-[#18181B] dark:bg-white"
            />
          </div>
        )}
      </div>
    </motion.div>
  );

  if (href) {
    return (
      <Link href={href} className="block focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 rounded-2xl">
        {inner}
      </Link>
    );
  }
  return inner;
}
