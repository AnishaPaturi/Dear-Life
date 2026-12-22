import { nutritionKey } from '../modules/nutrition/storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from '../lib/supabase';
import { clearAccountLocalData } from '../store/idb';

interface AuthResult {
  ok: boolean;
  message: string;
}

interface AuthContextValue {
  configured: boolean;
  ready: boolean;
  session: Session | null;
  user: User | null;
  accountScope: string;
  isPasswordRecovery: boolean;
  signUp: (name: string, email: string, password: string) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (newPassword: string) => Promise<AuthResult>;
  deleteAccount: () => Promise<AuthResult>;
  clearPasswordRecovery: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!isSupabaseConfigured);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(
    () => typeof window !== 'undefined' && window.location.pathname === '/reset-password',
  );

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setReady(true);
      return;
    }
    let active = true;

    // INITIAL_SESSION is delivered by the subscription, including signed-out startup.

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') setIsPasswordRecovery(false);
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      setSession(nextSession);
      setReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return { ok: false, message: 'Supabase is not configured yet.' };
    if (password.length < 8) return { ok: false, message: 'Password must be at least 8 characters.' };
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl('/'),
        data: { name: name.trim().slice(0, 100) },
      },
    });
    if (error) return { ok: false, message: error.message };
    if (data.session) return { ok: true, message: 'Account created and signed in.' };
    return {
      ok: true,
      message: 'Check your email to verify your account, then sign in.',
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return { ok: false, message: 'Supabase is not configured yet.' };
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Welcome back.' };
  }, []);

  const signOut = useCallback(async (): Promise<AuthResult> => {
    if (!supabase) return { ok: false, message: 'Supabase is not configured.' };
    window.dispatchEvent(new Event('dearlife:before-signout'));
    const { error } = await supabase.auth.signOut({scope:'local'});
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Signed out.' };
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    if (!supabase) return { ok: false, message: 'Supabase is not configured yet.' };
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getAuthRedirectUrl('/reset-password'),
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Password reset link sent. Please check your inbox.' };
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthResult> => {
    if (!supabase) return { ok: false, message: 'Supabase is not configured yet.' };
    if (newPassword.length < 8) return { ok: false, message: 'Password must be at least 8 characters.' };
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, message: error.message };
    await supabase.auth.signOut();
    setIsPasswordRecovery(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/reset-password') {
      window.history.replaceState({}, '', '/');
    }
    return { ok: true, message: 'Password updated. Please sign in with your new password.' };
  }, []);

  const deleteAccount = useCallback(async (): Promise<AuthResult> => {
    if (!supabase || !session?.user) {
      return { ok: false, message: 'No active authenticated account.' };
    }
    const uid = session.user.id;
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      return {
        ok: false,
        message:
          'Account deletion requires running the additive SQL migration (delete_my_account RPC) in Supabase first.',
      };
    }
    await clearAccountLocalData(uid);
    try { localStorage.removeItem(nutritionKey(uid)); }
    catch { console.warn('Unable to remove local nutrition records'); }
    await supabase.auth.signOut();
    return { ok: true, message: 'Your account and saved data have been deleted.' };
  }, [session?.user]);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/reset-password') {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      ready,
      session,
      user: session?.user ?? null,
      accountScope: session?.user?.id ?? 'local-preview',
      isPasswordRecovery,
      signUp,
      signIn,
      signOut,
      sendPasswordReset,
      updatePassword,
      deleteAccount,
      clearPasswordRecovery,
    }),
    [
      ready,
      session,
      isPasswordRecovery,
      signUp,
      signIn,
      signOut,
      sendPasswordReset,
      updatePassword,
      deleteAccount,
      clearPasswordRecovery,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
