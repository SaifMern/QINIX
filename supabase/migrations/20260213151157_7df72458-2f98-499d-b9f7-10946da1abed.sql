
-- Fix: Storage upload policy - validate file path matches user's organization
DROP POLICY IF EXISTS "Compliance can upload policy documents" ON storage.objects;

CREATE POLICY "Compliance can upload to own org path"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'policy-documents'
  AND EXISTS (
    SELECT 1 FROM organization_memberships om
    WHERE om.user_id = auth.uid()
    AND om.role IN ('compliance', 'admin', 'owner')
    AND storage.objects.name LIKE om.organization_id::text || '/%'
  )
);

-- Also fix delete policy to scope to own org path
DROP POLICY IF EXISTS "Compliance can delete policy documents" ON storage.objects;

CREATE POLICY "Compliance can delete own org policy documents"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'policy-documents'
  AND EXISTS (
    SELECT 1 FROM organization_memberships om
    WHERE om.user_id = auth.uid()
    AND om.role IN ('compliance', 'admin', 'owner')
    AND storage.objects.name LIKE om.organization_id::text || '/%'
  )
);
