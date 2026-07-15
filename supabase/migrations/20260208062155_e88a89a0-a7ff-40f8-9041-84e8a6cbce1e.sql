-- Allow super admins to view all enterprise inquiries
CREATE POLICY "Super admins can view all inquiries"
ON public.enterprise_inquiries
FOR SELECT
USING (is_super_admin(auth.uid()));

-- Allow super admins to update inquiry status
CREATE POLICY "Super admins can update inquiries"
ON public.enterprise_inquiries
FOR UPDATE
USING (is_super_admin(auth.uid()));