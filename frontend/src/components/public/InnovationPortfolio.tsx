'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/lib/context';
import { bmirApi } from '@/lib/api';
import { Innovation } from '@/types/bmir';
import { Search, ShieldCheck, ArrowRight, Cpu } from 'lucide-react';
import InnovationInspectorModal from '@/components/shared/InnovationInspectorModal';
import { JOURNAL_PUBLISHED_APP_NUMBERS, VerificationBadge } from '@/components/shared/StatusIndicators';

export default function InnovationPortfolio() {
  const { t, lang } = useApp();
  const [innovations, setInnovations] = useState<Innovation[]>([]);
  const [search, setSearch] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('');
  const [selectedStage, setSelectedStage] = useState('');
  const [selectedInnov, setSelectedInnov] = useState<Innovation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [search, selectedDomain, selectedStage]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await bmirApi.getInnovations({
        q: search || undefined,
        domain: selectedDomain || undefined,
        stage: selectedStage || undefined,
      });
      setInnovations(data);

      // Deep-link open support (?innovation=BMIR-AGR-001)
      if (typeof window !== 'undefined' && !selectedInnov) {
        const param = new URLSearchParams(window.location.search).get('innovation');
        if (param) {
          const found = data.find(
            (i) => i.project_code.toLowerCase() === param.toLowerCase() || i.id === param
          );
          if (found) setSelectedInnov(found);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatedInnovation = (updated: Innovation) => {
    setInnovations((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setSelectedInnov(updated);
  };

  const domains = [
    'Agriculture',
    'Healthcare',
    'Urban safety',
    'Railways',
    'Governance',
    'Water',
    'Export',
    'Defence',
    'Energy',
    'Research',
    'Rural development',
    'Education & Skill Development',
  ];

  const stages = [
    'Concept',
    'Research',
    'Feasibility',
    'Design',
    'Prototype',
    'Testing',
    'Validation',
    'Commercialization',
  ];

  return (
    <section id="portfolio" className="py-20 bg-[#071426] text-white border-b border-[#1E3352]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-[#19C7D9] bg-[#102A43] px-3 py-1 rounded-full border border-[#1E3352]">
            <Cpu className="w-3.5 h-3.5" />
            <span>{t.portfolio.title}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white font-heading">
            {t.portfolio.subtitle}
          </h2>
          <p className="text-sm text-gray-400">
            {lang === 'hi'
              ? '27 शोध अवधारणाएं और तकनीकी समाधान — पारदर्शी स्थिति प्रलेखन के साथ।'
              : '27 multidisciplinary innovations formulated by independent inventor Binod Pandey with verified IPO records.'}
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-[#0B1A2E] p-4 sm:p-6 rounded-2xl border border-[#1E3352] mb-10 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.portfolio.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#071426] border border-[#1E3352] text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#2878FF]"
              />
            </div>

            {/* Domain Filter */}
            <div>
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#071426] border border-[#1E3352] text-sm text-gray-300 focus:outline-none focus:border-[#2878FF]"
              >
                <option value="">{t.portfolio.allDomains}</option>
                {domains.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Stage Filter */}
            <div>
              <select
                value={selectedStage}
                onChange={(e) => setSelectedStage(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#071426] border border-[#1E3352] text-sm text-gray-300 focus:outline-none focus:border-[#2878FF]"
              >
                <option value="">{t.portfolio.allStages}</option>
                {stages.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-[#1E3352]">
            <div>
              Showing <span className="font-bold text-[#19C7D9]">{innovations.length}</span> of 27 innovations
            </div>
            {(search || selectedDomain || selectedStage) && (
              <button
                onClick={() => {
                  setSearch('');
                  setSelectedDomain('');
                  setSelectedStage('');
                }}
                className="text-xs text-blue-400 hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>
        </div>

        {/* Innovations Cards Grid */}
        {loading ? (
          <div className="py-16 text-center text-gray-400">Loading innovations database...</div>
        ) : innovations.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            No innovations match your query. Try resetting filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {innovations.map((inv) => {
              const isJournalPublished = Boolean(
                inv.patent_application_no && JOURNAL_PUBLISHED_APP_NUMBERS.has(inv.patent_application_no)
              );

              return (
                <div
                  key={inv.id}
                  onClick={() => setSelectedInnov(inv)}
                  className="bg-[#0D1829] border border-[#1E3352] hover:border-blue-500/50 rounded-2xl p-6 flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-blue-500/5 group cursor-pointer"
                >
                  <div className="space-y-3">
                    {/* Header tags */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider rounded-md bg-[#102A43] text-[#19C7D9] border border-[#1E3352]">
                        {inv.domain}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">{inv.project_code}</span>
                    </div>

                    {/* Optional Conceptual Illustration Thumbnail */}
                    {inv.visual_url && (
                      <div className="relative rounded-xl overflow-hidden border border-[#1E3352] bg-[#071426] aspect-[16/9]">
                        <img
                          src={inv.visual_url}
                          alt={`${inv.title} conceptual framework visualization`}
                          className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#071426]/85 backdrop-blur-sm border border-[#1E3352] text-[10px] font-semibold text-[#19C7D9]">
                          Conceptual Framework Visual
                        </div>
                      </div>
                    )}

                    {/* Title */}
                    <h3 className="text-lg font-bold text-white group-hover:text-[#19C7D9] transition-colors font-heading">
                      {inv.title}
                    </h3>

                    {inv.research_domain && (
                      <div className="text-[10px] text-[#19C7D9]/90 font-medium leading-snug">
                        {inv.research_domain}
                      </div>
                    )}

                    {/* Summary */}
                    <p className="text-xs text-gray-300 line-clamp-3 leading-relaxed">
                      {inv.summary}
                    </p>

                    {/* Stage & Verification badges */}
                    <div className="space-y-2 pt-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          {inv.development_stage}
                        </span>
                        <VerificationBadge status={inv.verification_status} />
                      </div>

                      <div className="text-[11px] text-gray-400">
                        {inv.patent_application_no ? (
                          <span className="text-emerald-400 font-medium flex items-center space-x-1">
                            <ShieldCheck className="w-3.5 h-3.5 inline" />
                            <span>
                              {inv.patent_application_no} ({inv.patent_status})
                            </span>
                            {isJournalPublished && (
                              <span className="text-cyan-400 font-bold">· Journal Published</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-gray-500">Unfiled Concept / Formal Filing Pending</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* CTA link */}
                  <div className="pt-5 mt-4 border-t border-[#1E3352]">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedInnov(inv);
                      }}
                      className="w-full flex items-center justify-between text-xs font-semibold text-[#19C7D9] hover:text-white transition-colors"
                    >
                      <span>{t.portfolio.viewDetails}</span>
                      <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Upgraded Expandable Innovation Inspector Modal */}
        <InnovationInspectorModal
          innovation={selectedInnov}
          onClose={() => setSelectedInnov(null)}
          onUpdated={handleUpdatedInnovation}
          onCollaborateClick={() => setSelectedInnov(null)}
        />
      </div>
    </section>
  );
}

