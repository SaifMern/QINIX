
-- Fix: Lock down territories table - only admins should manage reference data
DROP POLICY IF EXISTS "Authenticated users can insert territories" ON public.territories;
DROP POLICY IF EXISTS "Admins can insert territories" ON public.territories;

-- Only super admins can insert territories
CREATE POLICY "Only super admins can insert territories"
ON public.territories
FOR INSERT
WITH CHECK (is_super_admin(auth.uid()));

-- Only super admins can update territories  
CREATE POLICY "Only super admins can update territories"
ON public.territories
FOR UPDATE
USING (is_super_admin(auth.uid()));

-- Only super admins can delete territories
CREATE POLICY "Only super admins can delete territories"
ON public.territories
FOR DELETE
USING (is_super_admin(auth.uid()));
