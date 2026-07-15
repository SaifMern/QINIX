-- Allow authenticated users (org admins) to insert new territories
CREATE POLICY "Authenticated users can insert territories"
ON public.territories
FOR INSERT
TO authenticated
WITH CHECK (true);
