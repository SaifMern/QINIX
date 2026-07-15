CREATE POLICY "Creators can resubmit changes_requested items"
ON public.review_queue
FOR UPDATE
TO authenticated
USING (
  created_by = auth.uid() AND status = 'changes_requested'
)
WITH CHECK (
  created_by = auth.uid() AND status = 'new'
);