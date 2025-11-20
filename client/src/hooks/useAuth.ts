import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { type User } from "@shared/schema";
import { useWallet } from "./useWallet";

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
  const currentGuestSession = getGuestSession();
  const wallet = useWallet();

  // Initialize auth state
  useEffect(() => {
    // Check if wallet is connected
    if (wallet.isConnected) {
      setIsLoading(false);
      // Clear guest session when user connects wallet
      localStorage.removeItem('fudio_guest_session');
    } else {
      setIsLoading(false);
    }
  }, [wallet.isConnected]);

  // Fetch user data from our API when wallet is connected
  const { data: user } = useQuery({
    queryKey: ["/api/auth/user", wallet.address],
    enabled: wallet.isConnected && !!wallet.address,
    retry: false,
  });

  const isAuthenticated = wallet.isConnected;

  const signOut = () => {
    wallet.disconnectWallet();
    queryClient.clear();
  };

  const createGuestSession = () => {
    const guestSession: GuestSession = {
      isGuest: true,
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
  const canUseChat = isAuthenticated || (currentGuestSession && currentGuestSession.messagesUsed < currentGuestSession.maxMessages);

  return {
    user,
    walletAddress: wallet.address,
    isAuthenticated,
    isLoading,
    isGuest,
    guestSession: currentGuestSession,
    canUseChat,
    signOut,
    connectWallet: wallet.connectWallet,
    walletError: wallet.error,
    isConnectingWallet: wallet.isConnecting,
    createGuestSession,
    updateGuestSession,
  };
}