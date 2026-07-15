// Shared CORS configuration with origin validation
// This replaces wildcard CORS (*) with specific allowed origins

const ALLOWED_ORIGINS = [
  'https://id-preview--854a92eb-f024-43e8-a3b9-c7ca520d0dc9.lovable.app',
  'https://qinix.com',
  'https://www.qinix.com',
  // Add additional production/staging domains as needed
];

// Check if origin is allowed
function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  
  // Allow exact matches
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  
  // Allow Lovable preview URLs (*.lovable.app pattern)
  if (origin.match(/^https:\/\/[a-z0-9-]+--[a-f0-9-]+\.lovable\.app$/)) return true;
  
  // Allow Lovable project URLs (*.lovableproject.com pattern) - used in browser testing
  if (origin.match(/^https:\/\/[a-f0-9-]+\.lovableproject\.com$/)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+(?:-[a-z0-9-]+)*\.vercel\.app$/)) return true;
  
  // Allow localhost for development
  if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true;
  
  return false;
}

export function getCorsHeaders(origin: string | null): Record<string, string> {
  const allowedOrigin = isAllowedOrigin(origin) ? origin! : ALLOWED_ORIGINS[0];
  
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
}

// For webhook endpoints that don't need browser CORS (server-to-server)
export function getWebhookHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
  };
}
