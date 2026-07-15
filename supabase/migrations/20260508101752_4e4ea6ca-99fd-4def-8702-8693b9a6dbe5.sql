-- Helper: safe insert into audit_log (SECURITY DEFINER bypasses RLS)
CREATE OR REPLACE FUNCTION public._write_audit(
    p_action text,
    p_entity_type text,
    p_entity_id uuid,
    p_org_id uuid,
    p_metadata jsonb DEFAULT '{}'::jsonb
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF p_org_id IS NULL THEN
        RETURN;
    END IF;
    INSERT INTO public.audit_log (action, entity_type, entity_id, organization_id, user_id, metadata_json)
    VALUES (p_action, p_entity_type, p_entity_id, p_org_id, auth.uid(), COALESCE(p_metadata, '{}'::jsonb));
END;
$$;

-- =============================================================
-- review_queue: submission + status changes
-- =============================================================
CREATE OR REPLACE FUNCTION public.audit_review_queue()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    title text;
BEGIN
    title := COALESCE(
        NEW.payload_json->>'headline',
        NEW.payload_json->'summary'->>'title',
        NEW.payload_json->>'title',
        ''
    );

    IF TG_OP = 'INSERT' THEN
        PERFORM public._write_audit(
            CASE WHEN NEW.type = 'ad_copy' THEN 'ad_copy.submitted' ELSE 'review.submitted' END,
            'review_queue', NEW.id, NEW.organization_id,
            jsonb_build_object('type', NEW.type, 'status', NEW.status, 'title', LEFT(title, 200))
        );
    ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        PERFORM public._write_audit(
            CASE NEW.status
                WHEN 'approved' THEN 'review.approved'
                WHEN 'archived' THEN 'review.rejected'
                WHEN 'changes_requested' THEN 'review.changes_requested'
                WHEN 'in_review' THEN 'review.status_change'
                WHEN 'new' THEN 'review.status_change'
                ELSE 'review.status_change'
            END,
            'review_queue', NEW.id, NEW.organization_id,
            jsonb_build_object('type', NEW.type, 'from', OLD.status, 'to', NEW.status, 'title', LEFT(title, 200))
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_review_queue_ins ON public.review_queue;
CREATE TRIGGER trg_audit_review_queue_ins
AFTER INSERT ON public.review_queue
FOR EACH ROW EXECUTE FUNCTION public.audit_review_queue();

DROP TRIGGER IF EXISTS trg_audit_review_queue_upd ON public.review_queue;
CREATE TRIGGER trg_audit_review_queue_upd
AFTER UPDATE ON public.review_queue
FOR EACH ROW EXECUTE FUNCTION public.audit_review_queue();

-- =============================================================
-- knowledge_base_docs
-- =============================================================
CREATE OR REPLACE FUNCTION public.audit_kb_docs()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM public._write_audit(
            'knowledge_base.created', 'knowledge_base_docs', NEW.id, NEW.organization_id,
            jsonb_build_object('title', LEFT(NEW.title, 200), 'version', NEW.version)
        );
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.is_active = true AND NEW.is_active = false THEN
            PERFORM public._write_audit(
                'knowledge_base.deactivated', 'knowledge_base_docs', NEW.id, NEW.organization_id,
                jsonb_build_object('title', LEFT(NEW.title, 200))
            );
        ELSIF OLD.title IS DISTINCT FROM NEW.title
           OR OLD.content_text IS DISTINCT FROM NEW.content_text
           OR OLD.version IS DISTINCT FROM NEW.version
           OR OLD.effective_date IS DISTINCT FROM NEW.effective_date THEN
            PERFORM public._write_audit(
                'knowledge_base.updated', 'knowledge_base_docs', NEW.id, NEW.organization_id,
                jsonb_build_object(
                    'title', LEFT(NEW.title, 200),
                    'version_from', OLD.version,
                    'version_to', NEW.version
                )
            );
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_kb_docs ON public.knowledge_base_docs;
CREATE TRIGGER trg_audit_kb_docs
AFTER INSERT OR UPDATE ON public.knowledge_base_docs
FOR EACH ROW EXECUTE FUNCTION public.audit_kb_docs();

-- =============================================================
-- reg_sources
-- =============================================================
CREATE OR REPLACE FUNCTION public.audit_reg_sources()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM public._write_audit(
            'reg_source.added', 'reg_sources', NEW.id, NEW.organization_id,
            jsonb_build_object('name', NEW.name, 'url', NEW.url, 'frequency', NEW.frequency)
        );
    ELSIF TG_OP = 'DELETE' THEN
        PERFORM public._write_audit(
            'reg_source.removed', 'reg_sources', OLD.id, OLD.organization_id,
            jsonb_build_object('name', OLD.name, 'url', OLD.url)
        );
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' AND OLD.enabled IS DISTINCT FROM NEW.enabled THEN
        PERFORM public._write_audit(
            CASE WHEN NEW.enabled THEN 'reg_source.enabled' ELSE 'reg_source.disabled' END,
            'reg_sources', NEW.id, NEW.organization_id,
            jsonb_build_object('name', NEW.name)
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_reg_sources ON public.reg_sources;
CREATE TRIGGER trg_audit_reg_sources
AFTER INSERT OR UPDATE OR DELETE ON public.reg_sources
FOR EACH ROW EXECUTE FUNCTION public.audit_reg_sources();

-- =============================================================
-- organization_memberships
-- =============================================================
CREATE OR REPLACE FUNCTION public.audit_org_memberships()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM public._write_audit(
            'member.added', 'organization_memberships', NEW.id, NEW.organization_id,
            jsonb_build_object('member_user_id', NEW.user_id, 'role', NEW.role::text)
        );
    ELSIF TG_OP = 'UPDATE' AND OLD.role IS DISTINCT FROM NEW.role THEN
        PERFORM public._write_audit(
            'member.role_changed', 'organization_memberships', NEW.id, NEW.organization_id,
            jsonb_build_object('member_user_id', NEW.user_id, 'from', OLD.role::text, 'to', NEW.role::text)
        );
    ELSIF TG_OP = 'DELETE' THEN
        PERFORM public._write_audit(
            'member.removed', 'organization_memberships', OLD.id, OLD.organization_id,
            jsonb_build_object('member_user_id', OLD.user_id, 'role', OLD.role::text)
        );
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_org_memberships ON public.organization_memberships;
CREATE TRIGGER trg_audit_org_memberships
AFTER INSERT OR UPDATE OR DELETE ON public.organization_memberships
FOR EACH ROW EXECUTE FUNCTION public.audit_org_memberships();

-- =============================================================
-- organization_invitations
-- =============================================================
CREATE OR REPLACE FUNCTION public.audit_org_invitations()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM public._write_audit(
            'member.invited', 'organization_invitations', NEW.id, NEW.organization_id,
            jsonb_build_object('email', NEW.email, 'role', NEW.role::text)
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_org_invitations ON public.organization_invitations;
CREATE TRIGGER trg_audit_org_invitations
AFTER INSERT ON public.organization_invitations
FOR EACH ROW EXECUTE FUNCTION public.audit_org_invitations();

-- =============================================================
-- organization_settings
-- =============================================================
CREATE OR REPLACE FUNCTION public.audit_org_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    diff jsonb := '{}'::jsonb;
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM public._write_audit(
            'settings.created', 'organization_settings', NEW.id, NEW.organization_id, '{}'::jsonb
        );
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.require_2fa IS DISTINCT FROM NEW.require_2fa THEN
            diff := diff || jsonb_build_object('require_2fa', jsonb_build_object('from', OLD.require_2fa, 'to', NEW.require_2fa));
        END IF;
        IF OLD.session_timeout IS DISTINCT FROM NEW.session_timeout THEN
            diff := diff || jsonb_build_object('session_timeout', jsonb_build_object('from', OLD.session_timeout, 'to', NEW.session_timeout));
        END IF;
        IF OLD.email_notifications IS DISTINCT FROM NEW.email_notifications THEN
            diff := diff || jsonb_build_object('email_notifications', jsonb_build_object('from', OLD.email_notifications, 'to', NEW.email_notifications));
        END IF;
        IF OLD.regulatory_updates IS DISTINCT FROM NEW.regulatory_updates THEN
            diff := diff || jsonb_build_object('regulatory_updates', jsonb_build_object('from', OLD.regulatory_updates, 'to', NEW.regulatory_updates));
        END IF;
        IF OLD.review_alerts IS DISTINCT FROM NEW.review_alerts THEN
            diff := diff || jsonb_build_object('review_alerts', jsonb_build_object('from', OLD.review_alerts, 'to', NEW.review_alerts));
        END IF;
        IF diff <> '{}'::jsonb THEN
            PERFORM public._write_audit(
                'settings.updated', 'organization_settings', NEW.id, NEW.organization_id, diff
            );
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_org_settings ON public.organization_settings;
CREATE TRIGGER trg_audit_org_settings
AFTER INSERT OR UPDATE ON public.organization_settings
FOR EACH ROW EXECUTE FUNCTION public.audit_org_settings();

-- =============================================================
-- ad_copy_requests
-- =============================================================
CREATE OR REPLACE FUNCTION public.audit_ad_copy_requests()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM public._write_audit(
            'ad_copy.generated', 'ad_copy_requests', NEW.id, NEW.organization_id,
            jsonb_build_object('channel', NEW.channel, 'territory_id', NEW.territory_id)
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_ad_copy_requests ON public.ad_copy_requests;
CREATE TRIGGER trg_audit_ad_copy_requests
AFTER INSERT ON public.ad_copy_requests
FOR EACH ROW EXECUTE FUNCTION public.audit_ad_copy_requests();

-- =============================================================
-- reg_updates (regulatory change detected)
-- =============================================================
CREATE OR REPLACE FUNCTION public.audit_reg_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    src_name text;
BEGIN
    SELECT name INTO src_name FROM public.reg_sources WHERE id = NEW.source_id;
    PERFORM public._write_audit(
        'reg_update.detected', 'reg_updates', NEW.id, NEW.organization_id,
        jsonb_build_object('source_id', NEW.source_id, 'source_name', src_name)
    );
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_reg_updates ON public.reg_updates;
CREATE TRIGGER trg_audit_reg_updates
AFTER INSERT ON public.reg_updates
FOR EACH ROW EXECUTE FUNCTION public.audit_reg_updates();

-- =============================================================
-- subscriptions
-- =============================================================
CREATE OR REPLACE FUNCTION public.audit_subscriptions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND (OLD.plan IS DISTINCT FROM NEW.plan OR OLD.status IS DISTINCT FROM NEW.status) THEN
        PERFORM public._write_audit(
            'subscription.changed', 'subscriptions', NEW.id, NEW.organization_id,
            jsonb_build_object(
                'plan_from', OLD.plan, 'plan_to', NEW.plan,
                'status_from', OLD.status, 'status_to', NEW.status
            )
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_subscriptions ON public.subscriptions;
CREATE TRIGGER trg_audit_subscriptions
AFTER UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.audit_subscriptions();