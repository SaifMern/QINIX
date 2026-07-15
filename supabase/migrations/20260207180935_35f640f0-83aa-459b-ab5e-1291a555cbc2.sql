-- Allow service role to insert into reg_fetch_runs
CREATE POLICY "System can create fetch runs"
ON public.reg_fetch_runs
FOR INSERT
WITH CHECK (true);

-- Allow service role to insert into reg_updates
CREATE POLICY "System can create reg updates"
ON public.reg_updates
FOR INSERT
WITH CHECK (true);

-- Allow service role to update reg_sources last_checked_at
CREATE POLICY "System can update source last_checked_at"
ON public.reg_sources
FOR UPDATE
USING (true)
WITH CHECK (true);
