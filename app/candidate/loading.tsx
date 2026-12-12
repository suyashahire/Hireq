export default function CandidateLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center space-y-3">
        <div className="w-8 h-8 border border-[#18181B] dark:border-[#FAFAFA] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="font-mono text-xs text-[#71717A] dark:text-[#9F9F9F]">Loading your workspace...</p>
      </div>
    </div>
  );
}
