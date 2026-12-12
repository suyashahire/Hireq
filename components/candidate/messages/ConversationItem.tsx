'use client';

import { motion } from 'motion/react';
import { Trash2, Briefcase } from 'lucide-react';
import type { ChatConversation } from '@/store/useStore';

function getDisplayName(c: ChatConversation): string {
  return c.other_user?.name ?? c.hr_user_name ?? 'Recruiter';
}

interface ConversationItemProps {
  conversation: ChatConversation;
  isSelected: boolean;
  onClick: () => void;
  onDelete?: (e: React.MouseEvent) => void;
  formatTime: (date: string) => string;
}

export default function ConversationItem({
  conversation,
  isSelected,
  onClick,
  onDelete,
  formatTime,
}: ConversationItemProps) {
  const displayName = getDisplayName(conversation);
  const unreadCount = conversation.unread_count_candidate ?? conversation.unread_count ?? 0;
  const hasUnread = unreadCount > 0;
  const lastMsg = conversation.last_message_preview ?? conversation.last_message ?? '';
  const lastTime = conversation.last_message_at ?? conversation.last_message_time ?? conversation.updated_at;

  return (
    <motion.div
      layout
      onClick={onClick}
      className={`group relative flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-all duration-150 ${
        isSelected
          ? 'bg-[#EDEAE5] dark:bg-[#18181B] border border-[#EBE8E1] dark:border-[#363636]'
          : 'hover:bg-[#EDEAE5]/60 dark:hover:bg-[#18181B]/50 border border-transparent'
      }`}
    >
      {/* Avatar */}
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-mono font-medium ${
        isSelected
          ? 'bg-[#1A1915] text-white dark:bg-[#FAFAFA] dark:text-[#18181B]'
          : 'bg-[#EDEAE5] dark:bg-[#18181B] text-[#1A1915] dark:text-[#EDEDED] border border-[#EBE8E1] dark:border-[#363636]'
      }`}>
        {displayName.charAt(0).toUpperCase()}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs truncate ${
            hasUnread ? 'font-semibold text-[#18181B] dark:text-[#EDEDED]' : 'font-medium text-[#18181B] dark:text-[#EDEDED]'
          }`}>
            {displayName}
          </span>
          {lastTime && (
            <span className="font-mono text-[10px] text-[#71717A] dark:text-[#9F9F9F] flex-shrink-0">
              {formatTime(lastTime)}
            </span>
          )}
        </div>
        {conversation.job_title && (
          <p className="font-mono text-[10px] text-[#71717A] dark:text-[#9F9F9F] truncate flex items-center gap-1 mt-0.5">
            <Briefcase className="h-2.5 w-2.5 flex-shrink-0" />
            {conversation.job_title}
          </p>
        )}
        <p className={`text-xs truncate mt-0.5 ${
          hasUnread ? 'text-[#18181B] dark:text-[#EDEDED] font-medium' : 'text-[#71717A] dark:text-[#9F9F9F]'
        }`}>
          {lastMsg || 'No messages exchanged'}
        </p>
      </div>

      {/* Unread badge */}
      {hasUnread && (
        <span className="px-1.5 py-0.5 bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] text-[9px] font-mono rounded-full min-w-[16px] text-center">
          {unreadCount}
        </span>
      )}

      {/* Delete button on hover/focus/touch */}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete conversation with ${displayName}`}
          className="opacity-70 md:opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-md text-[#71717A] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all ml-1 flex-shrink-0"
          title="Delete conversation"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      )}
    </motion.div>
  );
}
