
-- Allow org admins to delete health checks for their sources
CREATE POLICY "Admin/Owner can delete health checks"
ON public.reg_source_health_checks
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM reg_sources rs
    WHERE rs.id = reg_source_health_checks.source_id
    AND can_edit_kb(auth.uid(), rs.organization_id)
  )
);
