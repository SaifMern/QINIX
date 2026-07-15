-- Remove old demo user and add actual logged-in user as super admin
DELETE FROM public.super_admins WHERE user_id IN (
  SELECT id FROM public.profiles WHERE email = 'demo@example.com'
);

-- Add the actual user (admin@email.com) as super admin
INSERT INTO public.super_admins (user_id)
VALUES ('7cdb0398-b39d-4217-a101-e968fece0ab5')
ON CONFLICT DO NOTHING;