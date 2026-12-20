'use client';

import React, { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/lib/context';
import { Sparkles, Globe, User, LogOut, Menu, X, Shield, ChevronRight } from 'lucide-react';

export default function Header() {
  const { lang, setLang, t, user, logout, setIsAuthModalOpen, activeView, setActiveView } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const navLinks = [
    { id: 'about', label: t.nav.about, href: '#about' },
    { id: 'portfolio', label: t.nav.portfolio, href: '#portfolio' },
    { id: 'projects', label: t.nav.projects, href: '#projects' },
    { id: 'patents', label: t.nav.patents, href: '#patents' },
    { id: 'domains', label: t.nav.domains, href: '#domains' },
    { id: 'collaboration', label: t.nav.collaboration, href: '#collaboration' },
    { id: 'contact', label: t.nav.contact, href: '#contact' },
  ];

  const handleNavClick = (href: string) => {
    setActiveView('public');
    setMobileMenuOpen(false);
    if (pathname !== '/') {
      router.push(`/${href}`);
      return;
    }
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const enterLab = () => {
    setActiveView('dashboard');
    setMobileMenuOpen(false);
    if (pathname !== '/') {
      router.push('/');
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-[#071426]/95 backdrop-blur-md border-b border-[#1E3352] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <div
          className="flex items-center space-x-3 cursor-pointer group"
          onClick={() => {
            setActiveView('public');
            if (pathname !== '/') {
              router.push('/');
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-[#2878FF] to-[#19C7D9] flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
            <span className="text-xl tracking-wider font-extrabold">B</span>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-base sm:text-lg font-bold tracking-tight text-white font-heading">
                {lang === 'hi' ? 'भारत मल्टीसेक्टर इनोवेशन एंड रिसर्च' : 'Bharat Multisector Innovation & Research'}
              </span>
            </div>
            <div className="text-[11px] text-cyan-400 font-medium tracking-wide hidden sm:block">
              {lang === 'hi' ? 'वैज्ञानिक अन्वेषण एवं बहुविषयक नवाचार पहल' : 'Multidisciplinary Scientific Exploration & Innovation'}
            </div>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center space-x-6 text-sm font-medium text-gray-300">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => handleNavClick(link.href)}
              className="hover:text-white hover:text-[#19C7D9] transition-colors"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Right CTA & Controls */}
        <div className="hidden sm:flex items-center space-x-3">
          {/* Language Switcher */}
          <button
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#102A43] hover:bg-[#1E3352] text-gray-200 border border-[#1E3352] transition-colors"
            title="Toggle English / हिंदी"
          >
            <Globe className="w-3.5 h-3.5 text-[#19C7D9]" />
            <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
          </button>

          {/* AI Lab Access Button - Direct Open Access */}
          <button
            onClick={enterLab}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-gradient-to-r from-[#2878FF] to-[#19C7D9] hover:opacity-95 text-white font-semibold text-xs tracking-wide shadow-md shadow-blue-500/25 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
            <span>{t.hero.enterLab}</span>
          </button>

          {/* Institutional Open Access Badge for Government & Reviewers */}
          <div className="flex items-center space-x-2 pl-2 border-l border-[#1E3352]">
            <button
              onClick={enterLab}
              className="flex items-center space-x-2 text-xs font-semibold text-gray-200 bg-[#102A43] hover:bg-[#1E3352] px-3 py-1.5 rounded-lg border border-[#1E3352]"
              title="Official Institutional Access"
            >
              <Shield className="w-3.5 h-3.5 text-[#19C7D9]" />
              <span className="font-bold">{user?.full_name || 'Binod Pandey'}</span>
              <span className="text-[10px] text-emerald-400 font-semibold">(Verified Founder)</span>
            </button>
          </div>
        </div>

        {/* Mobile menu button */}
        <div className="flex lg:hidden items-center space-x-2">
          <button
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="px-2 py-1 text-xs font-bold rounded bg-[#102A43] text-gray-200 border border-[#1E3352]"
          >
            {lang === 'en' ? 'हि' : 'EN'}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-gray-400 hover:text-white"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#071426] border-b border-[#1E3352] px-4 pt-2 pb-6 space-y-3">
          <div className="grid grid-cols-2 gap-2 pb-3 border-b border-[#1E3352]">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.href)}
                className="text-left text-sm py-2 px-3 rounded hover:bg-[#102A43] text-gray-300"
              >
                {link.label}
              </button>
            ))}
          </div>
          <div className="pt-2 flex flex-col space-y-2">
            <button
              onClick={enterLab}
              className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#2878FF] to-[#19C7D9] text-white font-semibold text-center text-sm shadow"
            >
              {t.hero.enterLab}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

