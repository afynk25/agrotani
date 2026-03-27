
-- Fix referrals INSERT policy - only allow authenticated users
DROP POLICY "System can insert referrals" ON public.referrals;
CREATE POLICY "Authenticated can insert referrals" ON public.referrals FOR INSERT TO authenticated WITH CHECK (true);

-- Fix commissions INSERT policy - only allow authenticated users  
DROP POLICY "System can insert commissions" ON public.commissions;
CREATE POLICY "Authenticated can insert commissions" ON public.commissions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
