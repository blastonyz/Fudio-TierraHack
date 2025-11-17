# Fudio - AI Recipe Assistant

## Overview
Fudio is an AI-powered, mobile-first web application for recipe discovery. It allows users to find personalized recipes through natural conversation or by uploading ingredient photos. The platform provides a curated catalog, enabling users to save recipes, create collections, and generate weekly menus. The project focuses on core recipe discovery as an MVP, with future plans for advanced features like automatic shopping lists.

## User Preferences
Preferred communication style: Simple, everyday language.
Authentication: Simplified to Google OAuth only via Supabase (removed internal email/password system for simplicity).

## System Architecture
Fudio utilizes a React with TypeScript frontend, built as a Single Page Application (SPA). It employs `shadcn/ui` and Tailwind CSS for a mobile-first, responsive design. State management and API caching are handled by TanStack Query. The backend is an Express.js and TypeScript RESTful API, separating concerns into modules for authentication, database operations, and AI integrations. PostgreSQL is the primary database, managed with Drizzle ORM. AI integration leverages Google Gemini API for image analysis and OpenAI GPT API for recipe matching and recommendations, incorporating caching and fallback strategies. Authentication is exclusively via Google OAuth through Supabase, synchronizing users with the local database and supporting both authenticated and guest modes. The application design emphasizes a mobile-first approach with touch-friendly interfaces and optimized navigation.

### UI/UX Decisions
- Mobile-first responsive design using Tailwind CSS.
- Component-based architecture with `shadcn/ui` for consistent and accessible elements.
- Bottom navigation pattern for mobile devices.
- Subtle, brand-aligned PWA install button.
- Welcome dialog for new users.

### Technical Implementations
- **Frontend**: React, TypeScript, Wouter (routing), TanStack Query (state management).
- **Backend**: Express.js, TypeScript, RESTful API design.
- **Database**: PostgreSQL with Drizzle ORM.
- **AI**: Google Gemini API for image analysis, OpenAI GPT API for recipe recommendations.
- **Authentication**: Google OAuth via Supabase.
- **Image Handling**: Multer for uploads with validation.

### Feature Specifications
- Natural language and image-based recipe search.
- Personalized recipe recommendations.
- Recipe saving and collection creation.
- Weekly menu generation.
- User management and authentication.
- Collection deletion with user ownership validation.
- Platform-specific deep linking for Instagram videos.
- One-click Google OAuth from the landing page.

## External Dependencies
- **Neon Database**: PostgreSQL hosting.
- **Replit Authentication**: OAuth provider (used for Google OAuth integration).
- **Vite**: Frontend build tool.
- **Google Gemini API**: Computer vision for ingredient detection.
- **OpenAI GPT API**: NLP for recipe matching and recommendations.
- **shadcn/ui**: Component library.
- **Tailwind CSS**: Utility-first CSS framework.
- **Radix UI**: Low-level UI primitives.
- **TanStack Query**: Data fetching and caching.
- **Drizzle ORM**: Type-safe database operations.
- **Multer**: Node.js middleware for file uploads.

## Recent Updates (October 2025)

### Direct Google OAuth from Landing Page
- **Eliminated double-click login flow - now one click goes directly to Google**
- Problem: Landing page "Continuar con Google" only navigated to /access, then user had to click again
- Solution: Landing page button now directly initiates Google OAuth via Supabase
- Same handleGoogleLogin logic from /access now lives in /landing
- Shows loading state ("Iniciando sesión...") immediately when clicked
- Result: One-click authentication experience from welcome page

### Logout Redirect to Landing Page
- **Changed logout destination from login page to welcome page**
- Problem: After logout, users went directly to /access (login page) which felt abrupt
- Solution: Redirect to /landing (welcome page with "Comenzar a cocinar")
- Users now see the friendly welcome screen after logout
- Can choose when to login again via "Continuar con Google" button
- Result: More natural and welcoming post-logout experience

### Fixed 404 Error on Logout and PWA Meta Tag Warning
- **Fixed 404 error when logging out - now properly navigates to landing page**
- Problem 1: After logout, users got "404 Page Not Found" instead of welcome screen
- Problem 2: Console showed deprecation warning for apple-mobile-web-app-capable meta tag
- Solution for 404: 
  - Added explicit `/landing` route to App.tsx router
  - Changed logout from `window.location.href = "/landing"` to client-side `setLocation("/landing")`
  - Client-side navigation via wouter eliminates full page reload that caused 404
- Solution for meta tag warning:
  - Added `mobile-web-app-capable` meta tag for Chrome (eliminates warning)
  - Kept `apple-mobile-web-app-capable` meta tag for iOS Safari (maintains PWA functionality)
  - Both tags present ensures cross-browser PWA compatibility
- Result: Clean logout flow to welcome page, no 404s, no console warnings

### Improved Search Bar Visibility
- **Made the search bar more noticeable without drastically changing UX/UI**
- Problem: Users had difficulty finding the search bar because it blended too much with the background
- Solution:
  - Added orange border (border-2 border-orange-300) for better contrast and brand alignment
  - Increased placeholder text opacity for better readability (removed /60 opacity)
  - Added magnifying glass icon on the left side as universal search indicator
  - Adjusted padding (pl-10 for icon, pr-16 for camera button) to prevent overlap
- Result: Search bar is now significantly more visible and discoverable while maintaining the clean, minimal design
- Testing: Verified with Playwright e2e tests in guest mode - all UI elements visible and interactive

### Simplified Landing Page Features Section
- **Streamlined features display to be more visual and minimal**
- Problem: Previous design had 3 vertical rows with icons and descriptive text that took up too much space
- Solution:
  - Replaced with 3 large icons centered horizontally: camera (photo upload), chat (AI conversation), shopping cart (save recipes)
  - Removed all descriptive text for cleaner look
  - Increased icon size (w-14 h-14) for better visual impact
  - Added aria-labels for accessibility: "Sube fotos de ingredientes", "Conversa con IA", "Guarda recetas"
  - Used role="img" on containers and aria-hidden="true" on FontAwesome icons to prevent screen reader duplication
- Result: More modern, minimal design that communicates features visually while maintaining full accessibility
- Accessibility: Complies with WCAG standards through proper ARIA labeling