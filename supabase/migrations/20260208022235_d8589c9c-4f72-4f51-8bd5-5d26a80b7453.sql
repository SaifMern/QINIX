
-- ============================================
-- FINAL SECURITY HARDENING
-- ============================================

-- 1. FIX AUDIT LOG - Only system/service role should insert
-- Drop the permissive insert policy and create restrictive one
DROP POLICY IF EXISTS "Org members can create audit entries" ON public.audit_log;

CREATE POLICY "No direct audit log inserts"
ON public.audit_log
FOR INSERT
WITH CHECK (false);

-- Audit entries should be created via triggers or service role only

-- 2. FIX NOTIFICATIONS - Restrict to specific use cases
-- The current policy allows any org member to insert, but we should restrict
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;

-- Only allow inserting notifications for yourself or via service role
CREATE POLICY "Users can only create notifications for self"
ON public.notifications
FOR INSERT
WITH CHECK (
    user_id = auth.uid() 
    AND is_org_member(auth.uid(), organization_id)
);
