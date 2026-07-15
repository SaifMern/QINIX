-- Create super_admins table (separate from profiles per security best practices)
CREATE TABLE public.super_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.super_admins ENABLE ROW LEVEL SECURITY;

-- Security definer function to check super admin status (prevents recursive RLS)
CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.super_admins WHERE user_id = _user_id
  )
$$;

-- Only super admins can view the super_admins table
CREATE POLICY "Super admins can view super_admins"
  ON public.super_admins FOR SELECT
  USING (is_super_admin(auth.uid()));

-- No one can insert/update/delete via client (managed via SQL only)
CREATE POLICY "No client modifications"
  ON public.super_admins FOR ALL
  USING (false)
  WITH CHECK (false);