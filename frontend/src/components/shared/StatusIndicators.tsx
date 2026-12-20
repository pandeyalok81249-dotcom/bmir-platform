'use client';

import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileEdit,
  EyeOff,
  ShieldCheck,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { DevelopmentStage, VerificationStatus } from '@/types/bmir';

export const DEVELOPMENT_STAGES: DevelopmentStage[] = [
  'Concept',
  'Research',
  'Feasibility',
  'Design',
  'Prototype',
  'Testing',
  'Validation',
  'Commercialization',
];

export const JOURNAL_PUBLISHED_APP_NUMBERS = new Set([
  '202631048563',
  '202631058488',
  '202631065492',
]);

export function VerificationBadge({ status }: { status?: VerificationStatus | string }) {
  switch (status) {
    case 'Verified':
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>Verified Record</span>
        </span>
      );
    case 'Pending verification':
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
          <Clock className="w-3 h-3 shrink-0" />
          <span>Pending Verification</span>
        </span>
      );
    case 'Draft':
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30">
          <FileEdit className="w-3 h-3 shrink-0" />
          <span>Draft Concept</span>
        </span>
      );
    case 'Unpublished':
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30">
          <EyeOff className="w-3 h-3 shrink-0" />
          <span>Confidential / Restricted</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/15 text-slate-300 border border-slate-500/30">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{status || 'Under Review'}</span>
        </span>
      );
  }
}

export function PatentStatusPill({
  appNo,
  patentStatus,
}: {
  appNo?: string | null;
  patentStatus?: string | null;
}) {
  if (!appNo) {
    return (
      <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-500/15 text-slate-300 border border-slate-600/40">
        <FileText className="w-3 h-3 shrink-0 text-slate-400" />
        <span>{patentStatus || 'Not yet verified / No patent filing'}</span>
      </span>
    );
  }

  const isPublished = JOURNAL_PUBLISHED_APP_NUMBERS.has(appNo);
  if (isPublished) {
    return (
      <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-[#19C7D9] border border-cyan-500/35">
        <ShieldCheck className="w-3 h-3 shrink-0" />
        <span>IPO App #{appNo} · Gazette Published</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
      <ShieldCheck className="w-3 h-3 shrink-0" />
      <span>IPO App #{appNo} · {patentStatus || 'Provisional Filed'}</span>
    </span>
  );
}

export function DevelopmentStageTracker({ currentStage }: { currentStage: string }) {
  const activeIndex = Math.max(
    0,
    DEVELOPMENT_STAGES.findIndex((s) => s.toLowerCase() === (currentStage || '').toLowerCase())
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-gray-400 font-semibold uppercase tracking-wider">
          Development Stage Progression
        </span>
        <span className="px-2 py-0.5 rounded bg-blue-500/15 text-[#19C7D9] font-bold border border-blue-500/30">
          Current Stage: {currentStage}
        </span>
      </div>
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
        {DEVELOPMENT_STAGES.map((stage, idx) => {
          const isCompleted = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={stage}
              className={`px-1.5 py-1.5 rounded-lg text-center border text-[10px] font-medium transition-colors ${
                isCurrent
                  ? 'bg-gradient-to-r from-[#2878FF]/30 to-[#19C7D9]/25 border-[#19C7D9] text-white font-bold shadow-sm'
                  : isCompleted
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-[#081222] border-[#1E3352] text-gray-500'
              }`}
            >
              {stage}
            </div>
          );
        })}
      </div>
    </div>
  );
}
