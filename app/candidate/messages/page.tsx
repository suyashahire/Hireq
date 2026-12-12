'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, AlertCircle, Loader2 } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useRealtimeUpdates, RealtimeEvent } from '@/hooks/useRealtimeUpdates';
import * as api from '@/lib/api';
import { MessagesSkeleton } from '@/components/ui/Skeleton';
import type { ChatConversation } from '@/store/useStore';
import { ConversationList, ChatWindow } from '@/components/candidate/messages';

export default function CandidateMessagesPage() {
  const {
    user,
    conversations,
    setConversations,
    currentConversationMessages,
    setCurrentConversationMessages,
    addMessage,
  } = useStore();

  const [selectedConversation, setSelectedConversation] = useState<ChatConversation | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showTypingIndicator, setShowTypingIndicator] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const selectedConversationRef = useRef<ChatConversation | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);
  const latestConvReqRef = useRef(0);

  // Keep ref in sync for WebSocket callback and clean up typing on unmount
  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (isTypingRef.current && selectedConversationRef.current) {
        api.sendTypingIndicator(selectedConversationRef.current.id, false).catch(() => {});
      }
    };
  }, []);

  // Close delete modal on Escape key
  useEffect(() => {
    if (!deleteConfirm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        setDeleteConfirm(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteConfirm, isDeleting]);

  // Real-time message updates via WebSocket
  useRealtimeUpdates({
    userId: user?.id,
    enabled: !!user?.id,
    onEvent: useCallback((event: RealtimeEvent) => {
      if (event.type === 'new_message') {
        const data = event.data;
        const currentConv = selectedConversationRef.current;
        if (currentConv && data.conversation_id === currentConv.id) {
          setShowTypingIndicator(false);
          const convId = currentConv.id;
          api.getConversationMessages(convId).then(res => {
            if (selectedConversationRef.current?.id === convId) {
              setCurrentConversationMessages(res.messages || []);
            }
          }).catch(() => {});
          api.markMessagesAsRead(convId)
            .then(() => api.getConversations())
            .then(res => setConversations(res.conversations || []))
            .catch(() => {});
        } else {
          api.getConversations().then(res => {
            setConversations(res.conversations || []);
          }).catch(() => {});
        }
      }

      if (event.type === 'typing_started' || event.type === 'typing_stopped') {
        const data = event.data;
        const currentConv = selectedConversationRef.current;
        if (currentConv && data.conversation_id === currentConv.id) {
          setShowTypingIndicator(event.type === 'typing_started');
        }
      }

      if (event.type === 'messages_read') {
        const data = event.data;
        const currentConv = selectedConversationRef.current;
        if (currentConv && data.conversation_id === currentConv.id) {
          const convId = currentConv.id;
          api.getConversationMessages(convId).then(res => {
            if (selectedConversationRef.current?.id === convId) {
              setCurrentConversationMessages(res.messages || []);
            }
          }).catch(() => {});
        }
      }
    }, [setConversations, setCurrentConversationMessages]),
  });

  const fetchConversations = useCallback(async () => {
    try {
      setIsLoading(true);
      setActionError(null);
      const data = await api.getConversations();
      setConversations(data.conversations || []);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to load conversations.');
    } finally {
      setIsLoading(false);
    }
  }, [setConversations]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const fetchMessages = useCallback(
    async (conversationId: string) => {
      const reqId = ++latestConvReqRef.current;
      try {
        setActionError(null);
        const data = await api.getConversationMessages(conversationId);
        if (reqId !== latestConvReqRef.current) return;
        setCurrentConversationMessages(data.messages || []);
        await api.markMessagesAsRead(conversationId);
        if (reqId !== latestConvReqRef.current) return;
        const fresh = await api.getConversations();
        if (reqId !== latestConvReqRef.current) return;
        setConversations(fresh.conversations || []);
      } catch (err) {
        if (reqId === latestConvReqRef.current) {
          setActionError(err instanceof Error ? err.message : 'Failed to load messages.');
        }
      }
    },
    [setConversations, setCurrentConversationMessages]
  );

  const handleSelectConversation = useCallback(
    (conversation: ChatConversation) => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      if (isTypingRef.current && selectedConversationRef.current) {
        isTypingRef.current = false;
        api.sendTypingIndicator(selectedConversationRef.current.id, false).catch(() => {});
      }
      setShowTypingIndicator(false);
      setActionError(null);
      setSelectedConversation(conversation);
      fetchMessages(conversation.id);
    },
    [fetchMessages]
  );

  const handleDeleteConversation = async (conversationId: string) => {
    if (isDeleting) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await api.deleteConversation(conversationId);
      setConversations(conversations.filter(c => c.id !== conversationId));
      if (selectedConversation?.id === conversationId) {
        setSelectedConversation(null);
        setCurrentConversationMessages([]);
      }
      setDeleteConfirm(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete conversation.');
      setDeleteConfirm(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const receiverId = selectedConversation?.other_user?.id ?? selectedConversation?.hr_user_id;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation || !receiverId) return;

    try {
      setIsSending(true);
      setActionError(null);
      const message = await api.sendMessage(
        receiverId,
        newMessage.trim(),
        selectedConversation.job_id
      );
      const sentPreview = newMessage.trim();
      addMessage(message);
      setNewMessage('');
      setConversations(
        conversations.map((c) =>
          c.id === selectedConversation.id
            ? {
                ...c,
                last_message_preview: sentPreview,
                last_message_at: new Date().toISOString(),
              }
            : c
        )
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to send message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const formatTime = useCallback((dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const diff = Math.max(0, now.getTime() - date.getTime());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0 && date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
    if (days <= 1) return 'Yesterday';
    if (days < 7) return date.toLocaleDateString('en-US', { weekday: 'short' });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }, []);

  const filteredConversations = conversations.filter((c) => {
    const matchesSearch =
      (c.other_user?.name ?? c.hr_user_name ?? '')
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      (c.job_title ?? '')
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      (c.company ?? '')
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

    if (activeFilter === 'unread') {
      const unread = c.unread_count_candidate ?? c.unread_count ?? 0;
      return matchesSearch && unread > 0;
    }
    return matchesSearch;
  });

  const totalUnread = conversations.reduce(
    (sum, c) => sum + (c.unread_count_candidate ?? c.unread_count ?? 0),
    0
  );

  if (isLoading) {
    return <MessagesSkeleton />;
  }

  return (
    <div className="h-[calc(100vh-140px)] min-h-[520px] flex flex-col">
      {actionError && (
        <div className="px-4 sm:px-6 pt-3 max-w-6xl mx-auto w-full">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-xs text-rose-700 dark:text-rose-300">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
              {actionError}
            </span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-[11px] font-mono underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      <div className="flex-1 flex min-h-0 gap-4 p-4 sm:p-6 max-w-6xl mx-auto w-full">
        {/* Left: Conversations sidebar ~30% */}
        <aside
          className={`w-full flex-shrink-0 flex flex-col min-h-0 ${
            selectedConversation ? 'hidden md:flex md:w-[32%] md:max-w-[360px]' : 'flex md:w-[32%] md:max-w-[360px]'
          }`}
        >
          <ConversationList
            conversations={conversations}
            filteredConversations={filteredConversations}
            selectedId={selectedConversation?.id ?? null}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            onSelectConversation={handleSelectConversation}
            onDeleteConversation={(id) => setDeleteConfirm(id)}
            formatTime={formatTime}
            isLoading={isLoading}
            totalUnread={totalUnread}
          />
        </aside>

        {/* Soft hairline divider */}
        <div
          className="hidden md:block w-px flex-shrink-0 bg-[#E5E7EB] dark:bg-[#27272A]"
          aria-hidden
        />

        {/* Right: Chat panel */}
        <main className="flex-1 flex min-w-0 min-h-0">
          <AnimatePresence mode="wait">
            <ChatWindow
              key={selectedConversation?.id ?? 'empty'}
              conversation={selectedConversation}
              messages={currentConversationMessages}
              currentUserId={user?.id}
              newMessage={newMessage}
              onNewMessageChange={(val) => {
                setNewMessage(val);
                if (selectedConversation) {
                  if (!isTypingRef.current) {
                    isTypingRef.current = true;
                    api.sendTypingIndicator(selectedConversation.id, true).catch(() => {});
                  }
                  if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                  typingTimeoutRef.current = setTimeout(() => {
                    isTypingRef.current = false;
                    if (selectedConversation) {
                      api.sendTypingIndicator(selectedConversation.id, false).catch(() => {});
                    }
                  }, 2000);
                }
              }}
              onSendMessage={(e) => {
                if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                if (isTypingRef.current && selectedConversation) {
                  isTypingRef.current = false;
                  api.sendTypingIndicator(selectedConversation.id, false).catch(() => {});
                }
                handleSendMessage(e);
              }}
              isSending={isSending}
              onBack={() => setSelectedConversation(null)}
              formatTime={formatTime}
              showTypingIndicator={showTypingIndicator}
              onDeleteConversation={
                selectedConversation ? () => setDeleteConfirm(selectedConversation.id) : undefined
              }
            />
          </AnimatePresence>
        </main>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-conv-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => !isDeleting && setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#262626] rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-[#E5E7EB] dark:border-[#363636]"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/50 dark:border-rose-800/40 flex items-center justify-center text-rose-600 dark:text-rose-400">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="delete-conv-title" className="font-serif text-lg font-normal text-[#18181B] dark:text-[#EDEDED]">Delete Conversation</h3>
                </div>
              </div>
              <p className="text-xs text-[#71717A] dark:text-[#9F9F9F] mb-6 leading-relaxed">
                Are you sure you want to delete this conversation? This will remove your message history with this recruiter.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#363636] text-[#71717A] dark:text-[#9F9F9F] hover:text-[#18181B] dark:hover:text-[#FAFAFA] font-medium text-xs transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => handleDeleteConversation(deleteConfirm)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition-all shadow-sm disabled:opacity-50"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Deleting…
                    </>
                  ) : (
                    'Delete'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
