import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { type User } from "@shared/schema";
import { getAuthToken, clearAuthToken, internalLogin, internalRegister, internalLogout } from "@/lib/internalAuth";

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
  const [isLoading, setIsLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null);
  const token = getAuthToken();
  const currentGuestSession = getGuestSession();

  // Check if user is authenticated on mount
  useEffect(() => {
    if (token) {
      // If we have a token, try to get user data
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    }
  }, [token, queryClient]);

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

  const isGuest = !!currentGuestSession && !token;
  const isAuthenticated = !!token;

  return {
    user: currentUser,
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
