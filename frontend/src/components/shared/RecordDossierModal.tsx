'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '@/lib/context';
import { bmirApi } from '@/lib/api';
import { PatentRecord, ResearchProject } from '@/types/bmir';
import ExpandableSection from './ExpandableSection';
import { DevelopmentStageTracker, VerificationBadge } from './StatusIndicators';
import {
  AlertCircle,
  Atom,
  BookOpen,
  CheckCircle2,
  Edit3,
  Factory,
  FlaskConical,
  FolderGit2,
  Globe2,
  Handshake,
  Lightbulb,
  Lock,
  Rocket,
  Save,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

type RecordInspectorTarget =
  | { kind: 'patent'; record: PatentRecord }
  | { kind: 'project'; record: ResearchProject };

interface RecordDossierModalProps {
  target: RecordInspectorTarget | null;
  onClose: () => void;
  onPatentUpdated?: (updated: PatentRecord) => void;
  onProjectUpdated?: (updated: ResearchProject) => void;
}

export default function RecordDossierModal({
  target,
  onClose,
  onPatentUpdated,
  onProjectUpdated,
}: RecordDossierModalProps) {
  const { isAdminAuthenticated, setIsAuthModalOpen } = useApp();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    overview: true,
    problem_mechanism: true,
    features: true,
    significance_impact: true,
    validation_ip: true,
    future_collab: false,
  });
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const [editFields, setEditFields] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!target) return;
    setIsEditing(false);
    setMsg(null);
    const meta = target.record.metadata_json || {};
    const features = Array.isArray(meta.key_features) ? meta.key_features.join('\n') : '';

    if (target.kind === 'patent') {
      const p = target.record;
      setEditFields({
        title: p.title || '',
        domain: meta.domain || '',
        development_stage: meta.development_stage || 'Feasibility',
        overview: meta.overview || p.claims_summary || '',
        problem_statement: meta.problem_statement || '',
        proposed_mechanism: meta.proposed_mechanism || '',
        key_features: features,
        scientific_significance: meta.scientific_significance || '',
        industrial_applications: meta.industrial_applications || '',
        social_economic_impact: meta.social_economic_impact || '',
        prototype_status: meta.prototype_status || 'Prototype/validation pending.',
        validation_requirements: meta.validation_requirements || '',
        legal_status: p.legal_status || '',
        claims_summary: p.claims_summary || '',
        verification_notes: p.verification_notes || '',
        future_development: meta.future_development || '',
        collaboration_opportunities: meta.collaboration_opportunities || '',
      });
    } else {
      const prj = target.record;
      setEditFields({
        title: prj.title || '',
        domain: prj.domain || '',
        development_stage: meta.development_stage || 'Research',
        overview: meta.overview || prj.objective || '',
        objective: prj.objective || '',
        research_questions: prj.research_questions || '',
        methodology: prj.methodology || '',
        technical_requirements: prj.technical_requirements || '',
        expected_outcome: prj.expected_outcome || '',
        problem_statement: meta.problem_statement || '',
        proposed_mechanism: meta.proposed_mechanism || prj.methodology || '',
        key_features: features,
        scientific_significance: meta.scientific_significance || '',
        industrial_applications: meta.industrial_applications || '',
        social_economic_impact: meta.social_economic_impact || '',
        prototype_status: meta.prototype_status || 'Active laboratory research; external validation pending.',
        validation_requirements: meta.validation_requirements || '',
        patent_status: meta.patent_status || 'Not yet verified',
        future_development: meta.future_development || '',
        collaboration_opportunities: meta.collaboration_opportunities || '',
      });
    }

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [target, onClose]);

  const toggle = (id: string) => setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || !isAdminAuthenticated || saving) return;
    setSaving(true);
    setMsg(null);

    try {
      const parsedFeatures = (editFields.key_features || '')
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean);

      if (target.kind === 'patent') {
        const res = await bmirApi.updatePatentRecord(target.record.id, {
          title: editFields.title,
          legal_status: editFields.legal_status,
          claims_summary: editFields.claims_summary,
          verification_notes: editFields.verification_notes,
          metadata_json: {
            ...(target.record.metadata_json || {}),
            domain: editFields.domain,
            development_stage: editFields.development_stage,
            overview: editFields.overview,
            problem_statement: editFields.problem_statement,
            proposed_mechanism: editFields.proposed_mechanism,
            key_features: parsedFeatures,
            scientific_significance: editFields.scientific_significance,
            industrial_applications: editFields.industrial_applications,
            social_economic_impact: editFields.social_economic_impact,
            prototype_status: editFields.prototype_status,
            validation_requirements: editFields.validation_requirements,
            future_development: editFields.future_development,
            collaboration_opportunities: editFields.collaboration_opportunities,
          },
        });
        setIsEditing(false);
        setMsg({ text: 'Patent dossier updated & persisted to database.', isError: false });
        if (onPatentUpdated && res.patent) onPatentUpdated(res.patent);
      } else {
        const res = await bmirApi.updateResearchProject(target.record.id, {
          title: editFields.title,
          domain: editFields.domain,
          objective: editFields.objective,
          research_questions: editFields.research_questions,
          methodology: editFields.methodology,
          technical_requirements: editFields.technical_requirements,
          expected_outcome: editFields.expected_outcome,
          metadata_json: {
            ...(target.record.metadata_json || {}),
            development_stage: editFields.development_stage,
            overview: editFields.overview,
            problem_statement: editFields.problem_statement,
            proposed_mechanism: editFields.proposed_mechanism,
            key_features: parsedFeatures,
            scientific_significance: editFields.scientific_significance,
            industrial_applications: editFields.industrial_applications,
            social_economic_impact: editFields.social_economic_impact,
            prototype_status: editFields.prototype_status,
            validation_requirements: editFields.validation_requirements,
            patent_status: editFields.patent_status,
            future_development: editFields.future_development,
            collaboration_opportunities: editFields.collaboration_opportunities,
          },
        });
        setIsEditing(false);
        setMsg({ text: 'Research project dossier updated & persisted to database.', isError: false });
        if (onProjectUpdated && res.project) onProjectUpdated(res.project);
      }
    } catch (err: any) {
      setMsg({ text: err.message || 'Update failed.', isError: true });
    } finally {
      setSaving(false);
    }
  };

  if (!target) return null;

  const meta = target.record.metadata_json || {};
  const isPatent = target.kind === 'patent';
  const codeOrApp = isPatent
    ? `IPO App #${target.record.application_number}`
    : target.record.project_code;
  const domainLabel = isPatent
    ? meta.domain || 'Intellectual Property'
    : target.record.domain;
  const stageLabel = meta.development_stage || (isPatent ? target.record.patent_type : target.record.status);
  const featuresList: string[] = Array.isArray(meta.key_features) ? meta.key_features : [];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-black/80 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 14 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[#0D1829] border border-[#1E3352] rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl text-white"
        >
          {/* Sticky Header */}
          <div className="px-5 sm:px-8 py-5 border-b border-[#1E3352] bg-[#0B172A] flex items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-[#102A43] text-[#19C7D9] border border-[#1E3352]">
                  {codeOrApp}
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  {domainLabel}
                </span>
                <VerificationBadge status={target.record.verification_status} />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold font-heading leading-snug">
                {target.record.title}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {isAdminAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => setIsEditing(!isEditing)}
                    className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-[#2878FF] to-[#19C7D9] text-white font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isEditing ? 'Cancel Edit' : 'Edit Research Record'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(true)}
                    className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-[#071426] hover:bg-[#102A43] text-gray-300 border border-[#1E3352]"
                  >
                    <Lock className="w-3 h-3 text-[#19C7D9]" />
                    <span>Admin Sign In to Edit</span>
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-gray-400 hover:text-white bg-[#102A43] border border-[#1E3352]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {msg && (
            <div
              className={`mx-5 sm:mx-8 mt-4 p-3 rounded-xl border text-xs flex items-center space-x-2 ${
                msg.isError
                  ? 'bg-red-500/10 border-red-500/30 text-red-300'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}
            >
              {msg.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{msg.text}</span>
            </div>
          )}

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-5 space-y-4">
            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
                  <div>
                    <label className="block text-gray-300 font-semibold mb-1">Title</label>
                    <input
                      type="text"
                      value={editFields.title || ''}
                      onChange={(e) => setEditFields((f) => ({ ...f, title: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-300 font-semibold mb-1">Research Domain</label>
                    <input
                      type="text"
                      value={editFields.domain || ''}
                      onChange={(e) => setEditFields((f) => ({ ...f, domain: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-300 font-semibold mb-1">Development Stage</label>
                    <input
                      type="text"
                      value={editFields.development_stage || ''}
                      onChange={(e) => setEditFields((f) => ({ ...f, development_stage: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-300 font-semibold mb-1">Prototype Status</label>
                    <input
                      type="text"
                      value={editFields.prototype_status || ''}
                      onChange={(e) => setEditFields((f) => ({ ...f, prototype_status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                    />
                  </div>
                </div>

                {!isPatent && (
                  <div className="space-y-3 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
                    <div>
                      <label className="block text-[#19C7D9] font-bold uppercase text-[11px] mb-1">Objective</label>
                      <textarea
                        rows={3}
                        value={editFields.objective || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, objective: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-blue-300 font-bold uppercase text-[11px] mb-1">Methodology</label>
                      <textarea
                        rows={3}
                        value={editFields.methodology || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, methodology: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-3 bg-[#071426] p-4 rounded-2xl border border-[#1E3352]">
                  <div>
                    <label className="block text-[#19C7D9] font-bold uppercase text-[11px] mb-1">Overview</label>
                    <textarea
                      rows={3}
                      value={editFields.overview || ''}
                      onChange={(e) => setEditFields((f) => ({ ...f, overview: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-amber-300 font-bold uppercase text-[11px] mb-1">Problem Statement</label>
                      <textarea
                        rows={3}
                        value={editFields.problem_statement || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, problem_statement: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[#2878FF] font-bold uppercase text-[11px] mb-1">Proposed Mechanism</label>
                      <textarea
                        rows={3}
                        value={editFields.proposed_mechanism || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, proposed_mechanism: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-cyan-300 font-bold uppercase text-[11px] mb-1">Key Features (one per line)</label>
                    <textarea
                      rows={4}
                      value={editFields.key_features || ''}
                      onChange={(e) => setEditFields((f) => ({ ...f, key_features: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-purple-300 font-bold uppercase text-[11px] mb-1">Scientific Significance</label>
                      <textarea
                        rows={2}
                        value={editFields.scientific_significance || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, scientific_significance: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-blue-300 font-bold uppercase text-[11px] mb-1">Industrial Applications</label>
                      <textarea
                        rows={2}
                        value={editFields.industrial_applications || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, industrial_applications: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-emerald-300 font-bold uppercase text-[11px] mb-1">Social & Economic Impact</label>
                      <textarea
                        rows={2}
                        value={editFields.social_economic_impact || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, social_economic_impact: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-emerald-400 font-bold uppercase text-[11px] mb-1">Validation Requirements</label>
                      <textarea
                        rows={2}
                        value={editFields.validation_requirements || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, validation_requirements: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-blue-300 font-bold uppercase text-[11px] mb-1">Future Development</label>
                      <textarea
                        rows={2}
                        value={editFields.future_development || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, future_development: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-purple-300 font-bold uppercase text-[11px] mb-1">Collaboration Opportunities</label>
                      <textarea
                        rows={2}
                        value={editFields.collaboration_opportunities || ''}
                        onChange={(e) => setEditFields((f) => ({ ...f, collaboration_opportunities: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#0D1829] border border-[#1E3352] text-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 rounded-xl bg-[#102A43] text-gray-200 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center space-x-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#2878FF] to-[#19C7D9] text-white font-bold"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="p-4 rounded-2xl bg-[#071426] border border-[#1E3352] space-y-3">
                  <div className="flex items-start space-x-3 text-xs text-gray-300">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-white">Prototype & Operational Status: </span>
                      <span>{meta.prototype_status || 'Validation pending external verification.'}</span>
                    </div>
                  </div>
                  <DevelopmentStageTracker currentStage={stageLabel} />
                </div>

                <ExpandableSection
                  id="overview"
                  title={isPatent ? 'Patent Overview & Technical Scope' : 'Project Research Overview'}
                  subtitle={codeOrApp}
                  icon={isPatent ? <ShieldCheck className="w-4 h-4" /> : <FolderGit2 className="w-4 h-4" />}
                  isOpen={Boolean(openSections.overview)}
                  onToggle={toggle}
                >
                  <p>{meta.overview || (isPatent ? target.record.claims_summary : target.record.objective)}</p>
                  {isPatent && target.record.claims_summary && (
                    <div className="p-3 rounded-xl bg-[#0D1829] border border-[#1E3352] text-xs text-gray-300">
                      <strong className="text-[#19C7D9] block mb-1">Specification Scope:</strong>
                      {target.record.claims_summary}
                    </div>
                  )}
                  {!isPatent && (
                    <div className="space-y-2 pt-1">
                      <div className="p-3 rounded-xl bg-[#0D1829] border border-[#1E3352]">
                        <strong className="text-[#19C7D9] block text-[11px] uppercase">Core Research Question</strong>
                        <p className="text-gray-300 mt-1">{target.record.research_questions || 'Information pending'}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#0D1829] border border-[#1E3352]">
                        <strong className="text-[#2878FF] block text-[11px] uppercase">Methodology</strong>
                        <p className="text-gray-300 mt-1">{target.record.methodology}</p>
                      </div>
                    </div>
                  )}
                </ExpandableSection>

                <ExpandableSection
                  id="problem_mechanism"
                  title="Problem Statement & Proposed Mechanism"
                  icon={<Lightbulb className="w-4 h-4" />}
                  accentClass="text-[#2878FF]"
                  isOpen={Boolean(openSections.problem_mechanism)}
                  onToggle={toggle}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352]">
                      <strong className="text-amber-300 text-[11px] uppercase block mb-1">Problem Statement</strong>
                      <p>{meta.problem_statement || 'Information pending'}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352]">
                      <strong className="text-[#19C7D9] text-[11px] uppercase block mb-1">Working Mechanism</strong>
                      <p>{meta.proposed_mechanism || 'Information pending'}</p>
                    </div>
                  </div>
                </ExpandableSection>

                <ExpandableSection
                  id="features"
                  title="Key Innovation & Technical Features"
                  icon={<Sparkles className="w-4 h-4" />}
                  isOpen={Boolean(openSections.features)}
                  onToggle={toggle}
                >
                  {featuresList.length > 0 ? (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {featuresList.map((f, i) => (
                        <li key={i} className="flex items-start space-x-2 p-2.5 rounded-xl bg-[#0B172A] border border-[#1E3352]">
                          <CheckCircle2 className="w-4 h-4 text-[#19C7D9] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-400">Information pending</p>
                  )}
                </ExpandableSection>

                <ExpandableSection
                  id="significance_impact"
                  title="Significance, Industrial Applications & Socio-Economic Impact"
                  icon={<Globe2 className="w-4 h-4" />}
                  accentClass="text-emerald-300"
                  isOpen={Boolean(openSections.significance_impact)}
                  onToggle={toggle}
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-1">
                      <span className="text-[10px] font-bold uppercase text-purple-300 block">Scientific Significance</span>
                      <p>{meta.scientific_significance || 'Not yet verified'}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-1">
                      <span className="text-[10px] font-bold uppercase text-blue-300 block">Industrial Applications</span>
                      <p>{meta.industrial_applications || 'Information pending'}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-1">
                      <span className="text-[10px] font-bold uppercase text-emerald-300 block">Social & Economic Impact</span>
                      <p>{meta.social_economic_impact || 'Information pending'}</p>
                    </div>
                  </div>
                </ExpandableSection>

                <ExpandableSection
                  id="validation_ip"
                  title="Validation Requirements & Intellectual Property Record"
                  icon={<FlaskConical className="w-4 h-4" />}
                  accentClass="text-emerald-400"
                  isOpen={Boolean(openSections.validation_ip)}
                  onToggle={toggle}
                >
                  <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-1">
                    <span className="text-[10px] font-bold uppercase text-emerald-400 block">
                      Scientific Validation Requirements
                    </span>
                    <p>{meta.validation_requirements || 'Not yet verified — validation trials pending.'}</p>
                  </div>

                  {isPatent ? (
                    <div className="p-3.5 rounded-xl bg-[#0B172A] border border-cyan-500/30 space-y-1.5 text-xs">
                      <div>
                        <strong>IPO Application No.:</strong>{' '}
                        <span className="font-mono text-[#19C7D9]">{target.record.application_number}</span>
                        {target.record.provisional_application_number && (
                          <span className="text-gray-400"> (Provisional: {target.record.provisional_application_number})</span>
                        )}
                      </div>
                      <div>
                        <strong>Status:</strong> {target.record.legal_status} ·{' '}
                        <strong>Lead Inventor:</strong> {target.record.lead_inventor}
                        {target.record.co_inventors ? ` · Co-Inventors: ${target.record.co_inventors}` : ''}
                      </div>
                      {(target.record.journal_issue || target.record.publication_date) && (
                        <div className="text-emerald-300">
                          Official IPO Journal Publication: {target.record.publication_date} · {target.record.journal_issue} · Page {target.record.journal_page}
                        </div>
                      )}
                      {target.record.verification_notes && (
                        <div className="text-gray-400 italic">{target.record.verification_notes}</div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352] space-y-1">
                      <span className="text-[10px] font-bold uppercase text-[#19C7D9] block">Patent & IP Association</span>
                      <p>{meta.patent_status || 'Not yet verified'}</p>
                    </div>
                  )}
                </ExpandableSection>

                <ExpandableSection
                  id="future_collab"
                  title="Future Development & Collaboration Opportunities"
                  icon={<Handshake className="w-4 h-4" />}
                  accentClass="text-blue-300"
                  isOpen={Boolean(openSections.future_collab)}
                  onToggle={toggle}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352]">
                      <strong className="text-blue-300 text-[11px] uppercase block mb-1">Future Development Possibilities</strong>
                      <p>{meta.future_development || 'Information pending'}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#0B172A] border border-[#1E3352]">
                      <strong className="text-purple-300 text-[11px] uppercase block mb-1">Collaboration Opportunities</strong>
                      <p>{meta.collaboration_opportunities || 'Academic & laboratory testing partners welcomed.'}</p>
                    </div>
                  </div>
                </ExpandableSection>
              </>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="px-5 sm:px-8 py-4 border-t border-[#1E3352] bg-[#0B172A] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-[#102A43] hover:bg-[#1E3352] text-xs font-semibold text-gray-200 border border-[#1E3352]"
            >
              Close Inspector
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
