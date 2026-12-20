'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { bmirApi } from '@/lib/api';
import { DevelopmentStage, Innovation, VerificationStatus } from '@/types/bmir';
import ExpandableSection from './ExpandableSection';
import {
  DEVELOPMENT_STAGES,
  DevelopmentStageTracker,
  PatentStatusPill,
  VerificationBadge,
} from './StatusIndicators';
import {
  AlertCircle,
  Atom,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Edit3,
  ExternalLink,
  Factory,
  FlaskConical,
  Globe2,
  Handshake,
  Layers,
  Lightbulb,
  Lock,
  LogOut,
  Rocket,
  Save,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  X,
} from 'lucide-react';

interface InnovationDossierContentProps {
  innovation: Innovation;
  onUpdated?: (updated: Innovation) => void;
  onClose?: () => void;
  onCollaborateClick?: () => void;
  isStandalonePage?: boolean;
}

const VERIFICATION_OPTIONS: VerificationStatus[] = [
  'Draft',
  'Pending verification',
  'Verified',
  'Unpublished',
  'Archived',
];

const DEFAULT_OPEN_SECTIONS: Record<string, boolean> = {
  overview: true,
  problem_solution: true,
  features: true,
  significance_applications: false,
  impact: false,
  stage_validation: true,
  patent: true,
  future_collaboration: false,
};

interface EditableFormState {
  title: string;
  domain: string;
  development_stage: DevelopmentStage;
  verification_status: VerificationStatus;
  prototype_status: string;
  summary: string;
  problem_statement: string;
  proposed_solution: string;
  key_features_text: string;
  scientific_significance: string;
  industrial_applications: string;
  social_economic_impact: string;
  validation_required: string;
  patent_application_no: string;
  patent_status: string;
  co_inventors: string;
  patent_dossier_summary: string;
  future_development: string;
  collaboration_sought: string;
}

function toEditableState(inv: Innovation): EditableFormState {
  const meta = inv.metadata_json || {};
  const features = inv.key_features || meta.key_features || [];
  return {
    title: inv.title || '',
    domain: inv.domain || '',
    development_stage: (inv.development_stage || 'Concept') as DevelopmentStage,
    verification_status: (inv.verification_status || 'Draft') as VerificationStatus,
    prototype_status: inv.prototype_status || 'Research concept formulation; prototype not independently verified.',
    summary: inv.summary || '',
    problem_statement: inv.problem_statement || '',
    proposed_solution: inv.proposed_solution || '',
    key_features_text: Array.isArray(features) ? features.join('\n') : '',
    scientific_significance: inv.scientific_significance || meta.scientific_significance || '',
    industrial_applications: inv.industrial_applications || meta.industrial_applications || '',
    social_economic_impact: inv.social_economic_impact || meta.social_economic_impact || '',
    validation_required: inv.validation_required || '',
    patent_application_no: inv.patent_application_no || '',
    patent_status: inv.patent_status || 'Not filed / unverified',
    co_inventors: inv.co_inventors || '',
    patent_dossier_summary: inv.patent_dossier_summary || meta.patent_dossier_summary || '',
    future_development: inv.future_development || meta.future_development || '',
    collaboration_sought: inv.collaboration_sought || '',
  };
}

export default function InnovationDossierContent({
  innovation,
  onUpdated,
  onClose,
  onCollaborateClick,
  isStandalonePage = false,
}: InnovationDossierContentProps) {
  const { lang, isAdminAuthenticated, user, setIsAuthModalOpen, signOutAdmin } = useApp();
  const [detail, setDetail] = useState<any>(innovation);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(DEFAULT_OPEN_SECTIONS);
  const [isEditing, setIsEditing] = useState(false);
  const [formState, setFormState] = useState<EditableFormState>(() => toEditableState(innovation));
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    setDetail(innovation);
    setFormState(toEditableState(innovation));
    setIsEditing(false);
    setSaveMessage(null);

    let active = true;
    setLoadingDetail(true);
    bmirApi
      .getInnovationDetail(innovation.id || innovation.project_code)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        setFormState(toEditableState(res));
      })
      .catch(() => {
        // Keep passed innovation data if offline fallback
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [innovation.id, innovation.project_code]);

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllSections = (expanded: boolean) => {
    const next: Record<string, boolean> = {};
    Object.keys(DEFAULT_OPEN_SECTIONS).forEach((k) => {
      next[k] = expanded;
    });
    setOpenSections(next);
  };

  const meta = detail.metadata_json || {};
  const keyFeatures: string[] = detail.key_features || meta.key_features || [];
  const scientificSignificance =
    detail.scientific_significance || meta.scientific_significance || 'Not yet verified';
  const industrialApplications =
    detail.industrial_applications || meta.industrial_applications || 'Information pending';
  const socialEconomicImpact =
    detail.social_economic_impact || meta.social_economic_impact || 'Information pending';
  const patentDossierSummary =
    detail.patent_dossier_summary ||
    meta.patent_dossier_summary ||
    (detail.patent_application_no
      ? `Application No. ${detail.patent_application_no} (${detail.patent_status}).`
      : 'Not yet verified / No patent application filed on record.');
  const futureDevelopment =
    detail.future_development || meta.future_development || 'Information pending';
  const linkedPatents: any[] = detail.patent_records || [];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminAuthenticated || saving) return;

    setSaving(true);
    setSaveMessage(null);
    try {
      const cleanedFeatures = formState.key_features_text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const payload: Partial<Innovation> = {
        title: formState.title.trim(),
        domain: formState.domain.trim(),
        development_stage: formState.development_stage,
        verification_status: formState.verification_status,
        prototype_status: formState.prototype_status.trim(),
        summary: formState.summary.trim(),
        problem_statement: formState.problem_statement.trim(),
        proposed_solution: formState.proposed_solution.trim(),
        key_features: cleanedFeatures,
        scientific_significance: formState.scientific_significance.trim(),
        industrial_applications: formState.industrial_applications.trim(),
        social_economic_impact: formState.social_economic_impact.trim(),
        validation_required: formState.validation_required.trim(),
        patent_application_no: formState.patent_application_no.trim() || undefined,
        patent_status: formState.patent_status.trim(),
        co_inventors: formState.co_inventors.trim() || undefined,
        patent_dossier_summary: formState.patent_dossier_summary.trim(),
        future_development: formState.future_development.trim(),
        collaboration_sought: formState.collaboration_sought.trim(),
      };

      const res = await bmirApi.updateInnovation(detail.id, payload);
      const updated = res.innovation || { ...detail, ...payload };
      setDetail(updated);
      setFormState(toEditableState(updated));
      setIsEditing(false);
      setSaveMessage({
        text: 'Changes saved permanently to database. Verified updates persist across page refreshes.',
        isError: false,
      });
      if (onUpdated) {
        onUpdated(updated);
      }
    } catch (err: any) {
      setSaveMessage({
        text: err.message || 'Could not save updates. Ensure you are signed in with administrator privileges.',
        isError: true,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top Header */}
      <div className="px-5 sm:px-8 pt-5 sm:pt-6 pb-4 border-b border-[#1E3352] bg-[#0B172A] shrink-0">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            {/* Classification Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-[#102A43] text-[#19C7D9] border border-[#1E3352]">
                {detail.project_code}
              </span>
              <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/30">
                {detail.domain}
              </span>
              <VerificationBadge status={detail.verification_status} />
              <PatentStatusPill
                appNo={detail.patent_application_no}
                patentStatus={detail.patent_status}
              />
            </div>

            {/* Title */}
            <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-white font-heading leading-snug tracking-tight">
              {detail.title}
            </h2>

            {lang === 'hi' && detail.title_hi && detail.title_hi !== detail.title && (
              <div className="text-xs text-[#19C7D9] font-medium">{detail.title_hi}</div>
            )}

            {/* Attribution & Audit Meta */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-400">
              <span>
                Principal Investigator: <strong className="text-gray-200">Binod Pandey</strong>
              </span>
              <span>·</span>
              <span>Bharat Multisector Innovation & Research</span>
              {detail.last_edited_at && (
                <>
                  <span>·</span>
                  <span className="text-emerald-400/90">
                    Updated {new Date(detail.last_edited_at).toLocaleDateString()} by {detail.last_edited_by || 'Admin'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center space-x-2 shrink-0">
            {!isStandalonePage && (
              <Link
                href={`/innovations/${encodeURIComponent(detail.project_code)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#102A43] hover:bg-[#1E3352] text-[11px] font-semibold text-[#19C7D9] border border-[#1E3352] transition-colors"
                title="Open independent research dossier page"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Full Page</span>
              </Link>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Innovation Inspector"
                className="p-2 rounded-xl text-gray-400 hover:text-white bg-[#102A43] hover:bg-[#1E3352] border border-[#1E3352] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Toolbar */}
        <div className="mt-4 pt-3 border-t border-[#1E3352]/80 flex flex-wrap items-center justify-between gap-3">
          {!isEditing ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAllSections(true)}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-[#071426] hover:bg-[#102A43] text-[11px] font-medium text-gray-300 border border-[#1E3352] transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5 text-[#19C7D9]" />
                <span>Expand All Sections</span>
              </button>
              <button
                type="button"
                onClick={() => setAllSections(false)}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-[#071426] hover:bg-[#102A43] text-[11px] font-medium text-gray-300 border border-[#1E3352] transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
                <span>Collapse All</span>
              </button>
              {loadingDetail && (
                <span className="text-[11px] text-[#19C7D9] animate-pulse ml-1">
                  Syncing full record...
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-xs text-amber-300 font-semibold">
              <Edit3 className="w-4 h-4" />
              <span>Admin Research Dossier Editor Active</span>
            </div>
          )}

          {/* Admin Editing Controls */}
          <div className="flex items-center space-x-2">
            {isAdminAuthenticated ? (
              <>
                {!isEditing ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFormState(toEditableState(detail));
                      setIsEditing(true);
                      setSaveMessage(null);
                    }}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#2878FF] to-[#19C7D9] hover:opacity-95 text-white text-xs font-bold shadow transition-all"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Research Content</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setSaveMessage(null);
                    }}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#102A43] hover:bg-[#1E3352] text-gray-200 text-xs font-semibold border border-[#1E3352]"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel Editing</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={signOutAdmin}
                  title={`Signed in as ${user?.email || 'Admin'}. Sign out of editor session.`}
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-[#071426] hover:bg-[#102A43] text-gray-400 hover:text-white text-[11px] border border-[#1E3352] transition-colors"
                >
                  <LogOut className="w-3 h-3" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#071426] hover:bg-[#102A43] text-gray-300 hover:text-[#19C7D9] text-[11px] font-semibold border border-[#1E3352] transition-colors"
              >
                <Lock className="w-3 h-3 text-[#19C7D9]" />
                <span>Admin Sign In to Edit</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {saveMessage && (
        <div
          className={`mx-5 sm:mx-8 mt-4 p-3 rounded-xl border text-xs flex items-center space-x-2 ${
            saveMessage.isError
              ? 'bg-red-500/10 border-red-500/30 text-red-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          }`}
        >
          {saveMessage.isError ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{saveMessage.text}</span>
        </div>
      )}

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-5 sm:py-6 space-y-4">
        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
              <div className="sm:col-span-2">
                <label className="block text-gray-300 font-semibold mb-1">Innovation Name / Title</label>
                <input
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white focus:outline-none focus:border-[#2878FF]"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-1">Research Domain</label>
                <input
                  type="text"
                  required
                  value={formState.domain}
                  onChange={(e) => setFormState((s) => ({ ...s, domain: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white focus:outline-none focus:border-[#2878FF]"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-1">Development Stage</label>
                <select
                  value={formState.development_stage}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      development_stage: e.target.value as DevelopmentStage,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white focus:outline-none focus:border-[#2878FF]"
                >
                  {DEVELOPMENT_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-1">Verification Status</label>
                <select
                  value={formState.verification_status}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      verification_status: e.target.value as VerificationStatus,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white focus:outline-none focus:border-[#2878FF]"
                >
                  {VERIFICATION_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-gray-300 font-semibold mb-1">Prototype Status</label>
                <input
                  type="text"
                  required
                  value={formState.prototype_status}
                  onChange={(e) => setFormState((s) => ({ ...s, prototype_status: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white focus:outline-none focus:border-[#2878FF]"
                />
              </div>
            </div>

            <div className="space-y-4 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
              <div>
                <label className="block text-[#19C7D9] font-bold uppercase tracking-wider text-[11px] mb-1">
                  Innovation Overview
                </label>
                <textarea
                  rows={5}
                  required
                  value={formState.summary}
                  onChange={(e) => setFormState((s) => ({ ...s, summary: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-amber-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Problem Statement
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formState.problem_statement}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, problem_statement: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                  />
                </div>

                <div>
                  <label className="block text-[#2878FF] font-bold uppercase tracking-wider text-[11px] mb-1">
                    Proposed Solution & Mechanism
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formState.proposed_solution}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, proposed_solution: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-cyan-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                  Key Innovation Features (one feature per line)
                </label>
                <textarea
                  rows={5}
                  value={formState.key_features_text}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, key_features_text: e.target.value }))
                  }
                  placeholder="Enter one key feature per line..."
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 font-sans leading-relaxed focus:outline-none focus:border-[#2878FF]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-purple-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Scientific or Technological Significance
                  </label>
                  <textarea
                    rows={3}
                    value={formState.scientific_significance}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, scientific_significance: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                  />
                </div>

                <div>
                  <label className="block text-blue-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Potential Industrial Applications
                  </label>
                  <textarea
                    rows={3}
                    value={formState.industrial_applications}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, industrial_applications: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-emerald-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Potential Social & Economic Impact
                  </label>
                  <textarea
                    rows={3}
                    value={formState.social_economic_impact}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, social_economic_impact: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                  />
                </div>

                <div>
                  <label className="block text-emerald-400 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Scientific Validation Requirements
                  </label>
                  <textarea
                    rows={3}
                    value={formState.validation_required}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, validation_required: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">
                    Verified Patent App No. (Leave blank if unfiled)
                  </label>
                  <input
                    type="text"
                    value={formState.patent_application_no}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, patent_application_no: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white font-mono focus:outline-none focus:border-[#2878FF]"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Patent Status</label>
                  <input
                    type="text"
                    value={formState.patent_status}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, patent_status: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white focus:outline-none focus:border-[#2878FF]"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Co-Inventors</label>
                  <input
                    type="text"
                    value={formState.co_inventors}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, co_inventors: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white focus:outline-none focus:border-[#2878FF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-cyan-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                  Patent Status Summary (Strict Authenticity Notes)
                </label>
                <textarea
                  rows={2}
                  value={formState.patent_dossier_summary}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, patent_dossier_summary: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-blue-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Future Development Possibilities
                  </label>
                  <textarea
                    rows={3}
                    value={formState.future_development}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, future_development: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                  />
                </div>
                <div>
                  <label className="block text-purple-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Collaboration Opportunities
                  </label>
                  <textarea
                    rows={3}
                    value={formState.collaboration_sought}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, collaboration_sought: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed focus:outline-none focus:border-[#2878FF]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2.5 rounded-xl bg-[#102A43] hover:bg-[#1E3352] text-gray-200 font-semibold border border-[#1E3352]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#2878FF] to-[#19C7D9] hover:opacity-95 text-white font-bold shadow-lg shadow-blue-500/20 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving to Database...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Authenticity & Development Notice Banner */}
            <div className="p-4 rounded-2xl bg-[#071426] border border-[#1E3352] space-y-3">
              <div className="flex items-start space-x-3 text-xs text-gray-300">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white">Prototype & Research Status: </span>
                  <span>{detail.prototype_status}</span>
                </div>
              </div>
              <DevelopmentStageTracker currentStage={detail.development_stage} />
            </div>

            {/* 1. Innovation Overview */}
            <ExpandableSection
              id="overview"
              title="Innovation Overview"
              subtitle={`Domain: ${detail.domain} · Registry ID: ${detail.project_code}`}
              icon={<BookOpen className="w-4 h-4" />}
              accentClass="text-[#19C7D9]"
              isOpen={Boolean(openSections.overview)}
              onToggle={toggleSection}
            >
              {lang === 'hi' && detail.summary_hi && detail.summary_hi !== detail.summary && (
                <div className="p-3 rounded-xl bg-[#0D1829] border border-[#1E3352] text-xs text-cyan-200 leading-relaxed">
                  <span className="font-bold block text-[10px] uppercase tracking-wider text-[#19C7D9] mb-1">
                    सारांश (हिंदी)
                  </span>
                  {detail.summary_hi}
                </div>
              )}
              <p className="text-gray-200 leading-relaxed whitespace-pre-line">{detail.summary}</p>
            </ExpandableSection>

            {/* 2. Problem Statement & Proposed Solution */}
            <ExpandableSection
              id="problem_solution"
              title="Problem Statement & Proposed Mechanism"
              subtitle="Challenge formulation and engineered architecture"
              icon={<Lightbulb className="w-4 h-4" />}
              accentClass="text-[#2878FF]"
              isOpen={Boolean(openSections.problem_solution)}
              onToggle={toggleSection}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Problem Statement
                  </h4>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                    {detail.problem_statement}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#19C7D9]">
                    Proposed Solution & Working Mechanism
                  </h4>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                    {detail.proposed_solution}
                  </p>
                </div>
              </div>
            </ExpandableSection>

            {/* 3. Key Innovation Features */}
            <ExpandableSection
              id="features"
              title="Key Innovation Features"
              subtitle={`${keyFeatures.length} core technical capabilities documented`}
              icon={<Sparkles className="w-4 h-4" />}
              accentClass="text-cyan-300"
              isOpen={Boolean(openSections.features)}
              onToggle={toggleSection}
              badge={
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-500/10 text-[#19C7D9] border border-cyan-500/20">
                  {keyFeatures.length}
                </span>
              }
            >
              {keyFeatures.length > 0 ? (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {keyFeatures.map((feat, idx) => (
                    <li
                      key={`${feat}-${idx}`}
                      className="flex items-start space-x-2.5 p-2.5 rounded-xl bg-[#0B172A] border border-[#1E3352]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#19C7D9] shrink-0 mt-0.5" />
                      <span className="text-gray-200 text-xs leading-snug">{feat}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-400 italic">Information pending detailed specification.</p>
              )}
            </ExpandableSection>

            {/* 4. Scientific Significance & Industrial Applications */}
            <ExpandableSection
              id="significance_applications"
              title="Scientific Significance & Industrial Applications"
              subtitle="Research contribution and practical sector translation"
              icon={<Atom className="w-4 h-4" />}
              accentClass="text-purple-300"
              isOpen={Boolean(openSections.significance_applications)}
              onToggle={toggleSection}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                    <Atom className="w-3.5 h-3.5" />
                    <span>Scientific or Technological Significance</span>
                  </div>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                    {scientificSignificance}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-blue-300">
                    <Factory className="w-3.5 h-3.5" />
                    <span>Potential Industrial Applications</span>
                  </div>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                    {industrialApplications}
                  </p>
                </div>
              </div>
            </ExpandableSection>

            {/* 5. Potential Social & Economic Impact */}
            <ExpandableSection
              id="impact"
              title="Potential Social & Economic Impact"
              subtitle="Anticipated public utility, resource efficiency & economic outcomes"
              icon={<Globe2 className="w-4 h-4" />}
              accentClass="text-emerald-300"
              isOpen={Boolean(openSections.impact)}
              onToggle={toggleSection}
            >
              <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                {socialEconomicImpact}
              </p>
            </ExpandableSection>

            {/* 6. Scientific Validation Requirements */}
            <ExpandableSection
              id="stage_validation"
              title="Scientific Validation Requirements & Testing Plan"
              subtitle="Benchmarks, field trials & verification prerequisites"
              icon={<FlaskConical className="w-4 h-4" />}
              accentClass="text-emerald-400"
              isOpen={Boolean(openSections.stage_validation)}
              onToggle={toggleSection}
            >
              <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Required Verification & Validation Protocol
                </div>
                <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                  {detail.validation_required || 'Not yet verified — independent protocol definition required.'}
                </p>
              </div>
              {detail.technical_description && (
                <div className="p-3.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-xs text-gray-300">
                  <strong className="text-white block mb-1">Technical Classification Note:</strong>
                  {detail.technical_description}
                </div>
              )}
            </ExpandableSection>

            {/* 7. Patent & Intellectual Property Record */}
            <ExpandableSection
              id="patent"
              title="Patent & Intellectual Property Status"
              subtitle={
                detail.patent_application_no
                  ? `Application No. ${detail.patent_application_no}`
                  : 'No verified patent filing on record'
              }
              icon={<ShieldCheck className="w-4 h-4" />}
              accentClass="text-[#19C7D9]"
              isOpen={Boolean(openSections.patent)}
              onToggle={toggleSection}
            >
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-gray-400">
                      Indian Patent Application No.
                    </div>
                    <div className="font-mono font-bold text-white text-sm">
                      {detail.patent_application_no || 'Not yet verified / Unfiled'}
                    </div>
                    <div className="text-[11px] text-[#19C7D9]">{detail.patent_status}</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-gray-400">
                      Inventorship Record
                    </div>
                    <div className="text-white font-semibold text-xs">
                      Lead Inventor: Binod Pandey
                    </div>
                    <div className="text-[11px] text-gray-300">
                      Co-Inventors: {detail.co_inventors || 'None recorded'}
                    </div>
                  </div>
                </div>

                {linkedPatents.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-cyan-500/5 border border-cyan-500/25 space-y-1.5 text-xs">
                    <div className="font-bold text-[#19C7D9] uppercase tracking-wider text-[10px]">
                      Linked IPO Gazette / Filing Record
                    </div>
                    {linkedPatents.map((p) => (
                      <div key={p.id} className="text-gray-200 space-y-0.5">
                        <div>
                          <span className="font-mono font-bold text-white">{p.application_number}</span>
                          {p.provisional_application_number && (
                            <span className="text-gray-400"> (Provisional: {p.provisional_application_number})</span>
                          )}
                          {' · '}
                          <span className="text-emerald-300 font-semibold">{p.legal_status}</span>
                        </div>
                        {(p.journal_issue || p.publication_date) && (
                          <div className="text-[11px] text-gray-300">
                            Published {p.publication_date || ''} · {p.journal_issue || ''}
                            {p.journal_page ? ` · Page ${p.journal_page}` : ''}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-gray-200 leading-relaxed">{patentDossierSummary}</p>

                <div className="p-3 rounded-xl bg-[#0D1829] border border-amber-500/25 text-[11px] text-amber-200/90 leading-relaxed">
                  <strong>Statutory Authenticity Notice:</strong> In strict compliance with the Indian Patent Act 1970, patent filing or Official Journal publication does NOT constitute a granted patent. Claims remain subject to statutory examination.
                </div>
              </div>
            </ExpandableSection>

            {/* 8. Future Development & Collaboration Opportunities */}
            <ExpandableSection
              id="future_collaboration"
              title="Future Development & Collaboration Opportunities"
              subtitle="Research roadmap extensions & institutional partnerships invited"
              icon={<Handshake className="w-4 h-4" />}
              accentClass="text-blue-300"
              isOpen={Boolean(openSections.future_collaboration)}
              onToggle={toggleSection}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-blue-300">
                    <Rocket className="w-3.5 h-3.5" />
                    <span>Future Development Possibilities</span>
                  </div>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                    {futureDevelopment}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                    <Users className="w-3.5 h-3.5" />
                    <span>Collaboration Opportunities</span>
                  </div>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                    {detail.collaboration_sought || 'Institutional research & validation partners invited.'}
                  </p>
                </div>
              </div>
            </ExpandableSection>
          </>
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-5 sm:px-8 py-4 border-t border-[#1E3352] bg-[#0B172A] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
        {onCollaborateClick ? (
          <a
            href="#collaboration"
            onClick={onCollaborateClick}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2878FF] to-[#19C7D9] text-white text-xs font-bold text-center shadow-lg shadow-blue-500/20 hover:opacity-95 transition-opacity"
          >
            Propose Research Collaboration on {detail.title}
          </a>
        ) : (
          <Link
            href="/#collaboration"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2878FF] to-[#19C7D9] text-white text-xs font-bold text-center shadow-lg shadow-blue-500/20 hover:opacity-95 transition-opacity"
          >
            Propose Research Collaboration
          </Link>
        )}

        <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
          {!isStandalonePage && (
            <Link
              href={`/innovations/${encodeURIComponent(detail.project_code)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="sm:hidden inline-flex items-center space-x-1 px-3 py-2.5 rounded-xl bg-[#071426] border border-[#1E3352] text-xs font-semibold text-[#19C7D9]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Page</span>
            </Link>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#102A43] hover:bg-[#1E3352] text-xs font-semibold text-gray-200 border border-[#1E3352] transition-colors"
            >
              Close Inspector
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
