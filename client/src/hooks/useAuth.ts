import { useQuery } from "@tanstack/react-query";
import { type User } from "@shared/schema";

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
  const currentGuestSession = getGuestSession();

  const { data: user, isLoading } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
    enabled: !currentGuestSession, // Solo hacer query si no es invitado
    staleTime: 5 * 60 * 1000, // 5 minutos
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const createGuestSession = (): GuestSession => {
    const session: GuestSession = {
      isGuest: true,
      messagesUsed: 0,
      maxMessages: 5,
    };
    setGuestSessionInStorage(session);
    // Recargar página para actualizar el estado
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

  const isGuest = !!currentGuestSession && !user;

  return {
    user,
    isLoading: !currentGuestSession && isLoading,
    isAuthenticated: !!user,
    isGuest,
    guestSession: currentGuestSession,
    createGuestSession,
    updateGuestSession,
    clearGuestSession,
  };
}
