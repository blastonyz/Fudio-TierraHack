import { createClient } from '@supabase/supabase-js'
import type { RequestHandler } from 'express'
import { storage } from './storage'

const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
}

// Create Supabase client with service role key for server-side operations
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

// Middleware to verify Supabase JWT token
export const isAuthenticated: RequestHandler = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    const token = authHeader.split(' ')[1]
    const { data, error } = await supabaseAdmin.auth.getUser(token)

    if (error || !data.user) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    // Add user info to request
    req.user = data.user
    return next()
  } catch (error) {
    console.error('Auth error:', error)
    return res.status(401).json({ message: 'Unauthorized' })
  }
}

// Optional auth middleware that allows both authenticated and guest users
export const optionalAuth: RequestHandler = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No auth header, continue as guest
      req.user = undefined
      next()
      return
    }

    const token = authHeader.split(' ')[1]
    if (!token || token === 'null' || token === 'undefined') {
      // No valid token, continue as guest
      req.user = undefined
      next()
      return
    }

    // Verify token async
    supabaseAdmin.auth.getUser(token)
      .then(({ data, error }) => {
        if (error || !data.user) {
          // Invalid token, continue as guest
          req.user = undefined
        } else {
          // Add user info to request if valid
          req.user = data.user
        }
        next()
      })
      .catch((error) => {
        console.error('Optional auth error:', error)
        req.user = undefined
        next()
      })
  } catch (error) {
    console.error('Optional auth sync error:', error)
    // Continue as guest even if there's an error
    req.user = undefined
    next()
  }
}

// Helper function to sync Supabase user with our database
export async function syncSupabaseUser(supabaseUser: any) {
  try {
    return await storage.upsertUser({
      id: supabaseUser.id,
      email: supabaseUser.email,
      firstName: supabaseUser.user_metadata?.first_name || supabaseUser.user_metadata?.name?.split(' ')[0] || null,
      lastName: supabaseUser.user_metadata?.last_name || supabaseUser.user_metadata?.name?.split(' ').slice(1).join(' ') || null,
      profileImageUrl: supabaseUser.user_metadata?.avatar_url || null,
    })
  } catch (error) {
    console.error('Error syncing Supabase user:', error)
    throw error
  }
}