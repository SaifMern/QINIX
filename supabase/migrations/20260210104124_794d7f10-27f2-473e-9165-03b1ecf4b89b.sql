
-- Rate-limit anonymous inserts to enterprise_inquiries: max 3 per IP-equivalent (email) per hour
CREATE OR REPLACE FUNCTION public.check_enterprise_inquiry_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count integer;
BEGIN
  -- Count recent inquiries from same email in last hour
  SELECT count(*) INTO recent_count
  FROM enterprise_inquiries
  WHERE email = NEW.email
    AND created_at > now() - interval '1 hour';

  IF recent_count >= 3 THEN
    RAISE EXCEPTION 'Rate limit exceeded. Please try again later.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER enterprise_inquiry_rate_limit
  BEFORE INSERT ON public.enterprise_inquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.check_enterprise_inquiry_rate_limit();
