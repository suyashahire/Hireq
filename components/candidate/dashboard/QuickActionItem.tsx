'use client';

import Link from 'next/link';
import { LucideIcon, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';

interface QuickActionItemProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  href: string;
  iconBgClass?: string;
}

export default function QuickActionItem({
  title,
  subtitle,
  icon: Icon,
  href,
}: QuickActionItemProps) {
  return (
    <Link href={href} className="block group focus:outline-none focus-visible:underline rounded-xl">
      <div className="flex items-center gap-3 p-3 rounded-xl border border-[#E5E7EB] dark:border-[#363636] bg-[#F8F9FD] dark:bg-[#18181B] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors shadow-xs">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-white">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#18181B] dark:text-white group-hover:underline">
            {title}
          </p>
          <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] truncate">{subtitle}</p>
        </div>
        <ChevronRight className="h-3.5 w-3.5 text-[#A1A1AA] flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
      </div>
    </Link>
  );
}
