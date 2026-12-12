'use client';

import { Send } from 'lucide-react';
import { motion } from 'motion/react';

interface MessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSending: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export default function MessageComposer({
  value,
  onChange,
  onSubmit,
  isSending,
  disabled = false,
  placeholder = 'Type a message to the hiring team...',
}: MessageComposerProps) {
  const canSend = value.trim().length > 0 && !isSending && !disabled;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSubmit(e as unknown as React.FormEvent);
      }
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="flex-shrink-0 border-t border-[#EBE8E1] dark:border-[#363636] bg-[#FCFBF9] dark:bg-[#262626] p-3"
    >
      <div className="flex items-end gap-2">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          className="flex-1 resize-none rounded-xl bg-[#EDEAE5] dark:bg-[#18181B] border border-[#EBE8E1] dark:border-[#363636] px-3.5 py-2 text-xs text-[#1A1915] dark:text-[#EDEDED] placeholder-[#787570] focus:outline-none focus:border-[#1A1915] dark:focus:border-[#FAFAFA] disabled:opacity-50 transition-all max-h-28"
          style={{ minHeight: '38px' }}
        />
        <motion.button
          type="submit"
          disabled={!canSend}
          whileHover={canSend ? { scale: 1.02 } : {}}
          whileTap={canSend ? { scale: 0.98 } : {}}
          className={`p-2.5 rounded-xl transition-all flex-shrink-0 ${
            canSend
              ? 'bg-[#1A1915] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white shadow-xs'
              : 'bg-[#EDEAE5] dark:bg-[#18181B] text-[#787570] dark:text-[#71717A] cursor-not-allowed'
          }`}
          aria-label="Send message"
        >
          <Send className="h-3.5 w-3.5" />
        </motion.button>
      </div>
      <div className="flex items-center justify-between mt-2 px-1 text-[10px] text-[#787570] dark:text-[#71717A] font-mono">
        <span>Press Enter to send</span>
        <span>Shift+Enter for new line</span>
      </div>
    </form>
  );
}
