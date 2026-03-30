
DROP POLICY "Service can update purchases" ON public.purchases;
CREATE POLICY "Users can update own purchases" ON public.purchases FOR UPDATE USING (auth.uid() = user_id);
