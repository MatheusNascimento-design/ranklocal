import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Business, Profile } from '../types/database';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { loadDemoState, resetDemoState, saveDemoState } from '../lib/demoStore';

const DEMO_SESSION_KEY = 'ranklocal_demo_active';

interface AuthUser {
  id: string;
  email: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: Profile | null;
  business: Business | null;
  loading: boolean;
  isDemoMode: boolean;
  isSupabaseReady: boolean;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithPassword: (email: string, password: string, fullName: string) => Promise<void>;
  signInWithMagicLink: (email: string) => Promise<void>;
  enterDemoMode: () => void;
  resetDemo: () => void;
  signOut: () => Promise<void>;
  setBusinessState: (business: Business) => void;
  refreshBusiness: () => Promise<void>;
  toggleDemoAdmin: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const loadSupabaseAccount = useCallback(async (uid: string, email: string) => {
    if (!supabase) return;
    setUser({ id: uid, email });

    const [{ data: profileData }, { data: bizData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', uid)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);

    setProfile(
      (profileData as Profile | null) ?? {
        id: uid,
        full_name: email.split('@')[0],
        is_admin: false,
        created_at: new Date().toISOString(),
      }
    );
    setBusiness((bizData as Business | null) ?? null);
  }, []);

  const hydrateDemoSession = useCallback(() => {
    const state = loadDemoState();
    setIsDemoMode(true);
    setUser({ id: state.profile.id, email: 'demo@ranklocal.app' });
    setProfile(state.profile);
    setBusiness(state.business);
    localStorage.setItem(DEMO_SESSION_KEY, '1');
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      const demoFlag = localStorage.getItem(DEMO_SESSION_KEY) === '1';

      if (demoFlag) {
        if (active) {
          hydrateDemoSession();
          setLoading(false);
        }
        return;
      }

      if (!supabase) {
        if (active) setLoading(false);
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (active && session?.user) {
        await loadSupabaseAccount(session.user.id, session.user.email ?? '');
      }

      if (active) setLoading(false);
    }

    init();

    if (!supabase) return () => { active = false; };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (localStorage.getItem(DEMO_SESSION_KEY) === '1') return;
      if (session?.user) {
        loadSupabaseAccount(session.user.id, session.user.email ?? '').finally(() =>
          setLoading(false)
        );
      } else {
        setUser(null);
        setProfile(null);
        setBusiness(null);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [hydrateDemoSession, loadSupabaseAccount]);

  const signInWithPassword = async (email: string, password: string) => {
    if (!supabase) {
      throw new Error('Supabase não configurado neste ambiente. Use o Modo Demo para testar.');
    }
    localStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  };

  const signUpWithPassword = async (email: string, password: string, fullName: string) => {
    if (!supabase) {
      throw new Error('Supabase não configurado neste ambiente. Use o Modo Demo para testar.');
    }
    localStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName.trim() },
      },
    });
    if (error) throw new Error(error.message);
  };

  const signInWithMagicLink = async (email: string) => {
    if (!supabase) {
      throw new Error('Supabase não configurado neste ambiente. Use o Modo Demo para testar.');
    }
    localStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) throw new Error(error.message);
  };

  const enterDemoMode = () => {
    hydrateDemoSession();
    setLoading(false);
  };

  const resetDemo = () => {
    const fresh = resetDemoState();
    setProfile(fresh.profile);
    setBusiness(fresh.business);
  };

  const signOut = async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    setUser(null);
    setProfile(null);
    setBusiness(null);
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  const setBusinessState = (next: Business) => {
    setBusiness(next);
  };

  const refreshBusiness = async () => {
    if (isDemoMode) {
      const state = loadDemoState();
      setBusiness(state.business);
      return;
    }
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('businesses')
      .select('*')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    setBusiness((data as Business | null) ?? null);
  };

  const toggleDemoAdmin = () => {
    if (!isDemoMode) return;
    const state = loadDemoState();
    state.profile.is_admin = !state.profile.is_admin;
    saveDemoState(state);
    setProfile({ ...state.profile });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        business,
        loading,
        isDemoMode,
        isSupabaseReady: isSupabaseConfigured,
        signInWithPassword,
        signUpWithPassword,
        signInWithMagicLink,
        enterDemoMode,
        resetDemo,
        signOut,
        setBusinessState,
        refreshBusiness,
        toggleDemoAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return ctx;
}
