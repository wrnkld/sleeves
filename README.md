# Sleeves

A music discovery and review platform where users can track albums, create lists, write reviews, and follow other music enthusiasts.

## Project info

**URL**: https://lovable.dev/projects/d097c751-7aa6-45b4-818b-c9802ff7d88d

## Architecture Overview

### Tech Stack
- **Frontend**: React 18 + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui components
- **Backend**: Supabase (PostgreSQL + Auth + Storage + Edge Functions)
- **Build Tool**: Vite
- **Routing**: React Router v6
- **State Management**: React Hooks (useState, useEffect, useCallback)
- **API Integration**: Apple Music API (via Supabase Edge Functions)

### Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn/ui base components
│   └── [Feature].tsx   # Feature-specific components
├── pages/              # Route-level page components
├── hooks/              # Custom React hooks
├── lib/                # Utility functions and helpers
├── integrations/       # Third-party integrations (Supabase)
└── App.tsx             # Main app component with routing
```

### Key Features

1. **User Profiles**: Customizable profiles with avatars, bio, and user stats
2. **Album Discovery**: Search and browse albums from Apple Music
3. **Reviews**: Rate and review albums with star ratings
4. **Lists**: Create and manage custom album lists
5. **Social**: Follow other users and see their activity feed
6. **Favorites & Current**: Track favorite albums and currently listening

### Data Flow

1. **Authentication**: Supabase Auth handles user authentication
2. **Data Storage**: PostgreSQL database with Row Level Security (RLS)
3. **File Storage**: Supabase Storage for user avatars
4. **External APIs**: Apple Music API accessed via Supabase Edge Functions
5. **Real-time Updates**: Supabase Realtime for profile updates

### Security Patterns

- **Input Validation**: All user inputs are validated and sanitized
- **SQL Injection Prevention**: Query parameters are properly escaped
- **File Upload Security**: File type, size, and extension validation
- **Row Level Security**: Database-level access control via RLS policies
- **Authentication**: JWT-based auth with secure session management

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/d097c751-7aa6-45b4-818b-c9802ff7d88d) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## Development Patterns

### Component Organization
- **Pages**: Route-level components that handle data fetching and orchestration
- **Components**: Reusable UI components that receive props and handle presentation
- **Hooks**: Custom hooks for shared logic (e.g., `useAlbum`, `useAlbumActions`)

### State Management
- Local state via `useState` for component-specific data
- `useCallback` for memoizing functions used in dependencies
- Supabase Realtime subscriptions for live updates

### Error Handling
- Try-catch blocks around async operations
- User-friendly error messages via toast notifications
- Console logging for debugging (non-user-facing errors)

### Code Style
- TypeScript for type safety
- Functional components with hooks
- Consistent naming: camelCase for variables/functions, PascalCase for components
- ESLint configuration for code quality

## What technologies are used for this project?

This project is built with:

- **Vite** - Fast build tool and dev server
- **TypeScript** - Type-safe JavaScript
- **React** - UI library
- **shadcn-ui** - Accessible component library
- **Tailwind CSS** - Utility-first CSS framework
- **Supabase** - Backend-as-a-Service (Database, Auth, Storage, Functions)
- **React Router** - Client-side routing
- **Apple Music API** - Music catalog data

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/d097c751-7aa6-45b4-818b-c9802ff7d88d) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
