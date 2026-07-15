
-- Trigger: when a new organization is created, add every super_admin
-- as an owner member of that org (skipping any super_admin that's already
-- the creator/owner via another path).
CREATE OR REPLACE FUNCTION public.add_super_admins_to_new_org()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.organization_memberships (organization_id, user_id, role)
    SELECT NEW.id, sa.user_id, 'owner'::public.complai_role
    FROM public.super_admins sa
    ON CONFLICT DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_add_super_admins_to_new_org ON public.organizations;
CREATE TRIGGER trg_add_super_admins_to_new_org
AFTER INSERT ON public.organizations
FOR EACH ROW
EXECUTE FUNCTION public.add_super_admins_to_new_org();

-- Backfill existing orgs so super admins are members everywhere.
INSERT INTO public.organization_memberships (organization_id, user_id, role)
SELECT o.id, sa.user_id, 'owner'::public.complai_role
FROM public.organizations o
CROSS JOIN public.super_admins sa
WHERE NOT EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.organization_id = o.id AND om.user_id = sa.user_id
);
