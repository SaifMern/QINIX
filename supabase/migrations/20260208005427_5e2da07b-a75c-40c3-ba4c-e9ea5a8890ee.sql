-- Add timezone column to organizations table
ALTER TABLE public.organizations
ADD COLUMN timezone text DEFAULT 'utc';

-- Create organization_settings table for notification preferences
CREATE TABLE public.organization_settings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
    email_notifications boolean DEFAULT true,
    review_alerts boolean DEFAULT true,
    regulatory_updates boolean DEFAULT true,
    require_2fa boolean DEFAULT false,
    session_timeout text DEFAULT '8h',
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;

-- Org members can view settings
CREATE POLICY "Org members can view settings"
ON public.organization_settings
FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

-- Admin/Owner can update settings
CREATE POLICY "Admin/Owner can update settings"
ON public.organization_settings
FOR UPDATE
USING (is_org_admin(auth.uid(), organization_id));

-- Admin/Owner can insert settings
CREATE POLICY "Admin/Owner can insert settings"
ON public.organization_settings
FOR INSERT
WITH CHECK (is_org_admin(auth.uid(), organization_id));

-- Add trigger for updated_at
CREATE TRIGGER update_organization_settings_updated_at
BEFORE UPDATE ON public.organization_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();