-- Create notifications table
CREATE TABLE public.notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    type text NOT NULL, -- 'review_item', 'regulatory_update'
    title text NOT NULL,
    message text NOT NULL,
    link text, -- optional link to navigate to
    is_read boolean DEFAULT false,
    created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications"
ON public.notifications
FOR SELECT
USING (user_id = auth.uid());

-- Users can update (mark as read) their own notifications
CREATE POLICY "Users can update own notifications"
ON public.notifications
FOR UPDATE
USING (user_id = auth.uid());

-- Users can delete their own notifications
CREATE POLICY "Users can delete own notifications"
ON public.notifications
FOR DELETE
USING (user_id = auth.uid());

-- System can insert notifications (via triggers/edge functions)
CREATE POLICY "System can insert notifications"
ON public.notifications
FOR INSERT
WITH CHECK (is_org_member(auth.uid(), organization_id));

-- Create index for faster queries
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Function to notify org members about new review items
CREATE OR REPLACE FUNCTION public.notify_review_item_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    member_record RECORD;
    item_type text;
BEGIN
    -- Get a readable type name
    item_type := CASE NEW.type
        WHEN 'ad_copy' THEN 'Ad Copy'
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
$$;

-- Create trigger for review queue
CREATE TRIGGER on_review_item_created
AFTER INSERT ON public.review_queue
FOR EACH ROW
EXECUTE FUNCTION public.notify_review_item_created();

-- Function to notify org members about regulatory updates
CREATE OR REPLACE FUNCTION public.notify_regulatory_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    member_record RECORD;
    source_name text;
BEGIN
    -- Get source name
    SELECT name INTO source_name FROM reg_sources WHERE id = NEW.source_id;
    
    -- Notify all compliance/admin/owner members in the organization
    FOR member_record IN
        SELECT om.user_id
        FROM organization_memberships om
        WHERE om.organization_id = NEW.organization_id
        AND om.role IN ('compliance', 'admin', 'owner')
    LOOP
        INSERT INTO notifications (user_id, organization_id, type, title, message, link)
        VALUES (
            member_record.user_id,
            NEW.organization_id,
            'regulatory_update',
            'Regulatory change detected',
            'Changes detected in ' || COALESCE(source_name, 'regulatory source'),
            '/dashboard/review-queue'
        );
    END LOOP;
    
    RETURN NEW;
END;
$$;

-- Create trigger for regulatory updates
CREATE TRIGGER on_regulatory_update_created
AFTER INSERT ON public.reg_updates
FOR EACH ROW
EXECUTE FUNCTION public.notify_regulatory_update();