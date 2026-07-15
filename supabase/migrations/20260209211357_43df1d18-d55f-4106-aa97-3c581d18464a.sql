-- Allow anonymous visitors to submit contact/inquiry forms from the landing page
CREATE POLICY "Allow anonymous insert on enterprise_inquiries"
ON public.enterprise_inquiries
FOR INSERT
TO anon
WITH CHECK (
  user_id IS NULL
  AND organization_id IS NULL
);
