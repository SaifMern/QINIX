-- Add GDPR consent timestamp to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS consent_given_at timestamp with time zone;

-- Add comment for clarity
COMMENT ON COLUMN public.profiles.consent_given_at IS 'Timestamp when user gave GDPR consent during signup';