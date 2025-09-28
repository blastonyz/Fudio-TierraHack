# Fudio - AI Recipe Assistant

## Overview

Fudio is a modern AI-powered recipe discovery platform that allows users to find recipes through natural conversation or by uploading photos of ingredients. Built as a mobile-first web application, it leverages AI to provide personalized recipe recommendations from a curated catalog. Users can save recipes, create collections, generate weekly menus, and manage their cooking preferences through an intuitive interface.

The application follows an MVP approach focused on core recipe discovery features, with premium capabilities like automatic shopping lists and advanced menu planning reserved for future development.

## User Preferences

Preferred communication style: Simple, everyday language.
Authentication: Simplified to Google OAuth only via Supabase (removed internal email/password system for simplicity).

## System Architecture

### Frontend Architecture
The client uses React with TypeScript in a single-page application (SPA) architecture. The UI is built with shadcn/ui components and Tailwind CSS for consistent styling with a mobile-first responsive design. The application uses Wouter for lightweight client-side routing and TanStack Query for state management and API caching. The design follows a component-based architecture with reusable UI elements and custom hooks for authentication and data fetching.

### Backend Architecture
The server is built with Express.js and TypeScript, following a RESTful API design pattern. The architecture separates concerns with dedicated modules for authentication (Replit Auth with Passport), database operations (storage layer), and external AI integrations. The application uses a modular route structure with middleware for authentication, request logging, and error handling.

### Database Design
The system uses PostgreSQL as the primary database with Drizzle ORM for type-safe database operations. The schema includes users, recipes, collections, saved recipes, and search history tables. Sessions are stored in the database for authentication persistence. The recipe catalog includes comprehensive metadata like ingredients, cooking time, difficulty, creator information, and external video links.

### AI Integration Strategy
The application integrates with two AI services: Google Gemini API for image analysis and ingredient detection, and OpenAI GPT API for recipe matching and recommendations. The AI workflow processes user queries (text or images), filters the local recipe catalog, and uses AI to rank and personalize results. The system implements intelligent caching and fallback strategies to optimize performance and costs.

### Authentication System
Authentication is handled exclusively through Google OAuth via Supabase. The system automatically synchronizes Google OAuth users with the local database for data persistence. User sessions are managed by Supabase with automatic token refresh. The system supports both authenticated users (unlimited features) and guest mode (5 messages maximum). Includes proper CORS handling, secure cookies, and role-based access patterns for premium features.

### Mobile-First Design
The frontend is optimized for mobile devices with a maximum width container, touch-friendly interfaces, and responsive navigation. The application uses a bottom navigation pattern common in mobile apps and implements proper image handling for photo uploads with file size and type validation.

## External Dependencies

### Core Infrastructure
- **Neon Database**: PostgreSQL hosting service for primary data storage
- **Replit Authentication**: OAuth provider for user authentication and session management
- **Vite**: Build tool and development server for the frontend application

### AI and ML Services
- **Google Gemini API**: Computer vision service for ingredient detection from uploaded images
- **OpenAI GPT API**: Natural language processing for recipe matching, ranking, and conversational responses

### UI and Development Tools
- **shadcn/ui**: Component library built on Radix UI primitives for accessible, customizable components
- **Tailwind CSS**: Utility-first CSS framework for responsive styling and design system
- **Radix UI**: Low-level UI primitives for building high-quality, accessible design systems

### Data and State Management
- **TanStack Query**: Data fetching, caching, and synchronization library for managing server state
- **Drizzle ORM**: TypeScript ORM for type-safe database operations and migrations

### File Processing
- **Multer**: Node.js middleware for handling multipart/form-data, primarily used for image uploads with size and type restrictions

### Development and Build Tools
- **TypeScript**: Static type checking across the entire application stack
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing tool with Autoprefixer for browser compatibility

## Recent Performance Optimizations

### September 28, 2025 - Complete Database Search Optimization

**Maximum Coverage Search Implementation**
- **Removed artificial search limits - now searches 100% of the database (all 201 recipes)**
- Eliminated the previous 80% limit to ensure no relevant recipes are missed
- Backend efficiently processes all recipes and returns the best 8 candidates
- Maintained robust error handling with fallback mechanisms for stable operation
- **Result**: Complete recipe catalog coverage for optimal recipe discovery

**Technical Implementation**
- Removed `calculateSmartLimit()` function and dynamic limits from `server/routes.ts`
- Database searches now process entire recipe catalog without artificial restrictions
- PostgreSQL efficiently handles the full dataset (201 recipes) with minimal performance impact
- Graceful error handling with sensible fallbacks to maintain service availability
- Verified improvement: Now searches all 201 recipes instead of limited subset

### September 28, 2025 - Authentication Simplification & Search Counter Fix

**Guest Session Removal & Auth-Only Implementation**
- **Removed all guest session functionality - now supports only authenticated users via Supabase**
- Eliminated localStorage guest session management and simplified authentication flow
- Fixed search counter that was showing "0/10" and not updating after searches
- Resolved React hooks violations and JavaScript errors that were breaking the frontend
- **Result**: Streamlined authentication experience with reliable search counter functionality

**Technical Implementation**
- Cleaned up `client/src/hooks/useAuth.ts` - removed guest session logic, Supabase-only authentication
- Updated `client/src/pages/chat.tsx` - removed guest fallbacks, authenticated-only chat history loading
- Modified `server/routes.ts` - changed from `optionalSupabaseAuth` to `requireSupabaseAuth` across endpoints
- Simplified `server/storage.ts` - removed guest session methods, userId-only chat operations
- Fixed `upsertUser()` function to prevent foreign key constraint violations by preserving existing user IDs
- Updated database interface to reflect authenticated-only design patterns
- Verified endpoints respond with 200/304 instead of 401 authentication errors