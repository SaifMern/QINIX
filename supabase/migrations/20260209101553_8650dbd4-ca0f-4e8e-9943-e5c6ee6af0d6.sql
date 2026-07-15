-- Drop the existing column and enum, recreate with iGaming-specific types
ALTER TABLE public.organizations DROP COLUMN IF EXISTS organization_type;
DROP TYPE IF EXISTS public.organization_type;

-- Create iGaming-specific organization type enum
CREATE TYPE public.organization_type AS ENUM (
  'operator',           -- Casino, sportsbook, lottery operators
  'affiliate',          -- Marketing affiliates and lead generators
  'platform_provider',  -- B2B software/platform providers
  'payment_provider',   -- Payment processing companies
  'game_studio',        -- Game developers and studios
  'legal_firm',         -- Law firms specializing in iGaming
  'regulator',          -- Regulatory bodies and licensing authorities
  'testing_lab',        -- Testing and certification labs (e.g., GLI, BMM)
  'media_agency',       -- iGaming media and advertising agencies
  'consultancy',        -- iGaming consultants and advisors
  'other'               -- Other iGaming-related entities
);

-- Add organization_type column back with new enum
ALTER TABLE public.organizations 
ADD COLUMN organization_type public.organization_type DEFAULT 'operator';

-- Add comment for documentation
COMMENT ON COLUMN public.organizations.organization_type IS 'The iGaming industry category of the organization';