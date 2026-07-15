-- Add status field to training_quiz_shares for workflow tracking
ALTER TABLE public.training_quiz_shares 
ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending';

-- Add result_score and result_percentage for completed quizzes
ALTER TABLE public.training_quiz_shares
ADD COLUMN IF NOT EXISTS result_score integer,
ADD COLUMN IF NOT EXISTS result_percentage integer;

-- Add index for efficient status lookups
CREATE INDEX IF NOT EXISTS idx_training_quiz_shares_status 
ON public.training_quiz_shares(status);

-- Update RLS policies to allow recipients to update status when completing quiz
DROP POLICY IF EXISTS "Users can update their received shares" ON public.training_quiz_shares;
CREATE POLICY "Recipients can update quiz progress" 
ON public.training_quiz_shares 
FOR UPDATE 
USING (
  (auth.uid() = shared_with AND is_org_member(auth.uid(), organization_id))
  OR (auth.uid() = shared_by AND is_org_member(auth.uid(), organization_id))
);

-- Comment explaining the status workflow
COMMENT ON COLUMN public.training_quiz_shares.status IS 'Workflow status: pending → completed → approved/rejected → archived';