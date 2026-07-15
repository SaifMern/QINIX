# Application Architecture

## Application foundation

- `src/app/AppProviders.tsx` owns the global provider tree.
- `src/app/AppRouter.tsx` owns router-level runtime concerns.
- `src/app/routeDefinitions.tsx` is the single route registry.
- `src/app/queryClient.ts` owns the React Query client.

## Authentication

- `src/services/authService.ts` is the Supabase Auth boundary.
- `src/hooks/useAuthSession.ts` owns session and recovery lifecycle behavior.
- `src/features/auth/authValidation.ts` owns reusable auth validation rules.
- Auth UI components remain presentation and interaction focused.

## Runtime configuration

- `src/config/runtimeConfig.ts` exposes typed runtime configuration.
- Supabase-generated database types and migrations remain unchanged.

## Error handling

- `src/lib/errors.ts` normalizes unknown errors safely.
- `src/lib/logger.ts` centralizes environment-aware logging.
- `src/components/ErrorBoundary.tsx` handles render failures without leaking sensitive values.
