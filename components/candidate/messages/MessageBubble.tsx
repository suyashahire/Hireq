'use client';

import { motion } from 'motion/react';
import { Check, CheckCheck } from 'lucide-react';
import type { ChatMessage } from '@/store/useStore';

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  formatTime: (date: string) => string;
}

export default function MessageBubble({ message, isOwn, formatTime }: MessageBubbleProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
          isOwn
            ? 'bg-[#1A1915] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] rounded-br-sm shadow-xs'
            : 'bg-[#FCFBF9] dark:bg-[#262626] text-[#1A1915] dark:text-[#EDEDED] border border-[#EBE8E1] dark:border-[#363636] rounded-bl-sm'
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        <div className={`flex items-center justify-end gap-1 mt-1 font-mono text-[9px] ${
          isOwn ? 'text-white/60 dark:text-[#18181B]/60' : 'text-[#71717A] dark:text-[#9F9F9F]'
        }`}>
          <span>
            {formatTime(message.created_at ?? message.timestamp ?? message.sent_at ?? '')}
          </span>
          {isOwn && (
            message.is_read
              ? <CheckCheck className="h-2.5 w-2.5" />
              : <Check className="h-2.5 w-2.5" />
          )}
        </div>
      </div>
    </motion.div>
  );
}
