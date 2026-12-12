'use client';

function Shimmer({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-lg bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse ${className}`} />
  );
}

export default function SkeletonDashboard() {
  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#1E1E1E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header skeleton */}
        <div className="mb-8">
          <Shimmer className="h-4 w-28 mb-3" />
          <Shimmer className="h-8 w-64 mb-2" />
          <Shimmer className="h-4 w-48" />
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4 mb-8">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-4 sm:p-5"
            >
              <Shimmer className="h-8 w-8 rounded-lg mb-3" />
              <Shimmer className="h-7 w-12 mb-1" />
              <Shimmer className="h-3 w-16 mb-3" />
              <Shimmer className="h-1 w-full" />
            </div>
          ))}
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Left col */}
          <div className="lg:col-span-8 space-y-6">
            {/* Pipeline skeleton */}
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-5 sm:p-6">
              <Shimmer className="h-5 w-40 mb-6" />
              <div className="flex justify-between">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex flex-col items-center flex-1">
                    <Shimmer className="h-9 w-9 rounded-full" />
                    <Shimmer className="h-3 w-14 mt-2.5" />
                    <Shimmer className="h-5 w-6 mt-1" />
                  </div>
                ))}
              </div>
            </div>

            {/* Applications skeleton */}
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-5 sm:p-6">
              <Shimmer className="h-5 w-32 mb-5" />
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-3">
                  <Shimmer className="h-9 w-9 rounded-xl flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Shimmer className="h-4 w-44" />
                    <Shimmer className="h-3 w-28" />
                  </div>
                  <Shimmer className="h-5 w-16 rounded-md" />
                </div>
              ))}
            </div>
          </div>

          {/* Right col */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] p-5 sm:p-6">
              <Shimmer className="h-5 w-32 mb-4" />
              <div className="flex justify-center mb-4">
                <Shimmer className="h-24 w-24 rounded-full" />
              </div>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2 py-1.5">
                  <Shimmer className="h-4 w-4 rounded-full" />
                  <Shimmer className="h-3 w-28" />
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
