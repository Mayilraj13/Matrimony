import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;
    let subscription;

    async function initializeAuth() {
      try {
        const { supabase } = await import('../services/supabase.js');
        if (!active) return;
        if (!supabase) {
          setLoading(false);
          return;
        }

        const { data: sessionData, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!active) return;
        setSession(sessionData.session);
        setLoading(false);

        const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          setSession(nextSession);
          setLoading(false);
        });
        subscription = data.subscription;
      } catch (error) {
        if (!active) return;
        console.error('Unable to initialize authentication', error);
        setAuthError('Authentication could not be initialized. Check your Supabase configuration and try again.');
        setLoading(false);
      }
    }

    initializeAuth();
    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const value = {
    session,
    user: session?.user ?? null,
    loading,
    authError,
    signOut: async () => {
      const { supabase } = await import('../services/supabase.js');
      return supabase?.auth.signOut();
    }
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
