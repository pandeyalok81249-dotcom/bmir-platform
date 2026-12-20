'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

interface ExpandableSectionProps {
  id: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  accentClass?: string;
  isOpen: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
  badge?: React.ReactNode;
}

export default function ExpandableSection({
  id,
  title,
  subtitle,
  icon,
  accentClass = 'text-[#19C7D9]',
  isOpen,
  onToggle,
  children,
  badge,
}: ExpandableSectionProps) {
  return (
    <div className="rounded-2xl bg-[#071426] border border-[#1E3352] overflow-hidden transition-colors hover:border-[#2878FF]/40">
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={isOpen}
        aria-controls={`section-panel-${id}`}
        className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-[#0B1B33] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19C7D9]"
      >
        <div className="flex items-center space-x-3 min-w-0">
          {icon && (
            <div className={`w-8 h-8 rounded-xl bg-[#0D1F38] border border-[#1E3352] flex items-center justify-center shrink-0 ${accentClass}`}>
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`text-xs sm:text-sm font-bold uppercase tracking-wider font-heading ${accentClass}`}>
                {title}
              </h3>
              {badge}
            </div>
            {subtitle && (
              <p className="text-[11px] text-gray-400 truncate mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
          className="p-1.5 rounded-lg bg-[#0D1829] text-gray-400 shrink-0"
        >
          <ChevronDown className="w-4 h-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={`section-panel-${id}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 border-t border-[#1E3352]/70 text-xs sm:text-[13px] text-gray-200 leading-relaxed space-y-3">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
