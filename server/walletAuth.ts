import type { RequestHandler } from 'express'
import { storage } from './storage'

// Middleware to verify wallet address
export const isAuthenticated: RequestHandler = async (req, res, next) => {
  try {
    const walletAddress = req.headers['x-wallet-address'] as string
    
    if (!walletAddress) {
      return res.status(401).json({ message: 'Unauthorized - No wallet address provided' })
    }

    // Validate wallet address format (basic Ethereum address validation)
    if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
      return res.status(401).json({ message: 'Unauthorized - Invalid wallet address' })
    }

    // Try to get or create user with wallet address
    let user = await storage.getUserByWalletAddress(walletAddress)
    
    if (!user) {
      // Create new user with wallet address
      user = await storage.createUserWithWallet(walletAddress)
    }

    // Add user info to request
    req.user = user as any
    return next()
  } catch (error) {
    console.error('Auth error:', error)
    return res.status(401).json({ message: 'Unauthorized' })
  }
}

// Optional auth middleware that allows both authenticated and guest users
export const optionalAuth: RequestHandler = async (req, res, next) => {
  try {
    const walletAddress = req.headers['x-wallet-address'] as string
    
    if (walletAddress && /^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
      // Try to get user
      let user = await storage.getUserByWalletAddress(walletAddress)
      
      if (!user) {
        // Create new user with wallet address
        user = await storage.createUserWithWallet(walletAddress)
      }
      
      req.user = user as any
    } else {
      req.user = undefined
    }
    
    next()
  } catch (error) {
    console.error('Optional auth error:', error)
    req.user = undefined
    next()
  }
}

// Helper function to sync wallet user with our database (for backwards compatibility)
export async function syncSupabaseUser(supabaseUser: any) {
  // This function is kept for backwards compatibility but may not be used
  // with wallet authentication
  console.warn('syncSupabaseUser called but wallet auth is being used')
  return null
}

