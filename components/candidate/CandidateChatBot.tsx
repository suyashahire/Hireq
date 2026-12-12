'use client';

import { useState, useRef, useEffect, KeyboardEvent, type JSX } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, Sparkles, Brain,
  ChevronDown, Loader2, AlertCircle, Minimize2, Maximize2,
  ArrowUp, RotateCcw,
  FileText, Target, Briefcase, Copy, Check,
} from 'lucide-react';
import { useCandidateChat, ChatMessage } from '@/hooks/useCandidateChat';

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
        parts.push(<strong key={`b-${match.index}`} className="font-semibold text-[#18181B] dark:text-[#EDEDED]">{processInline(match[2])}</strong>);
      } else if (match[3]) {
        parts.push(
          <code key={`c-${match.index}`} className="px-1.5 py-0.5 rounded bg-[#F4F4F5] dark:bg-[#27272A] text-xs font-mono text-[#18181B] dark:text-[#EDEDED]">
            {match[4]}
          </code>
        );
      } else if (match[5]) {
        parts.push(<em key={`i-${match.index}`} className="italic text-[#71717A] dark:text-[#9F9F9F]">{match[6]}</em>);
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
                <tr className="border-b border-[#E5E7EB] dark:border-[#363636]">
                  {tableHeaders.map((h, i) => (
                    <th key={i} className="px-3 py-1.5 text-left font-mono font-medium text-[#18181B] dark:text-[#EDEDED]">
                      {processInline(h.trim())}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {tableRows.map((row, ri) => (
                <tr key={ri} className="border-b border-[#E5E7EB] dark:border-[#363636]">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-1.5 text-[#71717A] dark:text-[#9F9F9F]">
                      {processInline(cell.trim())}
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

    if (/^[-*_]{3,}$/.test(line.trim())) {
      elements.push(<hr key={`hr-${i}`} className="my-2 border-[#EBE8E1] dark:border-[#363636]" />);
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={`h3-${i}`} className="text-xs font-semibold text-[#18181B] dark:text-[#EDEDED] mt-2 mb-1">
          {processInline(line.slice(4))}
        </h4>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={`h2-${i}`} className="text-sm font-semibold text-[#18181B] dark:text-[#EDEDED] mt-2 mb-1">
          {processInline(line.slice(3))}
        </h3>
      );
      continue;
    }

    if (line.trim().match(/^[-•*]\s+/)) {
      const isNested = line.length - line.trimStart().length >= 2;
      elements.push(
        <div key={`li-${i}`} className={`flex gap-2 my-0.5 ${isNested ? 'ml-5' : 'ml-2'}`}>
          <span className="text-[#18181B] dark:text-[#EDEDED] mt-0.5 font-mono">•</span>
          <span className="text-[#71717A] dark:text-[#9F9F9F]">{processInline(line.trim().replace(/^[-•*]\s+/, ''))}</span>
        </div>
      );
      continue;
    }

    const numMatch = line.match(/^(\d+)\.\s/);
    if (numMatch) {
      elements.push(
        <div key={`ol-${i}`} className="flex gap-2 ml-2 my-0.5">
          <span className="text-[#18181B] dark:text-[#EDEDED] font-mono text-xs">{numMatch[1]}.</span>
          <span className="text-[#71717A] dark:text-[#9F9F9F]">{processInline(line.replace(/^\d+\.\s/, ''))}</span>
        </div>
      );
      continue;
    }

    elements.push(
      <p key={`p-${i}`} className="text-[#71717A] dark:text-[#9F9F9F] my-0.5">
        {processInline(line)}
      </p>
    );
  }

  if (inTable) flushTable();

  return <>{elements}</>;
}

const SUGGESTIONS = [
  { text: "Improve my resume bullet points", category: "Resume", icon: FileText },
  { text: "Common behavioral interview questions", category: "Interview", icon: Target },
  { text: "Roles matching my technical skill stack", category: "Matching", icon: Briefcase },
  { text: "ATS layout and readability checklist", category: "ATS", icon: Sparkles },
];

export default function CandidateChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [hasBeenOpened, setHasBeenOpened] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  
  const { messages, isLoading, error, sendMessage, clearChat, title, chatbotStatus } = useCandidateChat();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [isOpen]);

  // Listen for open-candidate-chat event (e.g. from DailyQuestionCard)
  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      const custom = e as CustomEvent<{ prompt?: string }>;
      setIsOpen(true);
      setHasBeenOpened(true);
      const promptText = custom.detail?.prompt;
      if (promptText) {
        setTimeout(() => {
          sendMessage(promptText);
        }, 300);
      }
    };
    window.addEventListener('open-candidate-chat', handleOpenEvent);
    return () => window.removeEventListener('open-candidate-chat', handleOpenEvent);
  }, [sendMessage]);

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
    textarea.style.height = Math.min(textarea.scrollHeight, 110) + 'px';
  };

  const modelLabel = chatbotStatus?.model?.includes('gemini') ? 'Gemini Engine' : 'HireQ Engine';

  return (
    <>
      {/* Floating Chat Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-5 right-5 sm:bottom-8 sm:right-8 z-40 flex flex-col items-end gap-2"
          >
            {/* Tooltip */}
            <AnimatePresence>
              {!hasBeenOpened && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.95 }}
                  transition={{ delay: 0.2, duration: 0.2 }}
                  className="relative mr-1"
                >
                  <div className="px-3 py-1.5 bg-[#18181B] text-white dark:bg-white dark:text-[#18181B] rounded-xl shadow-xl border border-[#27272A] dark:border-[#E5E7EB]">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-3 w-3" />
                      <span className="font-mono text-[11px] font-medium tracking-tight">HireQ AI</span>
                    </div>
                    <p className="text-[10px] text-[#A1A1AA] dark:text-[#71717A]">Career Assistant</p>
                  </div>
                  <div className="absolute -bottom-1 right-4 w-2 h-2 bg-[#18181B] dark:bg-white rotate-45" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Assistant Floating Action Trigger */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setIsOpen(true);
                setHasBeenOpened(true);
              }}
              className="relative w-14 h-14 p-3.5 rounded-2xl bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] shadow-xl border border-[#27272A] dark:border-[#E5E7EB] flex items-center justify-center transition-all group"
              aria-label="Open AI Career Assistant"
            >
              <Brain className="h-6 w-6" />
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-[#18181B] dark:border-[#FAFAFA]" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 350 }}
            className={`fixed z-50 flex flex-col overflow-hidden bg-[#FCFBF9] dark:bg-[#262626] border border-[#EBE8E1] dark:border-[#363636] shadow-2xl ${
              isExpanded
                ? 'bottom-4 right-4 left-4 top-4 md:left-auto md:top-6 md:w-[620px] md:h-auto rounded-2xl'
                : 'bottom-4 right-4 left-4 sm:left-auto sm:bottom-8 sm:right-8 sm:w-[410px] h-[580px] max-h-[85vh] rounded-2xl'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#EBE8E1] dark:border-[#363636] bg-[#FCFBF9] dark:bg-[#262626] flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#EDEAE5] dark:bg-[#18181B] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center text-[#1A1915] dark:text-[#EDEDED]">
                  <Brain className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-serif text-sm font-normal text-[#1A1915] dark:text-[#EDEDED] leading-tight">Career Assistant</h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <p className="font-mono text-[10px] text-[#787570] dark:text-[#9F9F9F]">
                      {messages.length > 0 ? title : 'Candidate Session'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="p-1.5 hover:bg-[#EDEAE5] dark:hover:bg-[#18181B] rounded-lg transition-colors text-[#787570] hover:text-[#1A1915] dark:hover:text-[#FAFAFA]"
                  title={isExpanded ? 'Minimize' : 'Expand'}
                >
                  {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  onClick={() => { clearChat(); }}
                  className="p-1.5 hover:bg-[#EDEAE5] dark:hover:bg-[#18181B] rounded-lg transition-colors text-[#787570] hover:text-[#1A1915] dark:hover:text-[#FAFAFA]"
                  title="Reset conversation"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 hover:bg-[#EDEAE5] dark:hover:bg-[#18181B] rounded-lg transition-colors text-[#787570] hover:text-[#1A1915] dark:hover:text-[#FAFAFA]"
                  title="Close"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0 bg-[#F6F5F0]/60 dark:bg-[#1E1E1E]/30">
              {/* Welcome Screen */}
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center py-6">
                  <div className="w-12 h-12 rounded-2xl bg-[#EDEAE5] dark:bg-[#18181B] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center text-[#1A1915] dark:text-[#EDEDED] mb-3">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  
                  <h3 className="font-serif text-lg font-normal text-[#1A1915] dark:text-[#EDEDED] mb-1">
                    How can I help you?
                  </h3>
                  <p className="text-xs text-[#787570] dark:text-[#9F9F9F] max-w-[260px] mb-5 leading-relaxed">
                    Ask questions about your resume, interview preparation, or matching jobs.
                  </p>

                  {/* Suggestion Cards */}
                  <div className="grid grid-cols-2 gap-2 w-full max-w-[350px]">
                    {SUGGESTIONS.map((suggestion, i) => {
                      const Icon = suggestion.icon;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleSuggestion(suggestion.text)}
                          className="text-left p-3 rounded-xl bg-[#FCFBF9] dark:bg-[#262626] border border-[#EBE8E1] dark:border-[#363636] hover:border-zinc-400 dark:hover:border-zinc-600 transition-all duration-150 shadow-xs group flex flex-col justify-between"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="w-6 h-6 rounded-lg bg-[#EDEAE5] dark:bg-[#18181B] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center text-[#787570] dark:text-[#9F9F9F] group-hover:text-[#1A1915] dark:group-hover:text-[#FAFAFA] transition-colors">
                              <Icon className="h-3 w-3" />
                            </div>
                            <span className="font-mono text-[9px] uppercase tracking-wider text-[#787570] dark:text-[#9F9F9F]">
                              {suggestion.category}
                            </span>
                          </div>
                          <span className="leading-snug text-xs font-medium text-[#1A1915] dark:text-[#EDEDED]">
                            {suggestion.text}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Chat Messages */}
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}

              {/* Error */}
              {error && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 rounded-xl text-xs border border-rose-200/60 dark:border-rose-800/40">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Scroll to bottom */}
            {messages.length > 4 && (
              <button
                onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="absolute bottom-[72px] left-1/2 -translate-x-1/2 p-1 bg-white dark:bg-[#262626] rounded-full shadow-md border border-[#E5E7EB] dark:border-[#363636] text-[#71717A] z-10"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Input Area */}
            <div className="px-3.5 py-2.5 flex-shrink-0 border-t border-[#EBE8E1] dark:border-[#363636] bg-[#FCFBF9] dark:bg-[#262626]">
              <div className="flex items-end gap-2">
                <div className="flex-1 relative">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={handleTextareaInput}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask regarding your resume, skills, or interviews..."
                    rows={1}
                    className="w-full resize-none bg-[#EDEAE5] dark:bg-[#18181B] border border-[#EBE8E1] dark:border-[#363636] rounded-xl px-3.5 py-2 pr-10 text-xs text-[#1A1915] dark:text-[#EDEDED] placeholder-[#787570] focus:outline-none focus:border-[#1A1915] dark:focus:border-[#FAFAFA] max-h-[110px] transition-all"
                    disabled={isLoading}
                  />
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || isLoading}
                    className="absolute right-1.5 bottom-1.5 w-7 h-7 rounded-lg bg-[#1A1915] text-white hover:bg-black dark:bg-[#FAFAFA] dark:text-[#18181B] dark:hover:bg-white flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                  >
                    {isLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <ArrowUp className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-center gap-1.5 mt-1.5">
                <p className="text-[10px] text-[#787570] dark:text-[#71717A]">
                  Shift+Enter for new line
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      <div className={`flex flex-col max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
          isUser
            ? 'bg-[#1A1915] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] rounded-tr-sm shadow-sm'
            : 'bg-[#FCFBF9] dark:bg-[#262626] text-[#1A1915] dark:text-[#EDEDED] border border-[#EBE8E1] dark:border-[#363636] rounded-tl-sm'
        }`}>
          {message.isLoading ? (
            <div className="flex items-center gap-2 py-0.5">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#787570] animate-pulse" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#787570] animate-pulse delay-150" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#787570] animate-pulse delay-300" />
              </div>
              <span className="font-mono text-[10px] text-[#787570]">Thinking…</span>
            </div>
          ) : isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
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
                className="inline-flex items-center gap-1 font-mono text-[9px] px-2 py-0.5 rounded-md bg-[#EDEAE5] dark:bg-[#18181B] text-[#787570] dark:text-[#9F9F9F] border border-[#EBE8E1] dark:border-[#363636]"
              >
                {source.type === 'resume' ? 'Resume' : 'Job'} {source.name}
                <span className="opacity-70 font-semibold">{Math.round(source.relevance * 100)}%</span>
              </span>
            ))}
          </div>
        )}

        <div className={`flex items-center gap-2 mt-1 font-mono text-[9px] ${
          isUser ? 'justify-end text-[#A1A1AA] dark:text-[#71717A]' : 'justify-between text-[#71717A] dark:text-[#9F9F9F]'
        }`}>
          {!isUser && !message.isLoading && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
              title="Copy response"
            >
              {copied ? (
                <>
                  <Check className="h-2.5 w-2.5 text-emerald-500" />
                  <span className="text-emerald-500">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-2.5 w-2.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}

          <p>
            {(() => {
              const d = message.timestamp instanceof Date ? message.timestamp : new Date(message.timestamp);
              return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            })()}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
