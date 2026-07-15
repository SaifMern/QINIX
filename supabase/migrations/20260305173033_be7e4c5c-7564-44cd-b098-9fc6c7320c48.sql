ALTER TABLE public.reg_sources ADD COLUMN IF NOT EXISTS auth_required boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.reg_sources.auth_required IS 'Flag indicating the source requires authentication/login to access content';