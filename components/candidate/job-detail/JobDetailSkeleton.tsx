'use client';

function Shimmer({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-lg bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse ${className}`} />
  );
}

export default function JobDetailSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Shimmer className="h-4 w-28 mb-5" />
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-6 mb-6 shadow-xs">
        <div className="flex gap-4">
          <Shimmer className="w-12 h-12 rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Shimmer className="h-6 w-3/4" />
            <Shimmer className="h-3.5 w-1/3" />
            <div className="flex gap-2 mt-3">
              <Shimmer className="h-4 w-20" />
              <Shimmer className="h-4 w-24" />
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex gap-2 mb-4">
            <Shimmer className="h-7 w-20 rounded-lg" />
            <Shimmer className="h-7 w-28 rounded-lg" />
            <Shimmer className="h-7 w-24 rounded-lg" />
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-6 shadow-xs">
            <Shimmer className="h-4 w-32 mb-4" />
            <div className="h-px bg-[#E5E7EB] dark:bg-[#27272A] mb-4" />
            <div className="space-y-2">
              <Shimmer className="h-3 w-full" />
              <Shimmer className="h-3 w-5/6" />
              <Shimmer className="h-3 w-4/5" />
            </div>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-6 shadow-xs">
            <Shimmer className="h-4 w-40 mb-4" />
            <div className="h-px bg-[#E5E7EB] dark:bg-[#27272A] mb-4" />
            <div className="space-y-2">
              <Shimmer className="h-3 w-full" />
              <Shimmer className="h-3 w-3/4" />
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-6 shadow-xs">
            <Shimmer className="h-4 w-36 mb-4" />
            <Shimmer className="h-9 w-full rounded-xl mb-2.5" />
            <Shimmer className="h-8 w-full rounded-xl" />
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-6 shadow-xs">
            <Shimmer className="h-4 w-28 mb-4" />
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Shimmer key={i} className="h-6 w-20 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
