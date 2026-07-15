-- Allow admin/owner to insert manual fetch runs for sources in their org
CREATE POLICY "Admin/Owner can insert manual fetch runs"
ON public.reg_fetch_runs
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM reg_sources rs
    WHERE rs.id = reg_fetch_runs.source_id
    AND can_edit_kb(auth.uid(), rs.organization_id)
  )
  AND fetch_method = 'manual'
);