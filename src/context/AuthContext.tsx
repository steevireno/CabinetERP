import { createContext, useContext, useEffect, useState, useRef, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Profile, Company } from '../lib/database.types';

const SESSION_TOKEN_KEY = 'erp_session_token';
const SESSION_CHECK_INTERVAL = 30_000;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  company: Company | null;
  loading: boolean;
  profileLoaded: boolean;
  isPlatformAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, firstName: string, lastName: string, companyName: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function generateToken(): string {
  return crypto.randomUUID();
}

async function writeSessionToken(userId: string, token: string): Promise<void> {
  await supabase.from('user_sessions').upsert(
    { user_id: userId, session_token: token, last_seen_at: new Date().toISOString() },
    { onConflict: 'user_id' }
  );
}

async function validateSessionToken(userId: string, token: string): Promise<boolean> {
  const { data } = await supabase
    .from('user_sessions')
    .select('session_token')
    .eq('user_id', userId)
    .maybeSingle();
  return data?.session_token === token;
}

async function clearSessionToken(userId: string): Promise<void> {
  await supabase.from('user_sessions').delete().eq('user_id', userId);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const signingUp = useRef(false);
  const checkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearSessionCheckInterval = () => {
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current);
      checkIntervalRef.current = null;
    }
  };

  const startSessionCheck = (userId: string) => {
    clearSessionCheckInterval();
    checkIntervalRef.current = setInterval(async () => {
      const token = localStorage.getItem(SESSION_TOKEN_KEY);
      if (!token) {
        clearSessionCheckInterval();
        await supabase.auth.signOut();
        return;
      }
      const valid = await validateSessionToken(userId, token);
      if (!valid) {
        clearSessionCheckInterval();
        localStorage.removeItem(SESSION_TOKEN_KEY);
        await supabase.auth.signOut();
      } else {
        await supabase.from('user_sessions').update({ last_seen_at: new Date().toISOString() }).eq('user_id', userId);
      }
    }, SESSION_CHECK_INTERVAL);
  };

  const loadProfileData = async (userId: string) => {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (profileData) {
      setProfile(profileData);
      if (profileData.company_id) {
        const { data: companyData } = await supabase
          .from('companies')
          .select('*')
          .eq('id', profileData.company_id)
          .maybeSingle();
        if (companyData) setCompany(companyData);
      }
      const { data: adminData } = await supabase
        .from('platform_admins')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      setIsPlatformAdmin(!!adminData);
    }

    setProfileLoaded(true);
    return profileData;
  };

  const refreshProfile = async () => {
    if (user) await loadProfileData(user.id);
  };

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const token = localStorage.getItem(SESSION_TOKEN_KEY);
        if (token) {
          const valid = await validateSessionToken(session.user.id, token);
          if (!valid) {
            localStorage.removeItem(SESSION_TOKEN_KEY);
            await supabase.auth.signOut();
            setLoading(false);
            return;
          }
        }
        setSession(session);
        setUser(session.user);
        await loadProfileData(session.user.id);
        if (token) startSessionCheck(session.user.id);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (signingUp.current) return;

      setSession(session);
      setUser(session?.user ?? null);

      if (!session?.user) {
        clearSessionCheckInterval();
        setProfile(null);
        setCompany(null);
        setIsPlatformAdmin(false);
        setProfileLoaded(false);
      } else if (event === 'SIGNED_IN') {
        const userId = session.user.id;
        setTimeout(async () => {
          await loadProfileData(userId);
        }, 0);
      }
    });

    return () => {
      subscription.unsubscribe();
      clearSessionCheckInterval();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error && data.user) {
      const token = generateToken();
      localStorage.setItem(SESSION_TOKEN_KEY, token);
      await writeSessionToken(data.user.id, token);
      startSessionCheck(data.user.id);
    }
    return { error };
  };

  const signUp = async (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    companyName: string
  ) => {
    signingUp.current = true;

    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error || !data.user) return { error: error ?? new Error('Signup failed') };

      let activeSession = data.session;
      if (!activeSession) {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError || !signInData.session) return { error: signInError ?? new Error('Sign in after signup failed') };
        activeSession = signInData.session;
      }

      setSession(activeSession);
      setUser(data.user);

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const resp = await fetch(`${supabaseUrl}/functions/v1/complete-signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeSession.access_token}`,
        },
        body: JSON.stringify({ firstName, lastName, companyName, email }),
      });

      const result = await resp.json();
      if (!resp.ok) {
        const message = result.message ?? result.error ?? 'Profile setup failed';
        await supabase.auth.signOut();
        return { error: new Error(message) };
      }

      const token = generateToken();
      localStorage.setItem(SESSION_TOKEN_KEY, token);
      await writeSessionToken(data.user.id, token);
      startSessionCheck(data.user.id);

      await loadProfileData(data.user.id);

      return { error: null };
    } finally {
      signingUp.current = false;
    }
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error };
  };

  const signOut = async () => {
    clearSessionCheckInterval();
    const currentUser = user;
    localStorage.removeItem(SESSION_TOKEN_KEY);
    if (currentUser) {
      await clearSessionToken(currentUser.id);
    }
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setCompany(null);
    setIsPlatformAdmin(false);
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, company, loading, profileLoaded, isPlatformAdmin, signIn, signUp, signOut, refreshProfile, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
