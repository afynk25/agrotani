
-- AGENTS table
CREATE TABLE public.agents (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  nama text NOT NULL DEFAULT '',
  negeri text NOT NULL DEFAULT '',
  lokasi_lat numeric,
  lokasi_lon numeric,
  jenis_servis text[] NOT NULL DEFAULT '{}',
  jenis_peralatan text NOT NULL DEFAULT 'manual',
  harga_per_relong numeric NOT NULL DEFAULT 0,
  harga_per_hektar numeric NOT NULL DEFAULT 0,
  bio text,
  is_active boolean NOT NULL DEFAULT true,
  total_jobs integer NOT NULL DEFAULT 0,
  avg_rating numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active agents" ON public.agents FOR SELECT USING (is_active = true);
CREATE POLICY "Users can insert own agent" ON public.agents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own agent" ON public.agents FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own agent" ON public.agents FOR DELETE USING (auth.uid() = user_id);

-- ORDERS table
CREATE TABLE public.orders (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  agent_id uuid NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  servis text NOT NULL DEFAULT '',
  harga numeric NOT NULL DEFAULT 0,
  commission numeric NOT NULL DEFAULT 0,
  tarikh_kerja date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'pending',
  lokasi_lat numeric,
  lokasi_lon numeric,
  nota text,
  payment_intent_id text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own orders" ON public.orders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Agents can view their orders" ON public.orders FOR SELECT USING (auth.uid() IN (SELECT a.user_id FROM public.agents a WHERE a.id = agent_id));
CREATE POLICY "Users can insert orders" ON public.orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own orders" ON public.orders FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Agents can update their orders" ON public.orders FOR UPDATE USING (auth.uid() IN (SELECT a.user_id FROM public.agents a WHERE a.id = agent_id));

-- WALLET table
CREATE TABLE public.wallet (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE,
  balance numeric NOT NULL DEFAULT 0,
  total_earned numeric NOT NULL DEFAULT 0,
  total_withdrawn numeric NOT NULL DEFAULT 0,
  stripe_account_id text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.wallet ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own wallet" ON public.wallet FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own wallet" ON public.wallet FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own wallet" ON public.wallet FOR UPDATE USING (auth.uid() = user_id);

-- REVIEWS table
CREATE TABLE public.reviews (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  agent_id uuid NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  rating integer NOT NULL DEFAULT 5,
  comment text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view reviews" ON public.reviews FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert reviews" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = user_id);

-- AFFILIATE table
CREATE TABLE public.affiliate (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE,
  referral_code text NOT NULL UNIQUE,
  total_earning numeric NOT NULL DEFAULT 0,
  total_withdrawn numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.affiliate ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own affiliate" ON public.affiliate FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own affiliate" ON public.affiliate FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own affiliate" ON public.affiliate FOR UPDATE USING (auth.uid() = user_id);

-- REFERRALS table
CREATE TABLE public.referrals (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  referrer_id uuid NOT NULL,
  referred_user_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own referrals" ON public.referrals FOR SELECT USING (auth.uid() = referrer_id);
CREATE POLICY "System can insert referrals" ON public.referrals FOR INSERT WITH CHECK (true);

-- COMMISSIONS table
CREATE TABLE public.commissions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  type text NOT NULL DEFAULT 'subscription',
  source_id text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.commissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own commissions" ON public.commissions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can insert commissions" ON public.commissions FOR INSERT WITH CHECK (true);
CREATE POLICY "System can update commissions" ON public.commissions FOR UPDATE USING (auth.uid() = user_id);
