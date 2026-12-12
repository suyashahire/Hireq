'use client';

function Shimmer({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-lg bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse ${className}`} />
  );
}

export default function ApplicationSkeleton() {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex gap-3.5 flex-1 min-w-0">
          <Shimmer className="w-10 h-10 rounded-xl flex-shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <Shimmer className="h-4 w-48 sm:w-56" />
            <Shimmer className="h-3 w-32" />
            <Shimmer className="h-3 w-24" />
          </div>
        </div>
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <Shimmer className="h-6 w-20 rounded-md" />
          <Shimmer className="h-7 w-16 rounded-lg" />
          <Shimmer className="h-7 w-16 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
