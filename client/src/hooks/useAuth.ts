import { useQuery } from "@tanstack/react-query";
import { type User } from "@shared/schema";

export interface GuestSession {
  isGuest: true;
  messagesUsed: number;
  maxMessages: 5;
}

export function useAuth() {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  // Gestión de sesión de invitado en localStorage
  const getGuestSession = (): GuestSession | null => {
    const stored = localStorage.getItem('fudio_guest_session');
    if (stored) {
      return JSON.parse(stored);
    }
    return null;
  };

  const createGuestSession = (): GuestSession => {
    const session: GuestSession = {
      isGuest: true,
      messagesUsed: 0,
      maxMessages: 5,
    };
    localStorage.setItem('fudio_guest_session', JSON.stringify(session));
    return session;
  };

  const updateGuestSession = (messagesUsed: number) => {
    const session = getGuestSession();
    if (session) {
      session.messagesUsed = messagesUsed;
      localStorage.setItem('fudio_guest_session', JSON.stringify(session));
    }
  };

  const guestSession = getGuestSession();
  const isGuest = !user && !isLoading && !!guestSession;

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isGuest,
    guestSession,
    createGuestSession,
    updateGuestSession,
  };
}
