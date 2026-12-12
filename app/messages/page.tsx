"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useRealtimeUpdates, RealtimeEvent } from "@/hooks/useRealtimeUpdates";
import {
  MessageSquare,
  Send,
  Search,
  CheckCheck,
  ArrowLeft,
  Briefcase,
  ArrowRight,
  Mail,
  Check,
  FileText,
  X,
  AlertCircle,
  Trash2,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import * as api from "@/lib/api";
import { MessagesSkeleton } from "@/components/ui/Skeleton";

// ============================================================================
// INTERFACES
// ============================================================================

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  sent_at: string;
  read_at?: string | null;
}

interface Conversation {
  id: string;
  hr_user_id?: string;
  candidate_user_id?: string;
  candidate_user_name?: string;
  candidate_email?: string;
  job_id?: string;
  job_title?: string;
  last_message_at: string;
  last_message_preview?: string;
  unread_count_hr?: number;
}

// ============================================================================
// FILTER CONFIGURATION
// ============================================================================

const conversationFilters = [
  { value: "all", label: "All Chats" },
  { value: "unread", label: "Unread" },
];

// ============================================================================
// REUSABLE COMPONENTS
// ============================================================================

// Conversation Item Component
interface ConversationItemProps {
  conversation: Conversation;
  isSelected: boolean;
  onClick: () => void;
  onDelete: (e: React.MouseEvent) => void;
  formatTime: (date: string) => string;
}

function ConversationItem({
  conversation,
  isSelected,
  onClick,
  onDelete,
  formatTime,
}: ConversationItemProps) {
  const hasUnread = (conversation.unread_count_hr || 0) > 0;
  const displayName =
    conversation.candidate_user_name || "Unknown Candidate";

  return (
    <motion.div
      onClick={onClick}
      className={`group relative flex items-start gap-3 p-3 mx-2 rounded-xl cursor-pointer transition-all ${
        isSelected
          ? "bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] shadow-xs"
          : "hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#18181B] dark:text-white border border-transparent"
      }`}
    >
      {/* Letter Avatar */}
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold ${
          isSelected
            ? "bg-white/20 dark:bg-[#18181B]/20 text-white dark:text-[#18181B]"
            : "bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white border border-[#E5E7EB] dark:border-[#27272A]"
        }`}
      >
        {displayName.charAt(0).toUpperCase()}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-xs truncate ${
              isSelected
                ? "font-bold text-white dark:text-[#18181B]"
                : hasUnread
                  ? "font-bold text-[#18181B] dark:text-white"
                  : "font-medium text-[#18181B] dark:text-white"
            }`}
          >
            {displayName}
          </span>
          <span className={`text-[10px] font-mono flex-shrink-0 ${
            isSelected ? "text-white/70 dark:text-[#18181B]/70" : "text-[#71717A] dark:text-[#A1A1AA]"
          }`}>
            {formatTime(conversation.last_message_at)}
          </span>
        </div>

        {conversation.job_title && (
          <p className={`text-[11px] truncate flex items-center gap-1 mt-0.5 ${
            isSelected ? "text-white/70 dark:text-[#18181B]/70" : "text-[#71717A] dark:text-[#A1A1AA]"
          }`}>
            <Briefcase className="h-2.5 w-2.5 flex-shrink-0" />
            <span>{conversation.job_title}</span>
          </p>
        )}

        <div className="flex items-center justify-between mt-1">
          <p
            className={`text-[11px] truncate ${
              isSelected
                ? "text-white/80 dark:text-[#18181B]/80"
                : hasUnread
                  ? "text-[#18181B] dark:text-white font-medium"
                  : "text-[#71717A] dark:text-[#A1A1AA]"
            }`}
          >
            {conversation.last_message_preview || "No messages yet"}
          </p>
          {hasUnread && (
            <span className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full min-w-[18px] text-center flex-shrink-0 ml-2 ${
              isSelected
                ? "bg-white text-[#18181B] dark:bg-[#18181B] dark:text-white"
                : "bg-[#18181B] dark:bg-white text-white dark:text-[#18181B]"
            }`}>
              {conversation.unread_count_hr}
            </span>
          )}
        </div>
      </div>

      {/* Delete on hover */}
      <button
        onClick={onDelete}
        className={`absolute bottom-2 right-2 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-all ${
          isSelected
            ? "text-white/60 hover:text-white hover:bg-white/20"
            : "text-[#A1A1AA] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
        }`}
        title="Delete conversation"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </motion.div>
  );
}

// Message Bubble Component
interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  formatTime: (date: string) => string;
}

function MessageBubble({
  message,
  isOwn,
  formatTime,
}: MessageBubbleProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[75%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
          isOwn
            ? "bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-br-sm shadow-xs"
            : "bg-white dark:bg-[#18181B] text-[#18181B] dark:text-white border border-[#E5E7EB] dark:border-[#27272A] rounded-bl-sm shadow-xs"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        <div
          className={`flex items-center justify-end gap-1 mt-1 font-mono text-[10px] ${
            isOwn ? "text-white/60 dark:text-[#18181B]/60" : "text-[#71717A] dark:text-[#A1A1AA]"
          }`}
        >
          <span>{formatTime(message.sent_at)}</span>
          {isOwn &&
            (message.read_at ? (
              <CheckCheck className="h-3 w-3" />
            ) : (
              <Check className="h-3 w-3" />
            ))}
        </div>
      </div>
    </motion.div>
  );
}

// Message Composer Component
interface MessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSending: boolean;
  disabled?: boolean;
}

function MessageComposer({
  value,
  onChange,
  onSubmit,
  isSending,
  disabled,
}: MessageComposerProps) {
  const canSend = value.trim().length > 0 && !isSending && !disabled;

  return (
    <div className="flex-shrink-0 border-t border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] p-3">
      {disabled ? (
        <div className="flex items-center justify-center py-2.5 text-xs text-[#71717A] dark:text-[#A1A1AA] bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl border border-[#E5E7EB] dark:border-[#27272A]">
          <Mail className="h-3.5 w-3.5 mr-2" />
          Messaging is currently unavailable
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex items-end gap-2">
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Type a message to the candidate..."
            rows={1}
            className="flex-1 resize-none rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] px-3.5 py-2 text-xs text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all max-h-32"
            style={{ minHeight: "38px" }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (canSend) onSubmit(e);
              }
            }}
          />
          <button
            type="submit"
            disabled={!canSend}
            className={`p-2 rounded-xl transition-all flex-shrink-0 ${
              canSend
                ? "bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] shadow-xs"
                : "bg-[#F4F4F5] dark:bg-[#27272A] text-[#A1A1AA] cursor-not-allowed"
            }`}
          >
            {isSending ? (
              <div className="w-4 h-4 border-2 border-white dark:border-[#18181B] border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>
      )}
    </div>
  );
}

// Empty State Component
function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
      <div className="w-12 h-12 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center mb-3 text-[#18181B] dark:text-white shadow-xs">
        <MessageSquare className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-bold text-[#18181B] dark:text-white mb-1">
        Candidate Messaging
      </h3>
      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] max-w-xs mb-4 leading-relaxed">
        Select a conversation from the left to view messages, or start a new dialogue from the Results page.
      </p>
      <Link href="/results">
        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] shadow-xs transition-all">
          <FileText className="h-3.5 w-3.5" />
          <span>View Candidates</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </Link>
    </div>
  );
}

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================

function HRMessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const candidateIdParam = searchParams.get("candidateId");
  const candidateNameParam = searchParams.get("name");
  const {
    user,
    isAuthenticated,
    isHydrated,
    conversations,
    setConversations,
    currentConversationMessages,
    setCurrentConversationMessages,
    addMessage,
  } = useStore();

  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [candidateHandled, setCandidateHandled] = useState(false);
  const [showTypingIndicator, setShowTypingIndicator] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const selectedConversationRef = useRef<Conversation | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  // Real-time message updates via WebSocket
  useRealtimeUpdates({
    userId: user?.id,
    enabled: isAuthenticated && isHydrated,
    onEvent: useCallback(
      (event: RealtimeEvent) => {
        if (event.type === "new_message") {
          const data = event.data;
          const currentConv = selectedConversationRef.current;
          if (
            currentConv &&
            currentConv.id !== "new" &&
            data.conversation_id === currentConv.id
          ) {
            api
              .getConversationMessages(currentConv.id)
              .then((res) => {
                setCurrentConversationMessages(res.messages || []);
              })
              .catch(() => {});
          }
          api
            .getConversations()
            .then((res) => {
              const hrConversations = (res.conversations || []).map(
                (c) => ({
                  ...c,
                  candidate_user_id:
                    c.other_user?.id || c.candidate_user_id,
                  candidate_user_name:
                    c.other_user?.name || c.candidate_user_name,
                  candidate_email:
                    c.other_user?.email || c.candidate_email,
                  unread_count_hr:
                    c.unread_count ?? c.unread_count_hr ?? 0,
                })
              );
              setConversations(hrConversations);
            })
            .catch(() => {});
        }

        // Typing indicator events
        if (event.type === "typing_started" || event.type === "typing_stopped") {
          const data = event.data;
          const currentConv = selectedConversationRef.current;
          if (currentConv && data.conversation_id === currentConv.id) {
            setShowTypingIndicator(event.type === "typing_started");
          }
        }

        // Read receipts — update check marks in real-time
        if (event.type === "messages_read") {
          const data = event.data;
          const currentConv = selectedConversationRef.current;
          if (currentConv && data.conversation_id === currentConv.id) {
            // Re-fetch messages to get updated read_at timestamps
            api
              .getConversationMessages(currentConv.id)
              .then((res) => {
                setCurrentConversationMessages(res.messages || []);
              })
              .catch(() => {});
          }
        }
      },
      [setConversations, setCurrentConversationMessages]
    ),
  });

  useEffect(() => {
    if (!isHydrated) return;
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (user?.role === "candidate") {
      router.push("/candidate/messages");
      return;
    }
    fetchConversations();
  }, [isAuthenticated, isHydrated, user, router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentConversationMessages]);

  useEffect(() => {
    if (!candidateIdParam || candidateHandled || isLoading || !conversations)
      return;
    const existing = conversations.find(
      (c) =>
        c.candidate_user_id === candidateIdParam ||
        c.other_user?.id === candidateIdParam
    );
    if (existing) {
      handleSelectConversation(existing as Conversation);
      setCandidateHandled(true);
    } else if (conversations.length >= 0) {
      const placeholder: Conversation = {
        id: "new",
        candidate_user_id: candidateIdParam,
        candidate_user_name: candidateNameParam || "Candidate",
        last_message_at: new Date().toISOString(),
        last_message_preview: "",
        unread_count_hr: 0,
      };
      setSelectedConversation(placeholder);
      setCurrentConversationMessages([]);
      setCandidateHandled(true);
    }
  }, [candidateIdParam, candidateHandled, isLoading, conversations]);

  const fetchConversations = async () => {
    try {
      setIsLoading(true);
      const data = await api.getConversations();
      const hrConversations = (data.conversations || []).map((c) => ({
        ...c,
        candidate_user_id: c.other_user?.id || c.candidate_user_id,
        candidate_user_name: c.other_user?.name || c.candidate_user_name,
        candidate_email: c.other_user?.email || c.candidate_email,
        unread_count_hr: c.unread_count ?? c.unread_count_hr ?? 0,
      }));
      setConversations(hrConversations);
    } catch (err) {
      console.error("Failed to fetch conversations:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async (conversationId: string) => {
    try {
      const data = await api.getConversationMessages(conversationId);
      setCurrentConversationMessages(data.messages || []);
      await api.markMessagesAsRead(conversationId);
      setConversations(
        conversations.map((c) =>
          c.id === conversationId ? { ...c, unread_count_hr: 0 } : c
        )
      );
    } catch (err) {
      console.error("Failed to fetch messages:", err);
    }
  };

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    fetchMessages(conversation.id);
  };

  const handleDeleteConversation = async (conversationId: string) => {
    try {
      await api.deleteConversation(conversationId);
      setConversations(conversations.filter((c) => c.id !== conversationId));
      if (selectedConversation?.id === conversationId) {
        setSelectedConversation(null);
        setCurrentConversationMessages([]);
      }
      setDeleteConfirm(null);
    } catch (err) {
      console.error("Failed to delete conversation:", err);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newMessage.trim() ||
      !selectedConversation ||
      !selectedConversation.candidate_user_id
    )
      return;

    try {
      setIsSending(true);
      const sentText = newMessage.trim();
      const message = await api.sendMessage(
        selectedConversation.candidate_user_id,
        sentText,
        selectedConversation.job_id
      );
      addMessage(message);
      setNewMessage("");

      if (selectedConversation.id === "new") {
        const data = await api.getConversations();
        const hrConversations = (data.conversations || []).map((c) => ({
          ...c,
          candidate_user_id: c.other_user?.id || c.candidate_user_id,
          candidate_user_name: c.other_user?.name || c.candidate_user_name,
          candidate_email: c.other_user?.email || c.candidate_email,
          unread_count_hr: c.unread_count ?? c.unread_count_hr ?? 0,
        }));
        setConversations(hrConversations);
        const newConv = hrConversations.find(
          (c) =>
            c.candidate_user_id === selectedConversation.candidate_user_id
        );
        if (newConv) {
          setSelectedConversation(newConv as Conversation);
        }
      } else {
        setConversations(
          conversations.map((c) =>
            c.id === selectedConversation.id
              ? {
                  ...c,
                  last_message_preview: sentText,
                  last_message_at: new Date().toISOString(),
                }
              : c
          )
        );
      }
    } catch (err: unknown) {
      console.error("Failed to send message:", err);
      const errorMsg = err instanceof Error ? err.message : "Failed to send message";
      if (errorMsg.includes("Receiver not found")) {
        setSendError(
          "This candidate does not have a portal account. Use email to reach them instead."
        );
      } else if (errorMsg.includes("only message candidates")) {
        setSendError(
          "This user is not registered as a candidate on the portal."
        );
      } else {
        setSendError(errorMsg);
      }
      setTimeout(() => setSendError(null), 6000);
    } finally {
      setIsSending(false);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) {
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (days === 1) {
      return "Yesterday";
    } else if (days < 7) {
      return date.toLocaleDateString("en-US", { weekday: "short" });
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
  };

  const filteredConversations = conversations.filter((c) => {
    const matchesSearch =
      c.candidate_user_name
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      c.job_title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.candidate_email?.toLowerCase().includes(searchQuery.toLowerCase());
    if (activeFilter === "unread") {
      return matchesSearch && (c.unread_count_hr || 0) > 0;
    }
    return matchesSearch;
  });

  const totalUnread = conversations.reduce(
    (sum, c) => sum + (c.unread_count_hr || 0),
    0
  );

  if (!isHydrated || isLoading) {
    return <MessagesSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] pt-24 pb-8">
      <div className="fixed inset-0 bg-[#F8F9FD] dark:bg-[#0C0D12] -z-10" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5"
        >
          <h1 className="text-2xl font-semibold tracking-tight text-[#18181B] dark:text-white mb-1">
            Messages
          </h1>
          <p className="text-sm text-[#71717A] dark:text-[#A1A1AA]">
            Candidate communication & interview scheduling channels
          </p>
        </motion.div>

        {/* Chat Container */}
        <div className="h-[calc(100vh-200px)] flex gap-4">
          {/* ============================================================ */}
          {/* CONVERSATIONS SIDEBAR */}
          {/* ============================================================ */}
          <div
            className={`w-full md:w-[320px] lg:w-[340px] flex-shrink-0 flex flex-col rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] shadow-xs overflow-hidden ${
              selectedConversation ? "hidden md:flex" : "flex"
            }`}
          >
            {/* Sidebar Header */}
            <div className="p-4 border-b border-[#E5E7EB] dark:border-[#27272A] flex-shrink-0">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] flex items-center gap-2">
                  Conversations
                  {totalUnread > 0 && (
                    <span className="px-2 py-0.5 bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] text-[10px] font-bold rounded-full min-w-[20px] text-center">
                      {totalUnread}
                    </span>
                  )}
                </h2>
              </div>

              {/* Search */}
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                <input
                  type="text"
                  placeholder="Search candidates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl text-xs border border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                />
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB]/60 dark:border-[#27272A]">
                {conversationFilters.map((filter) => (
                  <button
                    key={filter.value}
                    onClick={() => setActiveFilter(filter.value)}
                    className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                      activeFilter === filter.value
                        ? "bg-white dark:bg-[#27272A] text-[#18181B] dark:text-white shadow-xs"
                        : "text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white"
                    }`}
                  >
                    {filter.label}
                    {filter.value === "unread" && totalUnread > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 bg-[#18181B]/10 dark:bg-white/10 text-[#18181B] dark:text-white text-[10px] font-bold rounded-full">
                        {totalUnread}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto py-1">
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="w-6 h-6 border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white rounded-full animate-spin" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-center px-4">
                  <MessageSquare className="h-6 w-6 text-[#A1A1AA] dark:text-[#71717A] mb-2" />
                  <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                    {activeFilter === "unread"
                      ? "No unread messages"
                      : "No conversations yet"}
                  </p>
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                    {activeFilter === "unread"
                      ? "You're all caught up!"
                      : "Start a conversation from Results"}
                  </p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {filteredConversations.map((conversation) => (
                    <ConversationItem
                      key={conversation.id}
                      conversation={conversation}
                      isSelected={
                        selectedConversation?.id === conversation.id
                      }
                      onClick={() =>
                        handleSelectConversation(conversation)
                      }
                      onDelete={(e) => {
                        e.stopPropagation();
                        setDeleteConfirm(conversation.id);
                      }}
                      formatTime={formatTime}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ============================================================ */}
          {/* CHAT PANEL */}
          {/* ============================================================ */}
          <div
            className={`flex-1 flex flex-col rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] shadow-xs overflow-hidden ${
              selectedConversation ? "flex" : "hidden md:flex"
            }`}
          >
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="flex-shrink-0 px-4 py-3 border-b border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => setSelectedConversation(null)}
                      className="md:hidden p-1.5 rounded-lg hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] text-[#71717A] transition-colors flex-shrink-0"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="w-9 h-9 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-[#18181B] dark:text-white">
                        {(
                          selectedConversation.candidate_user_name ||
                          "U"
                        )
                          .charAt(0)
                          .toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-xs text-[#18181B] dark:text-white truncate">
                        {selectedConversation.candidate_user_name ||
                          "Unknown Candidate"}
                      </h3>
                      {selectedConversation.job_title && (
                        <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate flex items-center gap-1">
                          <Briefcase className="h-2.5 w-2.5 flex-shrink-0" />
                          {selectedConversation.job_title}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Link href="/results">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-2 rounded-xl text-[#71717A] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                        title="View Results"
                      >
                        <FileText className="h-4 w-4" />
                      </motion.button>
                    </Link>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() =>
                        setDeleteConfirm(selectedConversation.id)
                      }
                      className="p-2 rounded-xl text-[#71717A] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                      title="Delete conversation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </motion.button>
                  </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto min-h-0 p-4 space-y-3 bg-[#F8F9FD]/60 dark:bg-[#0C0D12]/40">
                  <AnimatePresence>
                    {currentConversationMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <MessageSquare className="h-8 w-8 text-[#A1A1AA] dark:text-[#71717A] mb-2" />
                        <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                          No messages yet
                        </p>
                        <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                          Send a message to start the dialogue
                        </p>
                      </div>
                    ) : (
                      currentConversationMessages.map((message) => (
                        <MessageBubble
                          key={message.id}
                          message={message}
                          isOwn={message.sender_id === user?.id}
                          formatTime={formatTime}
                        />
                      ))
                    )}
                  </AnimatePresence>
                  <div ref={messagesEndRef} />
                </div>

                {/* Send Error Banner */}
                <AnimatePresence>
                  {sendError && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="mx-3 mb-2 px-4 py-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-xl flex items-start gap-3"
                    >
                      <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-red-700 dark:text-red-300">
                          {sendError}
                        </p>
                        {selectedConversation?.candidate_email && (
                          <a
                            href={`mailto:${selectedConversation.candidate_email}`}
                            className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            Email{" "}
                            {selectedConversation.candidate_user_name ||
                              "candidate"}{" "}
                            instead
                          </a>
                        )}
                      </div>
                      <button
                        onClick={() => setSendError(null)}
                        className="p-1 text-red-400 hover:text-red-600 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Typing Indicator */}
                <AnimatePresence>
                  {showTypingIndicator && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 5 }}
                      className="px-4 py-2"
                    >
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        <span className="flex gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#71717A] dark:bg-[#A1A1AA] animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#71717A] dark:bg-[#A1A1AA] animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#71717A] dark:bg-[#A1A1AA] animate-bounce" style={{ animationDelay: '300ms' }} />
                        </span>
                        <span>{selectedConversation?.candidate_user_name || 'Candidate'} is typing…</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Message Composer */}
                <MessageComposer
                  value={newMessage}
                  onChange={(val) => {
                    setNewMessage(val);
                    // Emit typing indicator with debounce
                    if (selectedConversation && selectedConversation.id !== 'new') {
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
                  onSubmit={(e) => {
                    // Stop typing indicator on send
                    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                    if (isTypingRef.current && selectedConversation && selectedConversation.id !== 'new') {
                      isTypingRef.current = false;
                      api.sendTypingIndicator(selectedConversation.id, false).catch(() => {});
                    }
                    handleSendMessage(e);
                  }}
                  isSending={isSending}
                />
              </>
            ) : (
              <EmptyState />
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#18181B] rounded-2xl shadow-xl p-6 max-w-sm w-full border border-[#E5E7EB] dark:border-[#27272A]"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200/50 dark:border-red-800/30 flex items-center justify-center">
                  <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">
                  Delete Conversation
                </h3>
              </div>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-6 leading-relaxed">
                This will delete the conversation from your inbox. The candidate will still retain their message history.
              </p>
              <div className="flex gap-2.5">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 px-4 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteConversation(deleteConfirm)}
                  className="flex-1 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition-colors"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function HRMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0C0D12] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white rounded-full animate-spin" />
        </div>
      }
    >
      <HRMessagesContent />
    </Suspense>
  );
}
