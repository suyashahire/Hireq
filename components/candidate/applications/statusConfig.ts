import {
  Clock,
  FileSearch,
  Users,
  Gift,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export const statusConfig: Record<
  string,
  { icon: LucideIcon; label: string; badge: string; color: string; bgColor: string; borderColor: string }
> = {
  pending_approval: {
    icon: Clock,
    label: 'Pending Approval',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40',
    color: 'text-amber-700 dark:text-amber-400',
    bgColor: 'bg-amber-50 dark:bg-amber-950/30',
    borderColor: 'border-amber-200 dark:border-amber-800/40',
  },
  applied: {
    icon: Clock,
    label: 'Applied',
    badge: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700',
    color: 'text-zinc-700 dark:text-zinc-300',
    bgColor: 'bg-zinc-100 dark:bg-zinc-800',
    borderColor: 'border-zinc-200 dark:border-zinc-700',
  },
  screening: {
    icon: FileSearch,
    label: 'Under Review',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40',
    color: 'text-amber-700 dark:text-amber-400',
    bgColor: 'bg-amber-50 dark:bg-amber-950/30',
    borderColor: 'border-amber-200 dark:border-amber-800/40',
  },
  interview: {
    icon: Users,
    label: 'Interview',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40',
    color: 'text-emerald-700 dark:text-emerald-400',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950/30',
    borderColor: 'border-emerald-200 dark:border-emerald-800/40',
  },
  offer: {
    icon: Gift,
    label: 'Offer Received',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/50 font-semibold',
    color: 'text-emerald-800 dark:text-emerald-300',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/40',
    borderColor: 'border-emerald-300 dark:border-emerald-700/50',
  },
  hired: {
    icon: CheckCircle,
    label: 'Hired',
    badge: 'bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] font-semibold',
    color: 'text-white dark:text-[#18181B]',
    bgColor: 'bg-[#18181B] dark:bg-white',
    borderColor: 'border-transparent',
  },
  rejected: {
    icon: XCircle,
    label: 'Not Selected',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40',
    color: 'text-rose-700 dark:text-rose-400',
    bgColor: 'bg-rose-50 dark:bg-rose-950/30',
    borderColor: 'border-rose-200 dark:border-rose-800/40',
  },
  withdrawn: {
    icon: AlertCircle,
    label: 'Withdrawn',
    badge: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700',
    color: 'text-zinc-600 dark:text-zinc-400',
    bgColor: 'bg-zinc-100 dark:bg-zinc-800',
    borderColor: 'border-zinc-200 dark:border-zinc-700',
  },
};

export const statusFilterOptions = [
  { value: '', label: 'All' },
  { value: 'applied', label: 'Applied' },
  { value: 'screening', label: 'Under Review' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'hired', label: 'Hired' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];
