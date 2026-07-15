
CREATE OR REPLACE FUNCTION public.notify_review_item_created()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    member_record RECORD;
    item_type text;
BEGIN
    -- Get a readable type name
    item_type := CASE NEW.type
        WHEN 'ad_copy' THEN 'Ad Copy'
        WHEN 'reg_update' THEN 'Regulatory Update'
        WHEN 'regulatory_update' THEN 'Regulatory Update'
        ELSE NEW.type
    END;
    
    -- Notify all compliance/admin/owner members in the organization
    FOR member_record IN
        SELECT om.user_id
        FROM organization_memberships om
        WHERE om.organization_id = NEW.organization_id
        AND om.role IN ('compliance', 'admin', 'owner')
        AND om.user_id != COALESCE(NEW.created_by, '00000000-0000-0000-0000-000000000000'::uuid)
    LOOP
        INSERT INTO notifications (user_id, organization_id, type, title, message, link)
        VALUES (
            member_record.user_id,
            NEW.organization_id,
            'review_item',
            'New item needs review',
            item_type || ' submitted for compliance review',
            '/dashboard/review-queue'
        );
    END LOOP;
    
    RETURN NEW;
END;
$function$;
