'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Language, translations } from './translations';
import { User } from '@/types/bmir';
import { bmirApi } from './api';

interface AppContextType {
  lang: Language;
  setLang: (l: Language) => void;
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  toggleTheme: () => void;
  t: typeof translations.en;
  user: User | null;
  isAuthenticated: boolean;
  isAdminAuthenticated: boolean;
  setUser: (u: User | null, authenticated?: boolean) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
  confirmLogout: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  logoutModalOpen: boolean;
  setLogoutModalOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  activeView: string;
  setActiveView: (view: string) => void;
}

const DEFAULT_OFFICIAL_FOUNDER: User = {
  id: 'binod-pandey-founder',
  email: 'binod.pandey@bmirresearch.in',
  full_name: 'Binod Pandey',
  role: 'founder',
  designation: 'Founder & Independent Inventor',
  organization: 'Bharat Multisector Innovation & Research',
  bio: 'Independent inventor and founder of Bharat Multisector Innovation & Research. Leading multidisciplinary engineering investigations across smart agriculture, clean hydrogen containment, and community acoustic diagnostic instruments.',
  phone: '+91 8340 328914',
  research_interests: 'Smart Farming Automation, Composite Hydrogen Storage, Acoustic Medical Biomarkers, Wetland Mechatronics',
  email_verified: true,
  mfa_enabled: false,
};

const ADMIN_EDIT_ROLES = new Set(['super_admin', 'founder', 'research_admin']);

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('en');
  const [theme, setThemeState] = useState<'dark' | 'light'>('dark');
  const [user, setUserState] = useState<User | null>(DEFAULT_OFFICIAL_FOUNDER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [activeView, setActiveView] = useState<string>('public'); // 'public' | 'dashboard' | 'assistant' | 'multimodel' etc.

  useEffect(() => {
    // Check saved theme
    const savedTheme = localStorage.getItem('bmir_theme') as 'dark' | 'light';
    if (savedTheme === 'light' || savedTheme === 'dark') {
      setThemeState(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    }

    // Check saved language
    const savedLang = localStorage.getItem('bmir_lang') as Language;
    if (savedLang === 'en' || savedLang === 'hi') {
      setLangState(savedLang);
    }

    // Check saved auth user & validate real backend JWT token
    const token = localStorage.getItem('bmir_access_token');
    const savedUser = localStorage.getItem('bmir_user');
    if (token && savedUser) {
      try {
        setUserState(JSON.parse(savedUser));
        setIsAuthenticated(true);
      } catch {}
    }

    if (token) {
      bmirApi.getMe().then((me) => {
        if (me) {
          setUserState(me);
          setIsAuthenticated(true);
          localStorage.setItem('bmir_user', JSON.stringify(me));
        } else {
          // Token expired or invalid: fall back cleanly to open public viewer state
          localStorage.removeItem('bmir_access_token');
          localStorage.removeItem('bmir_user');
          setIsAuthenticated(false);
          setUserState(DEFAULT_OFFICIAL_FOUNDER);
        }
      });
    }
  }, []);

  const setTheme = (newTheme: 'dark' | 'light') => {
    setThemeState(newTheme);
    localStorage.setItem('bmir_theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem('bmir_lang', newLang);
  };

  const refreshUser = async () => {
    const me = await bmirApi.getMe();
    if (me) {
      setUserState(me);
      setIsAuthenticated(true);
      localStorage.setItem('bmir_user', JSON.stringify(me));
    }
  };

  const setUser = (newUser: User | null, authenticated?: boolean) => {
    if (newUser) {
      setUserState(newUser);
      localStorage.setItem('bmir_user', JSON.stringify(newUser));
      if (authenticated !== undefined) {
        setIsAuthenticated(authenticated);
      } else if (typeof window !== 'undefined' && localStorage.getItem('bmir_access_token')) {
        setIsAuthenticated(true);
      }
    } else {
      setUserState(DEFAULT_OFFICIAL_FOUNDER);
      setIsAuthenticated(false);
      localStorage.removeItem('bmir_user');
      localStorage.removeItem('bmir_access_token');
    }
  };

  const signOutAdmin = async () => {
    await bmirApi.serverLogout();
    setIsAuthenticated(false);
    setUserState(DEFAULT_OFFICIAL_FOUNDER);
    setLogoutModalOpen(false);
  };

  const logout = () => {
    if (isAuthenticated) {
      setLogoutModalOpen(true);
    } else {
      setActiveView('public');
    }
  };

  const confirmLogout = async () => {
    await signOutAdmin();
    setActiveView('public');
  };

  const isAdminAuthenticated = Boolean(
    isAuthenticated && user?.role && ADMIN_EDIT_ROLES.has(user.role)
  );

  const t = translations[lang];

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        theme,
        setTheme,
        toggleTheme,
        t,
        user,
        isAuthenticated,
        isAdminAuthenticated,
        setUser,
        refreshUser,
        logout,
        confirmLogout,
        signOutAdmin,
        logoutModalOpen,
        setLogoutModalOpen,
        isAuthModalOpen,
        setIsAuthModalOpen,
        activeView,
        setActiveView,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

