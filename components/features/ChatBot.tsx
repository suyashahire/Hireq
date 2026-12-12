'use client';

import { useState, useRef, useEffect, KeyboardEvent, type JSX } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, User, Sparkles, Brain,
  ChevronDown, Loader2, AlertCircle, Minimize2, Maximize2,
  ArrowUp, RotateCcw,
} from 'lucide-react';
import { useChat, ChatMessage } from '@/hooks/useChat';
import { useStore } from '@/store/useStore';

// Simple Markdown-ish renderer for chat messages
function renderMarkdown(text: string) {
  const lines = text.split('\n');
  const elements: JSX.Element[] = [];
  let inTable = false;
  let tableRows: string[][] = [];
  let tableHeaders: string[] = [];

  const processInline = (line: string): JSX.Element[] => {
    const parts: JSX.Element[] = [];
    const regex = /(\*\*(.+?)\*\*)|(`(.+?)`)|(\*(.+?)\*)/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(<span key={`t-${lastIndex}`}>{line.slice(lastIndex, match.index)}</span>);
      }
      if (match[1]) {
        parts.push(<strong key={`b-${match.index}`} className="font-semibold">{match[2]}</strong>);
      } else if (match[3]) {
        parts.push(
          <code key={`c-${match.index}`} className="px-1.5 py-0.5 rounded bg-[#E5E7EB]/60 dark:bg-[#27272A] text-xs font-mono text-[#18181B] dark:text-white">
            {match[4]}
          </code>
        );
      } else if (match[5]) {
        parts.push(<em key={`i-${match.index}`} className="italic text-[#71717A] dark:text-[#A1A1AA]">{match[6]}</em>);
      }
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < line.length) {
      parts.push(<span key={`t-${lastIndex}`}>{line.slice(lastIndex)}</span>);
    }
    return parts.length > 0 ? parts : [<span key="full">{line}</span>];
  };

  const flushTable = () => {
    if (tableHeaders.length > 0 || tableRows.length > 0) {
      elements.push(
        <div key={`table-${elements.length}`} className="overflow-x-auto my-2">
          <table className="min-w-full text-xs border-collapse">
            {tableHeaders.length > 0 && (
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#27272A]">
                  {tableHeaders.map((h, i) => (
                    <th key={i} className="px-2.5 py-1.5 text-left font-semibold text-[#18181B] dark:text-white">
                      {h.trim()}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {tableRows.map((row, ri) => (
                <tr key={ri} className="border-b border-[#E5E7EB]/50 dark:border-[#27272A]/50">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-2.5 py-1.5 text-[#71717A] dark:text-[#A1A1AA]">
                      {cell.trim()}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableHeaders = [];
      tableRows = [];
    }
    inTable = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      const cells = line.split('|').filter(c => c.trim() !== '');
      if (cells.every(c => c.trim().match(/^[-:]+$/))) {
        continue;
      }
      if (!inTable) {
        inTable = true;
        tableHeaders = cells;
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (inTable) {
      flushTable();
    }

    if (!line.trim()) {
      elements.push(<div key={`br-${i}`} className="h-1.5" />);
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={`h3-${i}`} className="text-xs font-bold text-[#18181B] dark:text-white mt-2 mb-1">
          {processInline(line.slice(4))}
        </h4>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={`h2-${i}`} className="text-xs font-bold text-[#18181B] dark:text-white mt-2 mb-1">
          {processInline(line.slice(3))}
        </h3>
      );
      continue;
    }

    if (line.match(/^[-•*]\s/)) {
      elements.push(
        <div key={`li-${i}`} className="flex gap-2 ml-1 my-0.5">
          <span className="text-[#18181B] dark:text-white text-xs mt-0.5">•</span>
          <span className="text-xs text-[#18181B] dark:text-white">{processInline(line.replace(/^[-•*]\s/, ''))}</span>
        </div>
      );
      continue;
    }

    const numMatch = line.match(/^(\d+)\.\s/);
    if (numMatch) {
      elements.push(
        <div key={`ol-${i}`} className="flex gap-1.5 ml-1 my-0.5">
          <span className="text-xs font-mono font-semibold min-w-[1.2rem] text-[#18181B] dark:text-white">{numMatch[1]}.</span>
          <span className="text-xs text-[#18181B] dark:text-white">{processInline(line.replace(/^\d+\.\s/, ''))}</span>
        </div>
      );
      continue;
    }

    elements.push(
      <p key={`p-${i}`} className="text-xs text-[#18181B] dark:text-white my-0.5 leading-relaxed">
        {processInline(line)}
      </p>
    );
  }

  if (inTable) flushTable();

  return <>{elements}</>;
}

// Suggested questions
const SUGGESTIONS = [
  { text: "Overview of candidate pool", icon: "👥" },
  { text: "Generate structured interview guide", icon: "🎯" },
  { text: "Breakdown scoring telemetry", icon: "📊" },
  { text: "Compare top screened candidates", icon: "⚡" },
];

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [hasBeenOpened, setHasBeenOpened] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  
  const { messages, isLoading, error, sendMessage, clearChat, title, chatbotStatus } = useChat();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [isOpen]);

  const handleSend = () => {
    if (input.trim() && !isLoading) {
      sendMessage(input);
      setInput('');
      if (inputRef.current) {
        inputRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = (suggestion: string) => {
    sendMessage(suggestion);
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 100) + 'px';
  };

  const modelLabel = chatbotStatus?.model?.includes('gemini') ? 'Gemini AI' : 'HireQ Synthesis';

  return (
    <>
      {/* Floating Chat Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-7 right-7 z-50 flex flex-col items-end gap-2"
          >
            {/* Tooltip before first open */}
            <AnimatePresence>
              {!hasBeenOpened && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.95 }}
                  transition={{ delay: 0.2 }}
                  className="mr-1"
                >
                  <div className="px-3 py-1.5 bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-xl shadow-lg border border-transparent flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3" />
                    <span className="text-[11px] font-semibold">AI Assistant</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Squircle Trigger Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setIsOpen(true);
                setHasBeenOpened(true);
              }}
              className="relative w-12 h-12 rounded-2xl bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] flex items-center justify-center shadow-lg border border-[#E5E7EB] dark:border-[#27272A] transition-all group"
              title="Open AI Recruiter Assistant"
            >
              <Brain className="h-5 w-5" />
              {/* Status indicator */}
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-[#18181B]" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className={`fixed z-50 flex flex-col overflow-hidden bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] shadow-2xl ${
              isExpanded
                ? 'bottom-4 right-4 left-4 top-4 md:left-auto md:top-6 md:w-[600px] md:h-auto rounded-2xl'
                : 'bottom-7 right-7 w-[380px] h-[540px] max-h-[85vh] rounded-2xl'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                  <Brain className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-xs text-[#18181B] dark:text-white leading-tight">
                    Recruiter Copilot
                  </h3>
                  <p className="text-[10px] font-mono text-[#71717A] dark:text-[#A1A1AA]">
                    {messages.length > 0 ? title : modelLabel}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="p-1.5 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] rounded-lg transition-colors text-[#71717A]"
                  title={isExpanded ? 'Minimize' : 'Expand'}
                >
                  {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  onClick={() => clearChat()}
                  className="p-1.5 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] rounded-lg transition-colors text-[#71717A]"
                  title="Reset dialogue"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] rounded-lg transition-colors text-[#71717A]"
                  title="Close"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0 bg-[#F6F5F0] dark:bg-[#1E1E1E]">
              {/* Welcome Screen */}
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center py-6">
                  <div className="w-10 h-10 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white mb-3 shadow-2xs">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  
                  <h3 className="text-xs font-semibold text-[#18181B] dark:text-white mb-1">
                    AI Talent Intelligence
                  </h3>
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] max-w-[240px] mb-5 leading-relaxed">
                    Query candidate rankings, generate interview questions, or analyze skill matching.
                  </p>

                  {/* Suggestion Cards */}
                  <div className="grid grid-cols-2 gap-2 w-full max-w-[320px]">
                    {SUGGESTIONS.map((suggestion, i) => (
                      <button
                        key={i}
                        onClick={() => handleSuggestion(suggestion.text)}
                        className="text-left text-[11px] p-2.5 rounded-xl bg-white dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] text-[#18181B] dark:text-white hover:border-[#18181B] dark:hover:border-white transition-all shadow-2xs"
                      >
                        <span className="text-xs mb-1 block">{suggestion.icon}</span>
                        <span className="leading-snug block font-medium">{suggestion.text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Messages */}
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}

              {/* Error Banner */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 px-3 py-2 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 rounded-xl text-xs border border-rose-200 dark:border-rose-900/40"
                >
                  <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Scroll Indicator */}
            {messages.length > 4 && (
              <button
                onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="absolute bottom-[72px] left-1/2 -translate-x-1/2 p-1 bg-white dark:bg-[#18181B] rounded-full shadow-md border border-[#E5E7EB] dark:border-[#27272A] text-[#71717A] transition-colors z-10"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Input Composer */}
            <div className="p-3 border-t border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#12131A] flex-shrink-0">
              <div className="relative flex items-center">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={handleTextareaInput}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a question..."
                  rows={1}
                  className="w-full resize-none bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl pl-3 pr-10 py-2 text-xs text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white max-h-[100px] transition-all"
                  disabled={isLoading}
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="absolute right-1.5 w-7 h-7 rounded-lg bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] flex items-center justify-center disabled:opacity-30 transition-opacity shadow-xs"
                >
                  {isLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <ArrowUp className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ==================== Message Bubble Component ====================

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Mini Avatar */}
      <div className={`flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold ${
        isUser
          ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B]'
          : 'bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] text-[#18181B] dark:text-white'
      }`}>
        {isUser ? (
          <User className="h-3 w-3" />
        ) : (
          <Brain className="h-3 w-3" />
        )}
      </div>

      {/* Bubble Content */}
      <div className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
          isUser
            ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-tr-xs shadow-2xs'
            : 'bg-white dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-tl-xs shadow-2xs text-[#18181B] dark:text-white'
        }`}>
          {message.isLoading ? (
            <div className="flex items-center gap-2 py-0.5">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#71717A] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[#71717A] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[#71717A] animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">Synthesizing...</span>
            </div>
          ) : isUser ? (
            <p>{message.content}</p>
          ) : (
            renderMarkdown(message.content)
          )}
        </div>

        {/* Sources */}
        {message.sources && message.sources.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {message.sources.map((source, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-md bg-white dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA]"
              >
                {source.type === 'resume' ? '📄' : '💼'} {source.name}
                <span className="opacity-60">{Math.round(source.relevance * 100)}%</span>
              </span>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <p className={`text-[10px] font-mono text-[#A1A1AA] mt-1 ${isUser ? 'text-right' : 'text-left'}`}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </motion.div>
  );
}
