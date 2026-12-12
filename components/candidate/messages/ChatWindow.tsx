'use client';

import { useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Briefcase,
  MessageSquare,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import MessageBubble from './MessageBubble';
import MessageComposer from './MessageComposer';
import TypingIndicator from './TypingIndicator';
import type { ChatConversation, ChatMessage } from '@/store/useStore';

function getDisplayName(c: ChatConversation): string {
  return c.other_user?.name ?? c.hr_user_name ?? 'Recruiter';
}

interface ChatWindowProps {
  conversation: ChatConversation | null;
  messages: ChatMessage[];
  currentUserId: string | undefined;
  newMessage: string;
  onNewMessageChange: (value: string) => void;
  onSendMessage: (e: React.FormEvent) => void;
  isSending: boolean;
  onBack: () => void;
  formatTime: (date: string) => string;
  composerDisabled?: boolean;
  showTypingIndicator?: boolean;
  onDeleteConversation?: () => void;
}

export default function ChatWindow({
  conversation,
  messages,
  currentUserId,
  newMessage,
  onNewMessageChange,
  onSendMessage,
  isSending,
  onBack,
  formatTime,
  composerDisabled = false,
  showTypingIndicator = false,
  onDeleteConversation,
}: ChatWindowProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!conversation) {
    return (
      <div className="flex-1 flex flex-col rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-sm overflow-hidden">
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center mb-4 text-[#71717A] dark:text-[#9F9F9F]">
            <MessageSquare className="h-6 w-6" />
          </div>
          <h3 className="font-serif text-xl text-[#18181B] dark:text-[#EDEDED] mb-2">No conversation selected</h3>
          <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] max-w-xs mb-6 leading-relaxed">
            Select a conversation to view messages, or browse open jobs to connect with recruiters.
          </p>
          <Link href="/candidate/jobs">
            <motion.span
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[#18181B] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white shadow-sm transition-all"
            >
              Browse Jobs
              <ArrowRight className="h-3.5 w-3.5" />
            </motion.span>
          </Link>
        </div>
      </div>
    );
  }

  const displayName = getDisplayName(conversation);
  const jobOrCompany = conversation.job_title
    ? `${conversation.job_title}${conversation.company ? ` at ${conversation.company}` : ''}`
    : conversation.company;

  return (
    <div className="flex-1 flex flex-col rounded-2xl border border-[#EBE8E1] dark:border-[#363636] bg-[#FCFBF9] dark:bg-[#262626] shadow-xs overflow-hidden">
      {/* Chat Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-[#EBE8E1] dark:border-[#363636] bg-[#FCFBF9] dark:bg-[#262626] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="md:hidden p-1.5 rounded-lg hover:bg-[#EDEAE5] dark:hover:bg-[#18181B] text-[#787570] transition-colors flex-shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="w-9 h-9 rounded-xl bg-[#EDEAE5] dark:bg-[#18181B] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center flex-shrink-0">
            <span className="font-mono text-xs font-medium text-[#1A1915] dark:text-[#EDEDED]">
              {displayName.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-medium text-xs text-[#18181B] dark:text-[#EDEDED] truncate">{displayName}</h3>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/40 font-medium">
                Hiring Team
              </span>
            </div>
            {jobOrCompany && (
              <p className="font-mono text-[10px] text-[#71717A] dark:text-[#9F9F9F] truncate flex items-center gap-1 mt-0.5">
                <Briefcase className="h-2.5 w-2.5 flex-shrink-0" />
                {jobOrCompany}
              </p>
            )}
          </div>
        </div>
        {onDeleteConversation && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onDeleteConversation}
            className="p-1.5 rounded-lg text-[#71717A] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex-shrink-0"
            title="Delete conversation"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </motion.button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto min-h-0 p-4 space-y-3 bg-[#F6F5F0]/50 dark:bg-[#1E1E1E]/30">
        <AnimatePresence mode="popLayout">
          {messages.length === 0 && !showTypingIndicator ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-12 text-center"
            >
              <MessageSquare className="h-6 w-6 text-[#A1A1AA] mb-2" />
              <p className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED]">No messages yet</p>
              <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5">Send a message to start the conversation</p>
            </motion.div>
          ) : (
            <>
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isOwn={msg.sender_id === currentUserId || !!msg.is_mine}
                  formatTime={formatTime}
                />
              ))}
              {showTypingIndicator && <TypingIndicator />}
            </>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Composer */}
      <MessageComposer
        value={newMessage}
        onChange={onNewMessageChange}
        onSubmit={onSendMessage}
        isSending={isSending}
        disabled={composerDisabled}
      />
    </div>
  );
}
