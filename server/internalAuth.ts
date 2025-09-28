import type { RequestHandler } from 'express';
import { storage } from './storage';
import jwt from 'jsonwebtoken';

// Simple JWT secret - in production this should be in environment variables
const JWT_SECRET = process.env.JWT_SECRET || 'fudio_dev_secret_2025';

// Simple password hashing (in production, use bcrypt)
function hashPassword(password: string): string {
  // Simple hash for development - in production use bcrypt
  return Buffer.from(password).toString('base64');
}

function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

// Generate JWT token
function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

// Verify JWT token
function verifyToken(token: string): { userId: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    return decoded;
  } catch {
    return null;
  }
}

// Internal auth middleware
export const internalAuth: RequestHandler = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const user = await storage.getUser(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    return res.status(401).json({ message: 'Unauthorized' });
  }
};

// Optional auth for guest access
export const optionalInternalAuth: RequestHandler = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = undefined;
      return next();
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    
    if (decoded) {
      const user = await storage.getUser(decoded.userId);
      req.user = user;
    } else {
      req.user = undefined;
    }
    
    next();
  } catch (error) {
    console.error('Optional auth error:', error);
    req.user = undefined;
    next();
  }
};

// Hybrid auth middleware - works with both Supabase and internal auth
export const hybridAuth: RequestHandler = async (req, res, next) => {
  try {
    // First check for Supabase auth in custom header
    const supabaseUserId = req.headers['x-supabase-user-id'];
    const supabaseEmail = req.headers['x-supabase-user-email'];
    
    if (supabaseUserId && supabaseEmail) {
      // Check if user exists in local database (by ID or email)
      let user = await storage.getUser(supabaseUserId as string);
      
      if (!user) {
        // Check if user exists by email
        user = await storage.getUserByEmail(supabaseEmail as string);
        
        if (user) {
          // User exists with different ID, no need to update ID (keep the existing one)
          console.log('Found existing user by email:', supabaseEmail, 'with ID:', user.id);
        } else {
          // Create new user in local database
          console.log('Creating new user from Supabase auth:', supabaseUserId);
          user = await storage.upsertUser({
            id: supabaseUserId as string,
            email: supabaseEmail as string,
          });
        }
      }
      
      req.user = user;
      return next();
    }

    // Fallback to internal auth
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const user = await storage.getUser(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = { ...user, authType: 'internal' };
    next();
  } catch (error) {
    console.error('Hybrid auth error:', error);
    return res.status(401).json({ message: 'Unauthorized' });
  }
};

// Simple Supabase auth middleware (optional)
export const optionalSupabaseAuth: RequestHandler = async (req, res, next) => {
  try {
    const supabaseUserId = req.headers['x-supabase-user-id'];
    const supabaseEmail = req.headers['x-supabase-user-email'];
    
    if (supabaseUserId && supabaseEmail) {
      // Check if user exists in local database (by ID or email)
      let user = await storage.getUser(supabaseUserId as string);
      
      if (!user) {
        // Check if user exists by email
        user = await storage.getUserByEmail(supabaseEmail as string);
        
        if (user) {
          // User exists with different ID, no need to update ID (keep the existing one)
          console.log('Found existing user by email:', supabaseEmail, 'with ID:', user.id);
        } else {
          // Create new user in local database
          console.log('Creating new user from Supabase auth:', supabaseUserId);
          user = await storage.upsertUser({
            id: supabaseUserId as string,
            email: supabaseEmail as string,
          });
        }
      }
      
      req.user = user;
    }
    
    // Continue regardless of auth status
    next();
  } catch (error) {
    console.error('Supabase auth error:', error);
    req.user = undefined;
    next();
  }
};

// Required Supabase auth middleware
export const requireSupabaseAuth: RequestHandler = async (req, res, next) => {
  try {
    const supabaseUserId = req.headers['x-supabase-user-id'];
    const supabaseEmail = req.headers['x-supabase-user-email'];
    
    if (!supabaseUserId || !supabaseEmail) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Check if user exists in local database (by ID or email)
    let user = await storage.getUser(supabaseUserId as string);
    
    if (!user) {
      // Check if user exists by email
      user = await storage.getUserByEmail(supabaseEmail as string);
      
      if (user) {
        // User exists with different ID, no need to update ID (keep the existing one)
        console.log('Found existing user by email:', supabaseEmail, 'with ID:', user.id);
      } else {
        // Create new user in local database
        console.log('Creating new user from Supabase auth:', supabaseUserId);
        user = await storage.upsertUser({
          id: supabaseUserId as string,
          email: supabaseEmail as string,
        });
      }
    }
    
    req.user = user;
    next();
  } catch (error) {
    console.error('Required Supabase auth error:', error);
    return res.status(401).json({ message: 'Unauthorized' });
  }
};


// Auth helper functions
export const authHelpers = {
  hashPassword,
  verifyPassword,
  generateToken,
  verifyToken,
};