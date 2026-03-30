
CREATE POLICY "Service can update purchases" ON public.purchases FOR UPDATE USING (true) WITH CHECK (true);
