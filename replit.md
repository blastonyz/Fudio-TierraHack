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