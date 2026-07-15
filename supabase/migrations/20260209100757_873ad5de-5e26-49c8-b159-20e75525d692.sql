-- Create organization type enum
CREATE TYPE public.organization_type AS ENUM (
  'company',
  'sole_trader',
  'partnership',
  'non_profit',
  'government',
  'other'
);

-- Add organization_type column to organizations table
ALTER TABLE public.organizations 
ADD COLUMN organization_type public.organization_type DEFAULT 'company';

-- Add comment for documentation
COMMENT ON COLUMN public.organizations.organization_type IS 'The legal structure type of the organization';