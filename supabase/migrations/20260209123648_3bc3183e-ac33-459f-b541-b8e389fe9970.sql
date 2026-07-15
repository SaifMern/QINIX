
-- Trigger: notify creator when review item status changes to changes_requested or approved
CREATE OR REPLACE FUNCTION public.notify_review_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    creator_id uuid;
    item_title text;
    status_label text;
BEGIN
    -- Only fire on relevant status changes
    IF NEW.status NOT IN ('changes_requested', 'approved', 'archived') THEN
        RETURN NEW;
    END IF;
    
    -- Only fire if status actually changed
    IF OLD.status = NEW.status THEN
        RETURN NEW;
    END IF;

    creator_id := NEW.created_by;
    IF creator_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- Don't notify if the person changing status is the creator themselves
    IF creator_id = auth.uid() THEN
        RETURN NEW;
    END IF;

    -- Build a readable title from payload
    item_title := COALESCE(
        (NEW.payload_json->>'headline'),
        (NEW.payload_json->'summary'->>'title'),
        CASE NEW.type WHEN 'ad_copy' THEN 'Ad Copy' ELSE 'Regulatory Update' END
    );

    status_label := CASE NEW.status
        WHEN 'changes_requested' THEN 'Changes Requested'
        WHEN 'approved' THEN 'Approved'
        WHEN 'archived' THEN 'Archived'
        ELSE NEW.status
    END;

    INSERT INTO notifications (user_id, organization_id, type, title, message, link)
    VALUES (
        creator_id,
        NEW.organization_id,
        'review_status_change',
        status_label || ': ' || LEFT(item_title, 60),
        'Your submission has been marked as "' || status_label || '" by compliance.',
        '/dashboard/my-submissions'
    );

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_review_status_change
AFTER UPDATE OF status ON public.review_queue
FOR EACH ROW
EXECUTE FUNCTION public.notify_review_status_change();

-- Trigger: notify creator when a comment is added to their review item
CREATE OR REPLACE FUNCTION public.notify_review_comment_added()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    creator_id uuid;
    org_id uuid;
    item_title text;
    item_type text;
    commenter_name text;
BEGIN
    -- Get the review item details
    SELECT rq.created_by, rq.organization_id, rq.type,
           COALESCE(rq.payload_json->>'headline', rq.payload_json->'summary'->>'title', 'Review Item')
    INTO creator_id, org_id, item_type, item_title
    FROM review_queue rq
    WHERE rq.id = NEW.review_item_id;

    -- Don't notify if no creator or commenter is the creator
    IF creator_id IS NULL OR creator_id = NEW.user_id THEN
        RETURN NEW;
    END IF;

    -- Get commenter name
    SELECT COALESCE(full_name, email) INTO commenter_name
    FROM profiles WHERE id = NEW.user_id;

    INSERT INTO notifications (user_id, organization_id, type, title, message, link)
    VALUES (
        creator_id,
        org_id,
        'review_comment',
        'New comment on your submission',
        COALESCE(commenter_name, 'Someone') || ' commented on "' || LEFT(item_title, 40) || '"',
        '/dashboard/my-submissions'
    );

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_review_comment_added
AFTER INSERT ON public.review_comments
FOR EACH ROW
EXECUTE FUNCTION public.notify_review_comment_added();
