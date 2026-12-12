import { ReactNode } from 'react';
import { motion } from 'motion/react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  animate?: boolean;
}

export default function Card({ children, className = '', hover = false, animate = true }: CardProps) {
  const baseClasses = 'bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs p-6 transition-all';
  const hoverClasses = hover ? 'hover:shadow-md hover:border-[#18181B]/20 dark:hover:border-white/20 transition-all duration-200' : '';
  
  const content = (
    <div className={`${baseClasses} ${hoverClasses} ${className}`}>
      {children}
    </div>
  );

  if (animate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {content}
      </motion.div>
    );
  }

  return content;
}

