'use client';

import { useRef, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  resultCount?: number;
  totalCount?: number;
}

export default function SearchBar({
  value,
  onChange,
  placeholder = 'Search jobs, skills, or keywords…',
  className = '',
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  /* ⌘K / Ctrl+K shortcut to focus */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative ${className}`}
    >
      <div className="relative flex items-center">
        {/* Icon */}
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] text-[#18181B] dark:text-white">
            <Search className="h-3.5 w-3.5" />
          </span>
        </span>

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          className="w-full pl-14 pr-24 py-3 rounded-xl text-xs sm:text-sm
            border border-[#E5E7EB] dark:border-[#363636]
            bg-white dark:bg-[#262626]
            text-[#18181B] dark:text-white
            placeholder-[#A1A1AA]
            focus:outline-none focus:ring-1 focus:ring-zinc-400 focus:border-zinc-400
            transition-all duration-150 shadow-xs"
        />

        {/* Right side: clear button OR keyboard hint */}
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {value ? (
            <button
              type="button"
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
              className="flex items-center justify-center w-6 h-6 rounded-md
                bg-[#F4F4F5] dark:bg-[#18181B]
                hover:bg-neutral-200 dark:hover:bg-neutral-800
                text-[#71717A] dark:text-[#9F9F9F]
                transition-colors"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded
              bg-[#F4F4F5] dark:bg-[#18181B]
              border border-[#E5E7EB] dark:border-[#363636]
              text-[10px] font-mono text-[#71717A] dark:text-[#9F9F9F]"
            >
              ⌘K
            </kbd>
          )}
        </div>
      </div>
    </motion.div>
  );
}
