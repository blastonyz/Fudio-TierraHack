import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { type User } from "@shared/schema";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { apiRequest } from "@/lib/queryClient";

export interface GuestSession {
  isGuest: true;
  sessionId: string;
  messagesUsed: number;
  maxMessages: 5;
}

interface GuestSessionStatus {
  messagesUsed: number;
  maxMessages: number;
  canUseChat: boolean;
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
  const currentGuestSession = getGuestSession();

  // Listen to Supabase auth changes (con fallback para evitar errores)
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Get initial session
        const { data: { session } } = await supabase.auth.getSession();
        setSupabaseUser(session?.user ?? null);
      } catch (error) {
        console.log('Supabase not configured, using guest mode');
        setSupabaseUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    try {
      // Listen for auth changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, session) => {
          setSupabaseUser(session?.user ?? null);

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
    } catch (error) {
      console.log('Supabase auth listener not available');
      return () => {};
    }
  }, [queryClient]);

  // Fetch user data from our API when authenticated
  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
    enabled: !!supabaseUser,
    retry: false,
  });

  // Fetch guest session status from server when not authenticated
  const { data: guestSessionStatus } = useQuery({
    queryKey: ["/api/guest/session-status", currentGuestSession?.sessionId],
    queryFn: async () => {
      if (!currentGuestSession?.sessionId) return null;
      const response = await fetch(`/api/guest/session-status?sessionId=${currentGuestSession.sessionId}`);
      if (!response.ok) return null;
      return (await response.json()) as GuestSessionStatus;
    },
    enabled: !supabaseUser && !!currentGuestSession?.sessionId,
    retry: false,
  });

  const isAuthenticated = !!supabaseUser;

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Error signing out:', error);
    }
    queryClient.clear();
  };

  const createGuestSession = () => {
    const guestSession: GuestSession = {
      isGuest: true,
      sessionId: 'guest-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      messagesUsed: 0,
      maxMessages: 5,
    };
    setGuestSessionInStorage(guestSession);
    return guestSession;
  };

  const updateGuestSession = (session: GuestSession) => {
    setGuestSessionInStorage(session);
  };

  const isGuest = !isAuthenticated && !!currentGuestSession;
  const canUseChat = isAuthenticated || (guestSessionStatus?.canUseChat ?? false);

  // Merge server state with local session for guest users
  const effectiveGuestSession = currentGuestSession ? {
    ...currentGuestSession,
    messagesUsed: guestSessionStatus?.messagesUsed ?? currentGuestSession.messagesUsed,
    maxMessages: guestSessionStatus?.maxMessages ?? currentGuestSession.maxMessages
  } : null;

  return {
    user,
    supabaseUser,
    isAuthenticated,
    isLoading,
    isGuest,
    guestSession: effectiveGuestSession,
    canUseChat,
    signOut,
    createGuestSession,
    updateGuestSession,
    // Expose server session status for debugging
    guestSessionStatus,
  };
}