'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Innovation } from '@/types/bmir';
import InnovationDossierContent from './InnovationDossierContent';

interface InnovationInspectorModalProps {
  innovation: Innovation | null;
  onClose: () => void;
  onUpdated?: (updated: Innovation) => void;
  onCollaborateClick?: () => void;
}

export default function InnovationInspectorModal({
  innovation,
  onClose,
  onUpdated,
  onCollaborateClick,
}: InnovationInspectorModalProps) {
  useEffect(() => {
    if (!innovation) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [innovation, onClose]);

  return (
    <AnimatePresence>
      {innovation && (
        <motion.div
          key="innovation-inspector-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Innovation Inspector: ${innovation.title}`}
        >
          <motion.div
            key={innovation.id}
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0D1829] border border-[#1E3352] rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl shadow-blue-950/60"
          >
            <InnovationDossierContent
              innovation={innovation}
              onClose={onClose}
              onUpdated={onUpdated}
              onCollaborateClick={onCollaborateClick}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
