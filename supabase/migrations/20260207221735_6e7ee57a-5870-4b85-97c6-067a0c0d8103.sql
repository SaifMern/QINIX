-- Create storage bucket for policy PDFs with 10MB limit (suitable for long legal documents)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'policy-documents',
  'policy-documents',
  false,
  10485760, -- 10MB limit for legal PDF documents
  ARRAY['application/pdf']
);

-- RLS policies for policy-documents bucket

-- Allow org members to view policy documents
CREATE POLICY "Org members can view policy documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'policy-documents'
  AND EXISTS (
    SELECT 1 FROM knowledge_base_docs kbd
    WHERE kbd.attachment_path = storage.objects.name
    AND is_org_member(auth.uid(), kbd.organization_id)
  )
);

-- Allow compliance/admin/owner to upload policy documents
CREATE POLICY "Compliance can upload policy documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'policy-documents'
  AND EXISTS (
    SELECT 1 FROM organization_memberships om
    WHERE om.user_id = auth.uid()
    AND om.role IN ('compliance', 'admin', 'owner')
  )
);

-- Allow compliance/admin/owner to delete policy documents
CREATE POLICY "Compliance can delete policy documents"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'policy-documents'
  AND EXISTS (
    SELECT 1 FROM organization_memberships om
    WHERE om.user_id = auth.uid()
    AND om.role IN ('compliance', 'admin', 'owner')
  )
);