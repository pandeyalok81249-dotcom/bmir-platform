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
  setUser: (u: User | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
  confirmLogout: () => Promise<void>;
  logoutModalOpen: boolean;
  setLogoutModalOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  activeView: string;
  setActiveView: (view: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('en');
  const [theme, setThemeState] = useState<'dark' | 'light'>('dark');
  const [user, setUserState] = useState<User | null>(null);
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

    // Check saved auth user
    const savedUser = localStorage.getItem('bmir_user');
    if (savedUser) {
      try {
        setUserState(JSON.parse(savedUser));
      } catch {}
    }

    // Validate with /auth/me
    bmirApi.getMe().then((me) => {
      if (me) {
        setUserState(me);
        localStorage.setItem('bmir_user', JSON.stringify(me));
      }
    });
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
      localStorage.setItem('bmir_user', JSON.stringify(me));
    }
  };

  const setUser = (newUser: User | null) => {
    setUserState(newUser);
    if (newUser) {
      localStorage.setItem('bmir_user', JSON.stringify(newUser));
    } else {
      localStorage.removeItem('bmir_user');
      localStorage.removeItem('bmir_access_token');
    }
  };

  const logout = () => {
    setLogoutModalOpen(true);
  };

  const confirmLogout = async () => {
    await bmirApi.serverLogout();
    setUser(null);
    setLogoutModalOpen(false);
    setActiveView('public');
  };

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
        setUser,
        refreshUser,
        logout,
        confirmLogout,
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

