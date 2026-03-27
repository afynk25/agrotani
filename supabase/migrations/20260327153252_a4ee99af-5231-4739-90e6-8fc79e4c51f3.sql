
-- Fix referrals INSERT - restrict to referrer only
DROP POLICY "Authenticated can insert referrals" ON public.referrals;
CREATE POLICY "Users can insert own referrals" ON public.referrals FOR INSERT TO authenticated WITH CHECK (auth.uid() = referrer_id);
