import { useState, useEffect } from 'react';

declare global {
  interface Window {
    ethereum?: any;
  }
}

export interface WalletState {
  address: string | null;
  isConnecting: boolean;
  error: string | null;
}

export function useWallet() {
  const [walletState, setWalletState] = useState<WalletState>({
    address: null,
    isConnecting: false,
    error: null,
  });

  // Check if MetaMask is installed
  const hasWallet = typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';

  // Check for existing connection on mount
  useEffect(() => {
    if (hasWallet) {
      // Check if already connected
      window.ethereum.request({ method: 'eth_accounts' })
        .then((accounts: string[]) => {
          if (accounts.length > 0) {
            setWalletState({
              address: accounts[0],
              isConnecting: false,
              error: null,
            });
          }
        })
        .catch((error: any) => {
          console.error('Error checking wallet connection:', error);
        });

      // Listen for account changes
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length > 0) {
          setWalletState({
            address: accounts[0],
            isConnecting: false,
            error: null,
          });
        } else {
          setWalletState({
            address: null,
            isConnecting: false,
            error: null,
          });
        }
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);

      return () => {
        if (window.ethereum.removeListener) {
          window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        }
      };
    }
  }, [hasWallet]);

  const connectWallet = async () => {
    if (!hasWallet) {
      setWalletState({
        address: null,
        isConnecting: false,
        error: 'Por favor instala MetaMask para continuar',
      });
      return { address: null, error: 'MetaMask not installed' };
    }

    setWalletState({
      address: null,
      isConnecting: true,
      error: null,
    });

    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (accounts.length > 0) {
        setWalletState({
          address: accounts[0],
          isConnecting: false,
          error: null,
        });
        return { address: accounts[0], error: null };
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Error al conectar la wallet';
      setWalletState({
        address: null,
        isConnecting: false,
        error: errorMessage,
      });
      return { address: null, error: errorMessage };
    }

    return { address: null, error: 'No accounts found' };
  };

  const disconnectWallet = () => {
    setWalletState({
      address: null,
      isConnecting: false,
      error: null,
    });
  };

  return {
    address: walletState.address,
    isConnecting: walletState.isConnecting,
    error: walletState.error,
    hasWallet,
    connectWallet,
    disconnectWallet,
    isConnected: !!walletState.address,
  };
}

