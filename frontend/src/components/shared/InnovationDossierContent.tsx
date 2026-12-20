'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { bmirApi } from '@/lib/api';
import {
  DevelopmentStage,
  Innovation,
  InnovationAttachment,
  InnovationVersionSnapshot,
  VerificationStatus,
} from '@/types/bmir';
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
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  Eye,
  Factory,
  FileText,
  FlaskConical,
  Globe2,
  Handshake,
  History,
  Image as ImageIcon,
  Lightbulb,
  Lock,
  LogOut,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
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
  visuals_media: true,
  problem_solution: true,
  features: true,
  significance_applications: true,
  impact: false,
  stage_validation: true,
  patent: true,
  future_collaboration: false,
};

interface EditableFormState {
  title: string;
  domain: string;
  research_domain: string;
  development_stage: DevelopmentStage;
  verification_status: VerificationStatus;
  prototype_status: string;
  summary: string;
  problem_statement: string;
  proposed_solution: string;
  key_features: string[];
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
  visual_url: string;
  visual_caption: string;
  version_note: string;
}

function toEditableState(inv: Innovation): EditableFormState {
  const meta = inv.metadata_json || {};
  const features = inv.key_features || meta.key_features || [];
  return {
    title: inv.title || '',
    domain: inv.domain || '',
    research_domain: inv.research_domain || meta.research_domain || '',
    development_stage: (inv.development_stage || 'Concept') as DevelopmentStage,
    verification_status: (inv.verification_status || 'Draft') as VerificationStatus,
    prototype_status: inv.prototype_status || 'Research concept formulation; prototype not independently verified.',
    summary: inv.summary || '',
    problem_statement: inv.problem_statement || '',
    proposed_solution: inv.proposed_solution || '',
    key_features: Array.isArray(features) ? [...features] : [],
    scientific_significance: inv.scientific_significance || meta.scientific_significance || '',
    industrial_applications: inv.industrial_applications || meta.industrial_applications || '',
    social_economic_impact: inv.social_economic_impact || meta.social_economic_impact || '',
    validation_required: inv.validation_required || '',
    patent_application_no: inv.patent_application_no || '',
    patent_status: inv.patent_status || 'Not yet verified',
    co_inventors: inv.co_inventors || '',
    patent_dossier_summary: inv.patent_dossier_summary || meta.patent_dossier_summary || '',
    future_development: inv.future_development || meta.future_development || '',
    collaboration_sought: inv.collaboration_sought || '',
    visual_url: inv.visual_url || meta.visual_url || '',
    visual_caption: inv.visual_caption || meta.visual_caption || '',
    version_note: '',
  };
}

function applyDraftToForm(base: EditableFormState, draftData: Partial<Innovation>): EditableFormState {
  return {
    ...base,
    title: draftData.title ?? base.title,
    domain: draftData.domain ?? base.domain,
    research_domain: draftData.research_domain ?? base.research_domain,
    development_stage: (draftData.development_stage as DevelopmentStage) ?? base.development_stage,
    verification_status: (draftData.verification_status as VerificationStatus) ?? base.verification_status,
    prototype_status: draftData.prototype_status ?? base.prototype_status,
    summary: draftData.summary ?? base.summary,
    problem_statement: draftData.problem_statement ?? base.problem_statement,
    proposed_solution: draftData.proposed_solution ?? base.proposed_solution,
    key_features: Array.isArray(draftData.key_features) ? [...draftData.key_features] : base.key_features,
    scientific_significance: draftData.scientific_significance ?? base.scientific_significance,
    industrial_applications: draftData.industrial_applications ?? base.industrial_applications,
    social_economic_impact: draftData.social_economic_impact ?? base.social_economic_impact,
    validation_required: draftData.validation_required ?? base.validation_required,
    patent_application_no: draftData.patent_application_no ?? base.patent_application_no,
    patent_status: draftData.patent_status ?? base.patent_status,
    co_inventors: draftData.co_inventors ?? base.co_inventors,
    patent_dossier_summary: draftData.patent_dossier_summary ?? base.patent_dossier_summary,
    future_development: draftData.future_development ?? base.future_development,
    collaboration_sought: draftData.collaboration_sought ?? base.collaboration_sought,
    visual_url: draftData.visual_url ?? base.visual_url,
    visual_caption: draftData.visual_caption ?? base.visual_caption,
  };
}

function renderFormattedText(text?: string) {
  if (!text) return <p className="text-gray-400 italic">Information pending</p>;
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const bulletLines = lines.filter((l) => l.startsWith('•') || l.startsWith('- '));

  if (bulletLines.length >= 2 && bulletLines.length === lines.length) {
    return (
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {bulletLines.map((line, i) => (
          <li
            key={i}
            className="flex items-start space-x-2 p-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-xs text-gray-200"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#19C7D9] shrink-0 mt-0.5" />
            <span>{line.replace(/^[•-]\s*/, '')}</span>
          </li>
        ))}
      </ul>
    );
  }

  return <p className="text-gray-200 leading-relaxed whitespace-pre-line">{text}</p>;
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
  const [previewMode, setPreviewMode] = useState(false);
  const [formState, setFormState] = useState<EditableFormState>(() => toEditableState(innovation));
  const [newFeatureInput, setNewFeatureInput] = useState('');
  const [savingMode, setSavingMode] = useState<'draft' | 'publish' | null>(null);
  const [restoringVersionId, setRestoringVersionId] = useState<string | null>(null);
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  // Media upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadCaption, setUploadCaption] = useState('');
  const [setUploadAsCover, setSetUploadAsCover] = useState(true);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [saveMessage, setSaveMessage] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    setDetail(innovation);
    setFormState(toEditableState(innovation));
    setIsEditing(false);
    setPreviewMode(false);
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
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [innovation.id, innovation.project_code, isAdminAuthenticated]);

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

  // Determine active display data (either published detail or unsaved admin preview)
  const meta = detail.metadata_json || {};
  const displayData: any = previewMode
    ? {
        ...detail,
        title: formState.title,
        domain: formState.domain,
        research_domain: formState.research_domain,
        development_stage: formState.development_stage,
        verification_status: formState.verification_status,
        prototype_status: formState.prototype_status,
        summary: formState.summary,
        problem_statement: formState.problem_statement,
        proposed_solution: formState.proposed_solution,
        key_features: formState.key_features.filter((f) => f.trim().length > 0),
        scientific_significance: formState.scientific_significance,
        industrial_applications: formState.industrial_applications,
        social_economic_impact: formState.social_economic_impact,
        validation_required: formState.validation_required,
        patent_application_no: formState.patent_application_no.trim() || undefined,
        patent_status: formState.patent_status,
        co_inventors: formState.co_inventors.trim() || undefined,
        patent_dossier_summary: formState.patent_dossier_summary,
        future_development: formState.future_development,
        collaboration_sought: formState.collaboration_sought,
        visual_url: formState.visual_url.trim() || undefined,
        visual_caption: formState.visual_caption.trim() || undefined,
      }
    : detail;

  const keyFeatures: string[] = displayData.key_features || meta.key_features || [];
  const researchDomain = displayData.research_domain || meta.research_domain;
  const scientificSignificance =
    displayData.scientific_significance || meta.scientific_significance || 'Not yet verified';
  const industrialApplications =
    displayData.industrial_applications || meta.industrial_applications || 'Information pending';
  const socialEconomicImpact =
    displayData.social_economic_impact || meta.social_economic_impact || 'Information pending';
  const patentDossierSummary =
    displayData.patent_dossier_summary ||
    meta.patent_dossier_summary ||
    (displayData.patent_application_no
      ? `Application No. ${displayData.patent_application_no} (${displayData.patent_status}).`
      : 'Not yet verified / No patent application filed on record.');
  const futureDevelopment =
    displayData.future_development || meta.future_development || 'Information pending';
  const visualUrl = displayData.visual_url || meta.visual_url;
  const visualCaption = displayData.visual_caption || meta.visual_caption;
  const attachments: InnovationAttachment[] = detail.attachments || meta.attachments || [];
  const linkedPatents: any[] = detail.patent_records || [];
  const versionHistory: InnovationVersionSnapshot[] = detail.version_history || [];
  const savedDraft = detail.draft_revision;

  const isEducation = (displayData.domain || '').toLowerCase().includes('education');

  const persistChanges = async (mode: 'draft' | 'publish') => {
    if (!isAdminAuthenticated || savingMode) return;
    setSavingMode(mode);
    setSaveMessage(null);

    try {
      const cleanedFeatures = formState.key_features.map((f) => f.trim()).filter(Boolean);
      const payload: Partial<Innovation> & { save_mode: 'draft' | 'publish'; version_note?: string } = {
        save_mode: mode,
        version_note: formState.version_note.trim() || undefined,
        title: formState.title.trim(),
        domain: formState.domain.trim(),
        research_domain: formState.research_domain.trim() || undefined,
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
        visual_url: formState.visual_url.trim() || undefined,
        visual_caption: formState.visual_caption.trim() || undefined,
      };

      const res = await bmirApi.updateInnovation(detail.id, payload);
      const updated = res.innovation || { ...detail, ...payload };
      setDetail(updated);

      if (mode === 'publish') {
        setFormState(toEditableState(updated));
        setIsEditing(false);
        setPreviewMode(false);
        setSaveMessage({
          text: 'Updates published permanently to the database and previous version archived.',
          isError: false,
        });
        if (onUpdated) onUpdated(updated);
      } else {
        setSaveMessage({
          text: 'Draft saved permanently in backend storage. Live public view remains unchanged until you Publish.',
          isError: false,
        });
      }
    } catch (err: any) {
      setSaveMessage({
        text: err.message || 'Could not save changes. Confirm you are signed in as an authorized administrator.',
        isError: true,
      });
    } finally {
      setSavingMode(null);
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    if (!isAdminAuthenticated || restoringVersionId) return;
    setRestoringVersionId(versionId);
    setSaveMessage(null);
    try {
      const res = await bmirApi.restoreInnovationVersion(detail.id, versionId);
      const restored = res.innovation;
      setDetail(restored);
      setFormState(toEditableState(restored));
      setIsEditing(false);
      setPreviewMode(false);
      setSaveMessage({
        text: `Version ${versionId} restored successfully and current state backed up to history.`,
        isError: false,
      });
      if (onUpdated) onUpdated(restored);
    } catch (err: any) {
      setSaveMessage({ text: err.message || 'Failed to restore version.', isError: true });
    } finally {
      setRestoringVersionId(null);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isAdminAuthenticated || uploadingMedia) return;
    setUploadingMedia(true);
    setSaveMessage(null);
    try {
      const res = await bmirApi.uploadInnovationMedia(
        detail.id,
        file,
        uploadCaption,
        setUploadAsCover
      );
      const updated = res.innovation;
      setDetail(updated);
      setFormState((prev) => ({
        ...prev,
        visual_url: updated.visual_url || prev.visual_url,
        visual_caption: updated.visual_caption || prev.visual_caption,
      }));
      setUploadCaption('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSaveMessage({ text: res.message || 'Media/document uploaded and saved.', isError: false });
      if (onUpdated) onUpdated(updated);
    } catch (err: any) {
      setSaveMessage({ text: err.message || 'File upload failed.', isError: true });
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleDeleteAttachment = async (fileId: string) => {
    if (!isAdminAuthenticated) return;
    try {
      const res = await bmirApi.deleteInnovationMedia(detail.id, fileId);
      const updated = res.innovation;
      setDetail(updated);
      setFormState((prev) => ({
        ...prev,
        visual_url: updated.visual_url || '',
      }));
      setSaveMessage({ text: 'Attachment removed from record.', isError: false });
      if (onUpdated) onUpdated(updated);
    } catch (err: any) {
      setSaveMessage({ text: err.message || 'Could not remove attachment.', isError: true });
    }
  };

  const addFeature = () => {
    const trimmed = newFeatureInput.trim();
    if (!trimmed) return;
    setFormState((s) => ({ ...s, key_features: [...s.key_features, trimmed] }));
    setNewFeatureInput('');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top Header */}
      <div className="px-5 sm:px-8 pt-5 sm:pt-6 pb-4 border-b border-[#1E3352] bg-[#0B172A] shrink-0">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-[#102A43] text-[#19C7D9] border border-[#1E3352]">
                {displayData.project_code}
              </span>
              <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/30">
                {displayData.domain}
              </span>
              <VerificationBadge status={displayData.verification_status} />
              <PatentStatusPill
                appNo={displayData.patent_application_no}
                patentStatus={displayData.patent_status}
              />
            </div>

            <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-white font-heading leading-snug tracking-tight">
              {displayData.title}
            </h2>

            {researchDomain && (
              <div className="text-xs text-[#19C7D9] font-medium">
                <span className="text-gray-400">Research Domain:</span> {researchDomain}
              </div>
            )}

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
          {!isEditing || previewMode ? (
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
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300 font-semibold">
              <Edit3 className="w-4 h-4" />
              <span>Admin CMS Editor Active</span>
              {versionHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowVersionHistory(!showVersionHistory)}
                  className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-[#071426] hover:bg-[#102A43] text-[11px] text-[#19C7D9] border border-[#1E3352] ml-2"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Version History ({versionHistory.length})</span>
                </button>
              )}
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
                      setPreviewMode(false);
                      setSaveMessage(null);
                    }}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#2878FF] to-[#19C7D9] hover:opacity-95 text-white text-xs font-bold shadow transition-all"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Content (CMS)</span>
                  </button>
                ) : (
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setPreviewMode(!previewMode)}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#102A43] hover:bg-[#1E3352] text-[#19C7D9] text-xs font-bold border border-[#19C7D9]/40"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{previewMode ? 'Back to Editor' : 'Preview Changes'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        setPreviewMode(false);
                        setSaveMessage(null);
                      }}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-[#071426] hover:bg-[#102A43] text-gray-300 text-xs font-semibold border border-[#1E3352]"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Exit Editor</span>
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={signOutAdmin}
                  title={`Signed in as ${user?.email || 'Admin'}. Sign out of CMS editor session.`}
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

      {/* Preview Mode Banner */}
      {isEditing && previewMode && (
        <div className="mx-5 sm:mx-8 mt-4 p-3.5 rounded-2xl bg-cyan-500/10 border border-[#19C7D9]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 text-[#19C7D9] font-semibold">
            <Eye className="w-4 h-4 shrink-0" />
            <span>Unpublished Live Preview — Inspect how edits appear before publishing.</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => persistChanges('draft')}
              disabled={Boolean(savingMode)}
              className="px-3 py-1.5 rounded-xl bg-[#102A43] text-gray-200 font-semibold border border-[#1E3352]"
            >
              {savingMode === 'draft' ? 'Saving Draft...' : 'Save Draft'}
            </button>
            <button
              type="button"
              onClick={() => persistChanges('publish')}
              disabled={Boolean(savingMode)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#2878FF] to-[#19C7D9] text-white font-bold"
            >
              {savingMode === 'publish' ? 'Publishing...' : 'Publish Updates'}
            </button>
          </div>
        </div>
      )}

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
        {isEditing && !previewMode ? (
          <div className="space-y-5 text-xs">
            {/* Existing Saved Draft Callout */}
            {savedDraft && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
                <div className="text-amber-200 space-y-0.5">
                  <div className="font-bold">Unpublished Draft Saved in Database</div>
                  <div className="text-[11px] text-amber-300/80">
                    Saved by {savedDraft.saved_by} on {new Date(savedDraft.saved_at).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFormState((s) => applyDraftToForm(s, savedDraft.data));
                    setSaveMessage({ text: 'Loaded saved draft into editor.', isError: false });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-bold border border-amber-500/40"
                >
                  Load Saved Draft
                </button>
              </div>
            )}

            {/* Version History & Restore Panel */}
            {showVersionHistory && versionHistory.length > 0 && (
              <div className="p-4 rounded-2xl bg-[#071426] border border-[#19C7D9]/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-[#19C7D9] font-bold uppercase tracking-wider text-[11px]">
                    <History className="w-4 h-4" />
                    <span>Published Version History ({versionHistory.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVersionHistory(false)}
                    className="text-gray-400 hover:text-white text-[11px]"
                  >
                    Hide
                  </button>
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {[...versionHistory].reverse().map((v) => (
                    <div
                      key={v.version_id}
                      className="p-3 rounded-xl bg-[#0D1829] border border-[#1E3352] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="font-mono font-bold text-white">
                          v-{v.version_id}{' '}
                          <span className="font-sans font-normal text-gray-400">
                            · {new Date(v.saved_at).toLocaleString()} · by {v.editor}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-300">{v.summary_note}</div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(restoringVersionId)}
                        onClick={() => handleRestoreVersion(v.version_id)}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 font-bold border border-blue-500/30"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>
                          {restoringVersionId === v.version_id ? 'Restoring...' : 'Restore Version'}
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Core Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
              <div className="sm:col-span-2">
                <label className="block text-gray-300 font-semibold mb-1">Innovation Name</label>
                <input
                  type="text"
                  value={formState.title}
                  onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-1">Category</label>
                <input
                  type="text"
                  value={formState.domain}
                  onChange={(e) => setFormState((s) => ({ ...s, domain: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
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
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                >
                  {DEVELOPMENT_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-gray-300 font-semibold mb-1">Research Domain Taxonomy</label>
                <input
                  type="text"
                  value={formState.research_domain}
                  onChange={(e) => setFormState((s) => ({ ...s, research_domain: e.target.value }))}
                  placeholder="e.g. Education, Artificial Intelligence, Robotics, DeepTech..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-1">Status Classification</label>
                <select
                  value={formState.verification_status}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      verification_status: e.target.value as VerificationStatus,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                >
                  {VERIFICATION_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-1">Version Update Note</label>
                <input
                  type="text"
                  value={formState.version_note}
                  onChange={(e) => setFormState((s) => ({ ...s, version_note: e.target.value }))}
                  placeholder="Reason for update (optional)"
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-gray-300 font-semibold mb-1">Prototype Status</label>
                <input
                  type="text"
                  value={formState.prototype_status}
                  onChange={(e) => setFormState((s) => ({ ...s, prototype_status: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                />
              </div>
            </div>

            {/* Descriptions & Research Paragraphs */}
            <div className="space-y-4 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
              <div>
                <label className="block text-[#19C7D9] font-bold uppercase tracking-wider text-[11px] mb-1">
                  Innovation Overview
                </label>
                <textarea
                  rows={5}
                  value={formState.summary}
                  onChange={(e) => setFormState((s) => ({ ...s, summary: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-amber-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Problem Statement
                  </label>
                  <textarea
                    rows={4}
                    value={formState.problem_statement}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, problem_statement: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-[#2878FF] font-bold uppercase tracking-wider text-[11px] mb-1">
                    Proposed Solution & Mechanism
                  </label>
                  <textarea
                    rows={4}
                    value={formState.proposed_solution}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, proposed_solution: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed"
                  />
                </div>
              </div>

              {/* Interactive Key Innovation Features List Manager */}
              <div className="space-y-2.5">
                <label className="block text-cyan-300 font-bold uppercase tracking-wider text-[11px]">
                  Key Innovation Features ({formState.key_features.length})
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {formState.key_features.map((feat, idx) => (
                    <div key={idx} className="flex items-center space-x-1.5">
                      <input
                        type="text"
                        value={feat}
                        onChange={(e) => {
                          const updated = [...formState.key_features];
                          updated[idx] = e.target.value;
                          setFormState((s) => ({ ...s, key_features: updated }));
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0D1829] border border-[#1E3352] text-gray-100 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFormState((s) => ({
                            ...s,
                            key_features: s.key_features.filter((_, i) => i !== idx),
                          }))
                        }
                        className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                        title="Remove feature"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex items-center space-x-2 pt-1">
                  <input
                    type="text"
                    value={newFeatureInput}
                    onChange={(e) => setNewFeatureInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addFeature();
                      }
                    }}
                    placeholder="Add a new key innovation feature..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                  />
                  <button
                    type="button"
                    onClick={addFeature}
                    className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-[#102A43] hover:bg-[#1E3352] text-[#19C7D9] font-bold border border-[#1E3352]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-purple-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    {isEducation ? 'Scientific & Educational Significance' : 'Scientific or Technological Significance'}
                  </label>
                  <textarea
                    rows={4}
                    value={formState.scientific_significance}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, scientific_significance: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-blue-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Potential Applications
                  </label>
                  <textarea
                    rows={4}
                    value={formState.industrial_applications}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, industrial_applications: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-emerald-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Potential Social & Economic Impact
                  </label>
                  <textarea
                    rows={4}
                    value={formState.social_economic_impact}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, social_economic_impact: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-emerald-400 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Required Scientific Validation
                  </label>
                  <textarea
                    rows={4}
                    value={formState.validation_required}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, validation_required: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100 leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* Patent, Future Development & Media Uploads */}
            <div className="space-y-4 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Patent Application No.</label>
                  <input
                    type="text"
                    value={formState.patent_application_no}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, patent_application_no: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white font-mono"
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
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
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
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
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
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-blue-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Future Development
                  </label>
                  <textarea
                    rows={4}
                    value={formState.future_development}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, future_development: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-purple-300 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Collaboration Opportunities
                  </label>
                  <textarea
                    rows={4}
                    value={formState.collaboration_sought}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, collaboration_sought: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-gray-100"
                  />
                </div>
              </div>
            </div>

            {/* Admin Image & Document Uploads */}
            <div className="space-y-3 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
              <div className="flex items-center space-x-2 text-[#19C7D9] font-bold uppercase tracking-wider text-[11px]">
                <Upload className="w-4 h-4" />
                <span>Images & Supporting Research Documents</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Conceptual Visual URL</label>
                  <input
                    type="text"
                    value={formState.visual_url}
                    onChange={(e) => setFormState((s) => ({ ...s, visual_url: e.target.value }))}
                    placeholder="/assets/..."
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Visual Disclaimer Caption</label>
                  <input
                    type="text"
                    value={formState.visual_caption}
                    onChange={(e) => setFormState((s) => ({ ...s, visual_caption: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0D1829] border border-dashed border-[#1E3352] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label className="block text-gray-300 font-semibold mb-1">
                      Attachment Caption (optional)
                    </label>
                    <input
                      type="text"
                      value={uploadCaption}
                      onChange={(e) => setUploadCaption(e.target.value)}
                      placeholder="e.g. Curriculum architecture diagram or concept brief"
                      className="w-full px-3 py-1.5 rounded-xl bg-[#071426] border border-[#1E3352] text-white"
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      id="cover-toggle"
                      type="checkbox"
                      checked={setUploadAsCover}
                      onChange={(e) => setSetUploadAsCover(e.target.checked)}
                      className="rounded border-[#1E3352]"
                    />
                    <label htmlFor="cover-toggle" className="text-[11px] text-gray-300">
                      Set image as conceptual cover visual
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.pdf,.docx,.txt,.md"
                    onChange={handleUploadFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingMedia}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#102A43] hover:bg-[#1E3352] text-[#19C7D9] font-bold border border-[#1E3352]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingMedia ? 'Uploading...' : 'Upload Image or Document'}</span>
                  </button>
                  <span className="text-[11px] text-gray-400">
                    Supported: PNG, JPG, WEBP, PDF, DOCX, TXT, MD (max 10 MB)
                  </span>
                </div>

                {attachments.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#1E3352]">
                    {attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#071426] border border-[#1E3352]"
                      >
                        <div className="flex items-center space-x-2 min-w-0">
                          {att.kind === 'image' ? (
                            <ImageIcon className="w-4 h-4 text-[#19C7D9] shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                          )}
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-white hover:text-[#19C7D9] truncate"
                          >
                            {att.caption || att.filename}
                          </a>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAttachment(att.id)}
                          className="p-1 rounded text-red-400 hover:bg-red-500/20"
                          title="Delete attachment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Admin CMS Save / Preview / Publish Action Row */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-[#0D1829] hover:bg-[#102A43] text-[#19C7D9] font-bold border border-[#19C7D9]/40"
              >
                <Eye className="w-4 h-4" />
                <span>Preview Changes</span>
              </button>
              <button
                type="button"
                disabled={Boolean(savingMode)}
                onClick={() => persistChanges('draft')}
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-[#102A43] hover:bg-[#1E3352] text-gray-100 font-bold border border-[#1E3352] disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingMode === 'draft' ? 'Saving Draft...' : 'Save Draft'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(savingMode)}
                onClick={() => persistChanges('publish')}
                className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#2878FF] to-[#19C7D9] hover:opacity-95 text-white font-bold shadow-lg shadow-blue-500/20 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{savingMode === 'publish' ? 'Publishing...' : 'Publish Updates'}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Status Classification & Development Stage Track */}
            <div className="p-4 rounded-2xl bg-[#071426] border border-[#1E3352] space-y-3">
              <div className="flex items-start space-x-3 text-xs text-gray-300">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white">Prototype & Research Status: </span>
                  <span>{displayData.prototype_status}</span>
                </div>
              </div>
              <DevelopmentStageTracker currentStage={displayData.development_stage} />
            </div>

            {/* 1. Innovation Overview */}
            <ExpandableSection
              id="overview"
              title="Innovation Overview"
              subtitle={`Category: ${displayData.domain} · Registry ID: ${displayData.project_code}`}
              icon={<BookOpen className="w-4 h-4" />}
              accentClass="text-[#19C7D9]"
              isOpen={Boolean(openSections.overview)}
              onToggle={toggleSection}
            >
              {lang === 'hi' && detail.summary_hi && detail.summary_hi !== displayData.summary && (
                <div className="p-3 rounded-xl bg-[#0D1829] border border-[#1E3352] text-xs text-cyan-200 leading-relaxed">
                  <span className="font-bold block text-[10px] uppercase tracking-wider text-[#19C7D9] mb-1">
                    सारांश (हिंदी)
                  </span>
                  {detail.summary_hi}
                </div>
              )}
              <p className="text-gray-200 leading-relaxed whitespace-pre-line">{displayData.summary}</p>
            </ExpandableSection>

            {/* Conceptual Illustration & Attached Research Files (shown whenever visual_url or attachments exist) */}
            {(visualUrl || attachments.length > 0) && (
              <ExpandableSection
                id="visuals_media"
                title="Conceptual Visual & Supporting Documents"
                subtitle="Illustrative architecture representation — conceptual framework only"
                icon={<ImageIcon className="w-4 h-4" />}
                accentClass="text-cyan-300"
                isOpen={Boolean(openSections.visuals_media)}
                onToggle={toggleSection}
              >
                {visualUrl && (
                  <div className="space-y-2.5">
                    <div className="relative rounded-2xl overflow-hidden border border-[#1E3352] bg-[#0B172A]">
                      <img
                        src={visualUrl}
                        alt={`${displayData.title} conceptual framework illustration`}
                        className="w-full max-h-[380px] object-cover"
                      />
                      <div className="px-4 py-2.5 bg-[#071426]/95 border-t border-[#1E3352] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-[#19C7D9] uppercase tracking-wider">
                          Conceptual Representation · Not an Existing Physical Facility
                        </span>
                      </div>
                    </div>
                    {visualCaption && (
                      <p className="text-[11px] text-gray-400 italic leading-relaxed">{visualCaption}</p>
                    )}
                  </div>
                )}

                {attachments.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Uploaded Research Files & Visuals ({attachments.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {attachments.map((att) => (
                        <a
                          key={att.id}
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-3 p-3 rounded-xl bg-[#0B172A] hover:bg-[#102A43] border border-[#1E3352] transition-colors"
                        >
                          {att.kind === 'image' ? (
                            <img
                              src={att.url}
                              alt={att.caption || att.filename}
                              className="w-12 h-12 rounded-lg object-cover border border-[#1E3352] shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-[#0D1829] border border-[#1E3352] flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5 text-blue-400" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {att.caption || att.filename}
                            </div>
                            <div className="text-[10px] text-gray-400">
                              {att.kind.toUpperCase()} · Click to open
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </ExpandableSection>
            )}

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
                    {displayData.problem_statement}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#19C7D9]">
                    Proposed Solution & Working Mechanism
                  </h4>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                    {displayData.proposed_solution}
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

            {/* 4. Significance & Potential Applications */}
            <ExpandableSection
              id="significance_applications"
              title={
                isEducation
                  ? 'Scientific & Educational Significance & Applications'
                  : 'Scientific Significance & Industrial Applications'
              }
              subtitle="Research contribution and practical sector translation"
              icon={<Atom className="w-4 h-4" />}
              accentClass="text-purple-300"
              isOpen={Boolean(openSections.significance_applications)}
              onToggle={toggleSection}
            >
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                    <Atom className="w-3.5 h-3.5" />
                    <span>
                      {isEducation ? 'Scientific & Educational Significance' : 'Scientific or Technological Significance'}
                    </span>
                  </div>
                  {renderFormattedText(scientificSignificance)}
                </div>

                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-blue-300">
                    <Factory className="w-3.5 h-3.5" />
                    <span>{isEducation ? 'Potential Applications' : 'Potential Industrial Applications'}</span>
                  </div>
                  {renderFormattedText(industrialApplications)}
                </div>
              </div>
            </ExpandableSection>

            {/* 5. Potential Social & Economic Impact */}
            <ExpandableSection
              id="impact"
              title="Potential Social & Economic Impact"
              subtitle="Anticipated public utility, accessibility & socio-economic outcomes"
              icon={<Globe2 className="w-4 h-4" />}
              accentClass="text-emerald-300"
              isOpen={Boolean(openSections.impact)}
              onToggle={toggleSection}
            >
              {renderFormattedText(socialEconomicImpact)}
            </ExpandableSection>

            {/* 6. Scientific Validation Requirements */}
            <ExpandableSection
              id="stage_validation"
              title="Required Scientific Validation & Testing Plan"
              subtitle="Empirical benchmarks, comparative studies & verification prerequisites"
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
                  {displayData.validation_required || 'Not yet verified — independent protocol definition required.'}
                </p>
              </div>
              {displayData.technical_description && (
                <div className="p-3.5 rounded-xl bg-[#0D1829] border border-[#1E3352] text-xs text-gray-300">
                  <strong className="text-white block mb-1">Technical Classification Note:</strong>
                  {displayData.technical_description}
                </div>
              )}
            </ExpandableSection>

            {/* 7. Patent & Intellectual Property Record */}
            <ExpandableSection
              id="patent"
              title="Patent & Intellectual Property Status"
              subtitle={
                displayData.patent_application_no
                  ? `Application No. ${displayData.patent_application_no}`
                  : 'Not yet verified / No patent filing on record'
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
                      {displayData.patent_application_no || 'Not yet verified'}
                    </div>
                    <div className="text-[11px] text-[#19C7D9]">{displayData.patent_status}</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-gray-400">
                      Inventorship Record
                    </div>
                    <div className="text-white font-semibold text-xs">Lead Inventor: Binod Pandey</div>
                    <div className="text-[11px] text-gray-300">
                      Co-Inventors: {displayData.co_inventors || 'None recorded'}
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
              subtitle="Implementation roadmap & institutional partnerships invited"
              icon={<Handshake className="w-4 h-4" />}
              accentClass="text-blue-300"
              isOpen={Boolean(openSections.future_collaboration)}
              onToggle={toggleSection}
            >
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-blue-300">
                    <Rocket className="w-3.5 h-3.5" />
                    <span>Future Development</span>
                  </div>
                  {renderFormattedText(futureDevelopment)}
                </div>

                <div className="p-4 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-2">
                  <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                    <Users className="w-3.5 h-3.5" />
                    <span>Collaboration Opportunities</span>
                  </div>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-line">
                    {displayData.collaboration_sought || 'Institutional research & validation partners invited.'}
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
            Propose Research Collaboration on {displayData.title}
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
