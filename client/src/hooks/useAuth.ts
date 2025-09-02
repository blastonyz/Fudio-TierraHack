import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { type User } from "@shared/schema";
import type { User as SupabaseUser } from "@supabase/supabase-js";

export interface GuestSession {
  isGuest: true;
  messagesUsed: number;
  maxMessages: 5;
}

// Funciones helper fuera del hook
const getGuestSession = (): GuestSession | null => {
  try {
    const stored = localStorage.getItem('fudio_guest_session');
    return stored ? JSON.parse(stored) : null;
  } catch (e) {
    localStorage.removeItem('fudio_guest_session');
    return null;
  }
};

const setGuestSessionInStorage = (session: GuestSession) => {
  localStorage.setItem('fudio_guest_session', JSON.stringify(session));
};

export function useAuth() {
  const queryClient = useQueryClient();
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const currentGuestSession = getGuestSession();

  // Listen to Supabase auth changes
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSupabaseUser(session?.user ?? null);
      setIsLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSupabaseUser(session?.user ?? null);
        setIsLoading(false);

        // Clear guest session when user logs in
        if (event === 'SIGNED_IN' && session?.user) {
          localStorage.removeItem('fudio_guest_session');
          // Invalidate queries to refetch user data
          queryClient.invalidateQueries();
        }

        // Clear user data when user logs out
        if (event === 'SIGNED_OUT') {
          queryClient.clear();
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [queryClient]);

  // Fetch user data from our database
  const { data: user, isLoading: isUserLoading } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
    enabled: !!supabaseUser && !currentGuestSession,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });

  // Auth methods
  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string, metadata?: { firstName?: string; lastName?: string }) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata || {}
      }
    });
    return { error };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`
      }
    });
    return { error };
  };

  // Guest session methods
  const createGuestSession = (): GuestSession => {
    const session: GuestSession = {
      isGuest: true,
      messagesUsed: 0,
      maxMessages: 5,
    };
    setGuestSessionInStorage(session);
    window.location.reload();
    return session;
  };

  const updateGuestSession = (messagesUsed: number) => {
    const session = getGuestSession();
    if (session) {
      const updatedSession = { ...session, messagesUsed };
      setGuestSessionInStorage(updatedSession);
    }
  };

  const clearGuestSession = () => {
    localStorage.removeItem('fudio_guest_session');
    window.location.reload();
  };

  const isGuest = !!currentGuestSession && !supabaseUser;
  const isAuthenticated = !!supabaseUser && !!user;
  const authLoading = isLoading || (!!supabaseUser && isUserLoading);

  return {
    user,
    supabaseUser,
    isLoading: authLoading,
    isAuthenticated,
    isGuest,
    guestSession: currentGuestSession,
    // Auth methods
    signIn,
    signUp,
    signOut,
    signInWithGoogle,
    // Guest methods
    createGuestSession,
    updateGuestSession,
    clearGuestSession,
  };
}
