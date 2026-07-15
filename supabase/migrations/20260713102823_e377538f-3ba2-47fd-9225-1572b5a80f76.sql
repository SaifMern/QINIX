-- Prevent duplicate remediation plans for the same reg update (race condition in analyze-reg-impact)
ALTER TABLE public.remediation_plans
  ADD CONSTRAINT remediation_plans_reg_update_id_key UNIQUE (reg_update_id);