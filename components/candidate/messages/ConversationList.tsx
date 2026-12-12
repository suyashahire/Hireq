'use client';

import { MessageSquare, Search } from 'lucide-react';
import ConversationItem from './ConversationItem';
import type { ChatConversation } from '@/store/useStore';

const FILTERS = [
  { value: 'all', label: 'All Chats' },
  { value: 'unread', label: 'Unread' },
];

interface ConversationListProps {
  conversations: ChatConversation[];
  filteredConversations: ChatConversation[];
  selectedId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilter: string;
  onFilterChange: (value: string) => void;
  onSelectConversation: (c: ChatConversation) => void;
  onDeleteConversation?: (conversationId: string) => void;
  formatTime: (date: string) => string;
  isLoading: boolean;
  totalUnread: number;
}

export default function ConversationList({
  filteredConversations,
  selectedId,
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  onSelectConversation,
  onDeleteConversation,
  formatTime,
  isLoading,
  totalUnread,
}: ConversationListProps) {
  return (
    <div className="flex flex-col h-full min-h-0 rounded-2xl border border-[#EBE8E1] dark:border-[#363636] bg-[#FCFBF9] dark:bg-[#262626] shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-[#EBE8E1] dark:border-[#363636] flex-shrink-0">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-serif text-lg font-normal text-[#1A1915] dark:text-[#EDEDED] flex items-center gap-2">
            Messages
            {totalUnread > 0 && (
              <span className="px-1.5 py-0.5 bg-[#1A1915] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] text-[10px] font-mono rounded-full min-w-[18px] text-center">
                {totalUnread}
              </span>
            )}
          </h2>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#787570]" />
          <input
            type="text"
            aria-label="Search conversations"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs border border-[#EBE8E1] dark:border-[#363636] bg-[#EDEAE5] dark:bg-[#18181B] text-[#1A1915] dark:text-[#EDEDED] placeholder-[#787570] focus:outline-none focus:border-[#1A1915] dark:focus:border-[#FAFAFA] transition-all"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EDEAE5] dark:bg-[#18181B] border border-[#EBE8E1] dark:border-[#363636]">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => onFilterChange(f.value)}
              className={`flex-1 px-3 py-1 rounded-lg text-xs font-mono transition-all duration-150 ${
                activeFilter === f.value
                  ? 'bg-[#FCFBF9] dark:bg-[#262626] text-[#1A1915] dark:text-[#EDEDED] shadow-xs border border-[#EBE8E1] dark:border-[#363636]'
                  : 'text-[#787570] dark:text-[#9F9F9F] hover:text-[#1A1915] dark:hover:text-[#FAFAFA]'
              }`}
            >
              {f.label}
              {f.value === 'unread' && totalUnread > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 bg-[#1A1915]/10 dark:bg-[#FAFAFA]/10 text-[#1A1915] dark:text-[#EDEDED] text-[9px] font-mono rounded-full">
                  {totalUnread}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto min-h-0 p-2">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-5 h-5 border border-[#18181B] dark:border-[#FAFAFA] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center px-4">
            <MessageSquare className="h-6 w-6 text-[#A1A1AA] mb-2" />
            <p className="text-xs font-medium text-[#18181B] dark:text-[#EDEDED]">
              {activeFilter === 'unread' ? 'No unread messages' : 'No conversations yet'}
            </p>
            <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F] mt-0.5">
              {activeFilter === 'unread'
                ? 'You are all caught up.'
                : 'Messages with recruiters will appear here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredConversations.map((c) => (
              <ConversationItem
                key={c.id}
                conversation={c}
                isSelected={selectedId === c.id}
                onClick={() => onSelectConversation(c)}
                onDelete={
                  onDeleteConversation
                    ? (e) => {
                        e.stopPropagation();
                        onDeleteConversation(c.id);
                      }
                    : undefined
                }
                formatTime={formatTime}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
