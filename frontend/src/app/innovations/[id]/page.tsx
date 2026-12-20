'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import InnovationDossierContent from '@/components/shared/InnovationDossierContent';
import { bmirApi } from '@/lib/api';
import { Innovation } from '@/types/bmir';
import { ArrowLeft, AlertCircle } from 'lucide-react';

export default function StandaloneInnovationPage() {
  const params = useParams<{ id: string }>();
  const rawId = decodeURIComponent(params?.id || '');
  const [innovation, setInnovation] = useState<Innovation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!rawId) return;
    let active = true;
    setLoading(true);
    setError(null);

    bmirApi
      .getInnovationDetail(rawId)
      .then((data) => {
        if (!active) return;
        setInnovation(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Innovation record not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [rawId]);

  return (
    <div className="flex flex-col min-h-screen bg-[#080F1C] text-white">
      <Header />
      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <Link
              href="/#portfolio"
              className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-[#0D1829] hover:bg-[#102A43] border border-[#1E3352] text-xs font-semibold text-[#19C7D9] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Innovation Portfolio</span>
            </Link>
          </div>

          {loading ? (
            <div className="py-24 text-center bg-[#0D1829] border border-[#1E3352] rounded-3xl space-y-3">
              <div className="w-8 h-8 border-2 border-[#19C7D9] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-gray-400">Loading independent innovation research dossier...</p>
            </div>
          ) : error || !innovation ? (
            <div className="py-20 text-center bg-[#0D1829] border border-[#1E3352] rounded-3xl p-8 space-y-3">
              <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
              <h1 className="text-xl font-bold font-heading text-white">Innovation Record Unavailable</h1>
              <p className="text-xs text-gray-400">{error || 'Requested innovation could not be located.'}</p>
            </div>
          ) : (
            <div className="bg-[#0D1829] border border-[#1E3352] rounded-3xl overflow-hidden shadow-2xl">
              <InnovationDossierContent
                innovation={innovation}
                onUpdated={(updated) => setInnovation(updated)}
                isStandalonePage
              />
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
