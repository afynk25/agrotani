
ALTER TABLE public.orders 
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid',
  ADD COLUMN IF NOT EXISTS earning numeric NOT NULL DEFAULT 0;
