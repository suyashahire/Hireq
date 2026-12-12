'use client';

import { motion } from 'motion/react';

export default function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex items-center gap-2"
    >
      <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl rounded-bl-sm bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636]">
        <motion.span
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 0.5, repeat: Infinity, delay: 0 }}
          className="w-1.5 h-1.5 bg-[#71717A] dark:bg-[#9F9F9F] rounded-full"
        />
        <motion.span
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 0.5, repeat: Infinity, delay: 0.15 }}
          className="w-1.5 h-1.5 bg-[#71717A] dark:bg-[#9F9F9F] rounded-full"
        />
        <motion.span
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 0.5, repeat: Infinity, delay: 0.3 }}
          className="w-1.5 h-1.5 bg-[#71717A] dark:bg-[#9F9F9F] rounded-full"
        />
      </div>
      <span className="font-mono text-[10px] text-[#71717A] dark:text-[#9F9F9F]">Recruiter typing…</span>
    </motion.div>
  );
}
