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

### September 30, 2025 - Search Filter Optimization

**Fixed Restrictive Ingredient Filtering**
- **Resolved issue where authenticated users only saw 2 recipes for any search query**
- Root cause: `storage.getRecipes()` was filtering by ingredients array only (too restrictive)
- Only 2 recipes had "pasta" in ingredients array, but 14 had "pasta" in title/description/tags
- **Solution**: Removed ingredient filtering from database layer, centralized all filtering in routes.ts
- Routes.ts already performs comprehensive filtering across ingredients, title, description, tags, and categorizedTags
- **Result**: Authenticated and guest users now see same number of results (8+ recipes per search)

**Technical Implementation**
- Removed ingredient filters from `searchFilters` passed to `storage.getRecipes()` 
- Database now returns all active recipes matching time/difficulty/tag filters only
- Application-layer filtering in routes.ts handles flexible ingredient matching
- Maintains separation: DB handles basic filters, app layer handles intelligent matching
- Verified: Both guest and authenticated users get 8+ results for "pasta", "que rico", etc.

### October 13, 2025 - Collection Management & Mobile Experience Improvements

**Collection Deletion Feature**
- **Implemented complete collection deletion functionality with user safety measures**
- Added delete button to collection view (hidden for virtual "saved" collection)
- Confirmation dialog prevents accidental deletions
- Backend validates user ownership before allowing deletion
- Cascading deletion: removes all collection recipes before deleting collection
- **Result**: Users can safely delete their own collections with proper confirmation

**Error Handling Improvements**
- **Fixed error handling in collection creation and deletion mutations**
- Corrected parsing of API errors from apiRequest format ("STATUS: JSON_TEXT")
- Premium requirement errors now display correctly to users
- Actual error messages shown instead of generic fallbacks
- Robust error extraction with fallback handling for malformed responses
- **Result**: Users see accurate, helpful error messages when operations fail

**Instagram Deep Linking for Mobile (PWA Optimization)**
- **Fixed Instagram video deep links to open natively on mobile devices and PWAs**
- Implemented comprehensive platform detection covering:
  - Standard mobile devices (iPhone, Android)
  - iPadOS 13+ (detects via maxTouchPoints + Macintosh UA)
  - Installed PWAs on iOS and Android (multiple detection methods)
- Mobile/PWA behavior: Uses window.location.href to trigger native Instagram app
- Desktop behavior: Uses window.open() to preserve multi-tab workflow
- **Result**: Videos now open directly in Instagram app on mobile, improving user experience

**Technical Implementation**
- Collections: Backend deleteCollection() with cascading deletes, DELETE endpoint with ownership validation, AlertDialog confirmation
- Error handling: Try-catch with regex parsing to extract JSON from apiRequest error format
- Deep linking: Platform-aware navigation with navigator.userAgent, maxTouchPoints, display-mode media query, and navigator.standalone checks
- Security: User can only delete their own collections, virtual collections protected

### October 14, 2025 - Welcome Dialog & PWA Install Button Improvements

**Welcome Dialog for New Users**
- **Implemented welcome dialog that shows once per new authenticated user**
- Message: "¡Bienvenido a Fudio! 🎉" with clarification "Estás en la versión beta (versión de prueba) de Fudio"
- Encourages users to share recommendations and questions
- Per-user tracking: localStorage key scoped to user ID (`fudio_welcome_shown_${userId}`)
- Dialog only persists flag when user clicks "Continuar" (not on page load)
- **Result**: Each new user sees welcome message once, with clear beta version explanation

**PWA Install Button Redesign**
- **Redesigned install button to be subtle and brand-aligned**
- Changed from large blue-purple gradient to small outline button
- Uses brand colors: orange-700 text with orange-200 border
- WCAG AA compliant: orange-700 provides ~4.8:1 contrast ratio on white background
- Text shortened from "Instalar Ahora" to "Instalar" for brevity
- Smaller icon (3.5px) and button size (sm variant)
- Proper dark mode support: orange-300 text with orange-800 border
- **Result**: Subtle, accessible install button that matches brand aesthetic

**Technical Implementation**
- Welcome dialog: User-scoped localStorage tracking, deferred flag persistence until dialog dismissal
- Install button: Outline variant with WCAG AA compliant colors (orange-700/600), dark mode theming
- Accessibility: Meets WCAG AA contrast requirements in both light and dark modes
- Mobile-first: Both components optimized for touch interfaces and small screens

### October 15, 2025 - Logout Flow Improvement

**Fixed Auto-Redirect After Logout**
- **Resolved issue where users were forced to re-login immediately after logout**
- Problem: /access page was automatically starting Google OAuth on load
- Users couldn't stay logged out or choose a different Google account
- **Solution**: Changed /access to show explicit "Iniciar sesión con Google" button
- Users must now click button to start OAuth flow
- Google's account chooser appears when user initiates login
- **Result**: Users can logout and stay logged out, then choose any Google account when ready to login again

**Technical Implementation**
- Removed auto-start OAuth useEffect from /access page
- Added handleGoogleLogin function triggered by button click only
- Button shows loading state during OAuth initialization
- Includes Google logo and clear Spanish text
- Dark mode support with gradient background
- Maintains all existing error handling and security measures

**Instagram Deep Link Enhancement**
- **Fixed Instagram videos opening in web browser instead of native app**
- Problem: Android users had to manually click "Open in app" after page loaded
- **Solution**: Implemented platform-specific deep linking
- Android: Uses intent:// URL format to open Instagram app directly
  - Format: `intent://instagram.com/reel/{ID}#Intent;package=com.instagram.android;scheme=https;end`
- iOS/iPadOS: Uses Universal Links (standard HTTPS URLs) for automatic app detection
- Desktop: Unchanged, opens in new browser tab
- **Result**: Videos now open directly in Instagram app on mobile with one click

**Technical Implementation**
- Platform detection: Android via user agent, iOS/iPadOS via user agent and maxTouchPoints
- Reel ID extraction: Handles both full URLs and just IDs, validates against placeholders
- Android intent URL: Targets com.instagram.android package with HTTPS scheme
- iOS Universal Links: Relies on native iOS behavior to detect and open app
- Desktop fallback: window.open maintains multi-tab workflow

**Logout Redirect to Landing Page**
- **Changed logout destination from login page to welcome page**
- Problem: After logout, users went directly to /access (login page) which felt abrupt
- **Solution**: Redirect to /landing (welcome page with "Comenzar a cocinar")
- Users now see the friendly welcome screen after logout
- Can choose when to login again via "Continuar con Google" button
- **Result**: More natural and welcoming post-logout experience

**Technical Implementation**
- Modified handleLogout in profile.tsx to redirect to /landing instead of /access
- Landing page is publicly accessible and doesn't force authentication
- Maintains all error handling and session cleanup
- No authentication loops or navigation issues introduced