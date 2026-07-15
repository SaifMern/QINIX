-- Create table for tracking completed training quizzes (audit log)
CREATE TABLE public.training_quiz_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    quiz_title TEXT NOT NULL,
    quiz_description TEXT,
    categories TEXT[] NOT NULL,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    percentage INTEGER GENERATED ALWAYS AS (CASE WHEN total_questions > 0 THEN (score * 100 / total_questions) ELSE 0 END) STORED,
    completed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for tracking shared quizzes
CREATE TABLE public.training_quiz_shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    shared_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    shared_with UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    categories TEXT[] NOT NULL,
    message TEXT,
    quiz_result_id UUID REFERENCES public.training_quiz_results(id) ON DELETE SET NULL,
    shared_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.training_quiz_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_quiz_shares ENABLE ROW LEVEL SECURITY;

-- RLS policies for training_quiz_results
CREATE POLICY "Users can view quiz results in their organization"
ON public.training_quiz_results FOR SELECT
USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Users can insert their own quiz results"
ON public.training_quiz_results FOR INSERT
WITH CHECK (auth.uid() = user_id AND public.is_org_member(auth.uid(), organization_id));

-- RLS policies for training_quiz_shares
CREATE POLICY "Users can view shares in their organization"
ON public.training_quiz_shares FOR SELECT
USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Compliance and admin can create shares"
ON public.training_quiz_shares FOR INSERT
WITH CHECK (
    auth.uid() = shared_by 
    AND public.has_org_role(auth.uid(), organization_id, ARRAY['compliance', 'admin', 'owner']::public.complai_role[])
);

CREATE POLICY "Users can update their received shares"
ON public.training_quiz_shares FOR UPDATE
USING (auth.uid() = shared_with AND public.is_org_member(auth.uid(), organization_id));

-- Create indexes for performance
CREATE INDEX idx_quiz_results_org ON public.training_quiz_results(organization_id);
CREATE INDEX idx_quiz_results_user ON public.training_quiz_results(user_id);
CREATE INDEX idx_quiz_results_completed ON public.training_quiz_results(completed_at DESC);
CREATE INDEX idx_quiz_shares_org ON public.training_quiz_shares(organization_id);
CREATE INDEX idx_quiz_shares_shared_with ON public.training_quiz_shares(shared_with);