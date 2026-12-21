import type { Session, User } from '@supabase/supabase-js';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import { queryClient } from '@/src/lib/queryClient';
import { isSupabaseConfigured, supabase } from '@/src/lib/supabase';
import type { Profile } from '@/src/types/database';

export type ProfileUpdatePatch = Partial<
  Omit<Profile, 'id' | 'created_at' | 'updated_at'>
>;

export interface SignUpResult {
  needsEmailConfirmation: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  profileLoading: boolean;
  profileReady: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  updateProfile: (patch: ProfileUpdatePatch) => Promise<Profile>;
  refreshProfile: () => Promise<Profile | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [resolvedUserId, setResolvedUserId] = useState<string | null>(null);
  const loadedProfileUserIdRef = useRef<string | null>(null);

  const fetchProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    const loadedProfile = (data as Profile | null) ?? null;
    loadedProfileUserIdRef.current = userId;
    setProfile(loadedProfile);
    setResolvedUserId(userId);
    return loadedProfile;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data: { session: currentSession } }) => {
        if (!isMounted) return;
        setSession(currentSession);
        if (currentSession?.user) {
          setProfileLoading(true);
          try {
            await fetchProfile(currentSession.user.id);
          } catch {
            if (isMounted) {
              if (loadedProfileUserIdRef.current !== currentSession.user.id) {
                setProfile(null);
              }
              setResolvedUserId(currentSession.user.id);
            }
          } finally {
            if (isMounted) setProfileLoading(false);
          }
        } else {
          loadedProfileUserIdRef.current = null;
          setProfile(null);
          setResolvedUserId(null);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!isMounted) return;

      if (nextSession?.user) {
        const userId = nextSession.user.id;
        const needsFetch = loadedProfileUserIdRef.current !== userId;
        if (needsFetch) {
          setProfileLoading(true);
        }
        setSession(nextSession);

        try {
          await fetchProfile(userId);
        } catch {
          if (isMounted) {
            if (loadedProfileUserIdRef.current !== userId) {
              setProfile(null);
            }
            setResolvedUserId(userId);
          }
        } finally {
          if (isMounted) {
            setProfileLoading(false);
            setLoading(false);
          }
        }
      } else {
        loadedProfileUserIdRef.current = null;
        setProfile(null);
        setResolvedUserId(null);
        setProfileLoading(false);
        setSession(null);
        queryClient.clear();
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      throw new Error(
        'Configura EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en .env para iniciar sesión.'
      );
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, fullName: string): Promise<SignUpResult> => {
      if (!isSupabaseConfigured) {
        throw new Error(
          'Configura EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en .env para crear una cuenta.'
        );
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });
      if (error) throw error;

      return {
        needsEmailConfirmation: Boolean(data.user && !data.session),
      };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    loadedProfileUserIdRef.current = null;
    setProfile(null);
    setResolvedUserId(null);
    setProfileLoading(false);
    setSession(null);
    queryClient.clear();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured || !session?.user) return null;
    return fetchProfile(session.user.id);
  }, [fetchProfile, session]);

  const updateProfile = useCallback(
    async (patch: ProfileUpdatePatch): Promise<Profile> => {
      if (!isSupabaseConfigured || !session?.user) {
        throw new Error('Debes iniciar sesión para actualizar tu perfil.');
      }

      const { data, error } = await supabase
        .from('profiles')
        .upsert({ id: session.user.id, ...patch }, { onConflict: 'id' })
        .select('*')
        .single();

      if (error) throw error;
      const updated = data as Profile;
      loadedProfileUserIdRef.current = session.user.id;
      setProfile(updated);
      setResolvedUserId(session.user.id);
      return updated;
    },
    [session]
  );

  const profileReady = Boolean(
    session?.user && resolvedUserId === session.user.id && !profileLoading
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        profileLoading,
        profileReady,
        isConfigured: isSupabaseConfigured,
        signIn,
        signUp,
        signOut,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
