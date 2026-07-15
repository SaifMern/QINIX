
-- Fix 1: profiles - block anon on INSERT, UPDATE, DELETE
CREATE POLICY "Block unauthenticated insert on profiles"
ON public.profiles
AS RESTRICTIVE
FOR INSERT TO anon
WITH CHECK (false);

CREATE POLICY "Block unauthenticated update on profiles"
ON public.profiles
AS RESTRICTIVE
FOR UPDATE TO anon
USING (false);

CREATE POLICY "Block unauthenticated delete on profiles"
ON public.profiles
AS RESTRICTIVE
FOR DELETE TO anon
USING (false);

-- Fix 2: enterprise_inquiries - block anon on UPDATE, DELETE
CREATE POLICY "Block unauthenticated update on enterprise_inquiries"
ON public.enterprise_inquiries
AS RESTRICTIVE
FOR UPDATE TO anon
USING (false);

CREATE POLICY "Block unauthenticated delete on enterprise_inquiries"
ON public.enterprise_inquiries
AS RESTRICTIVE
FOR DELETE TO anon
USING (false);

-- Convert existing permissive SELECT blocks to RESTRICTIVE
DROP POLICY IF EXISTS "Block unauthenticated access to enterprise_inquiries" ON public.enterprise_inquiries;
CREATE POLICY "Block unauthenticated select on enterprise_inquiries"
ON public.enterprise_inquiries
AS RESTRICTIVE
FOR SELECT TO anon
USING (false);

DROP POLICY IF EXISTS "Block unauthenticated access to profiles" ON public.profiles;
CREATE POLICY "Block unauthenticated select on profiles"
ON public.profiles
AS RESTRICTIVE
FOR SELECT TO anon
USING (false);
