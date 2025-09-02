import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { type User } from "@shared/schema";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { getAuthToken, clearAuthToken, internalLogin, internalRegister, internalLogout } from "@/lib/internalAuth";
import { supabase } from "@/lib/supabase";

export interface GuestSession {
  isGuest: true;
  messagesUsed: number;
  maxMessages: 5;
}

// Guest session helpers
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
  const [isLoading, setIsLoading] = useState(true);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null);
  const token = getAuthToken();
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

        // Clear guest session when user logs in with Supabase
        if (event === 'SIGNED_IN' && session?.user) {
          localStorage.removeItem('fudio_guest_session');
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

  // Check if user is authenticated on mount (internal system)
  useEffect(() => {
    if (token && !supabaseUser) {
      // If we have a token but no Supabase user, try to get user data
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    }
  }, [token, supabaseUser, queryClient]);

  // Auth methods for internal system
  const signIn = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const response = await internalLogin(email, password);
      setCurrentUser(response.user);
      queryClient.invalidateQueries();
      return { error: null };
    } catch (error: any) {
      return { error: { message: error.message } };
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const response = await internalRegister(email, password);
      setCurrentUser(response.user);
      queryClient.invalidateQueries();
      return { error: null };
    } catch (error: any) {
      return { error: { message: error.message } };
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    internalLogout();
    setCurrentUser(null);
    queryClient.clear();
    return { error: null };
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

  const isGuest = !!currentGuestSession && !token && !supabaseUser;
  const isAuthenticated = !!token || !!supabaseUser;

  return {
    user: supabaseUser || currentUser,
    supabaseUser,
    isLoading,
    isAuthenticated,
    isGuest,
    guestSession: currentGuestSession,
    // Auth methods
    signIn,
    signUp,
    signOut,
    // Guest methods
    createGuestSession,
    updateGuestSession,
    clearGuestSession,
  };
}
