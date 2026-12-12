'use client';

function Shimmer({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-lg bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse ${className}`} />
  );
}

export default function JobCardSkeleton() {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-5 sm:p-6 shadow-xs">
      {/* Header */}
      <div className="flex items-start gap-3.5 mb-4">
        <Shimmer className="w-10 h-10 rounded-xl flex-shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <Shimmer className="h-3 w-24" />
          <Shimmer className="h-4 w-52 sm:w-64" />
        </div>
        <Shimmer className="w-8 h-8 rounded-lg flex-shrink-0" />
      </div>
      {/* Meta info */}
      <div className="flex gap-4 mb-3.5">
        <Shimmer className="h-3 w-20" />
        <Shimmer className="h-3 w-24" />
        <Shimmer className="h-3 w-16" />
      </div>
      {/* Description */}
      <Shimmer className="h-3 w-full mb-1.5" />
      <Shimmer className="h-3 w-4/5 mb-4" />
      {/* Skills */}
      <div className="flex gap-1.5 mb-4">
        <Shimmer className="h-5 w-16 rounded-md" />
        <Shimmer className="h-5 w-20 rounded-md" />
        <Shimmer className="h-5 w-14 rounded-md" />
        <Shimmer className="h-5 w-16 rounded-md" />
      </div>
      {/* Footer */}
      <div className="flex items-center justify-between pt-3.5 border-t border-[#E5E7EB] dark:border-[#363636]">
        <div className="flex gap-3.5">
          <Shimmer className="h-3 w-24" />
          <Shimmer className="h-3 w-20" />
        </div>
        <Shimmer className="h-8 w-28 rounded-xl" />
      </div>
    </div>
  );
}
