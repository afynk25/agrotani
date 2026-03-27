
-- Add pengalaman and jenis_sawah to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pengalaman integer NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS jenis_sawah text NOT NULL DEFAULT 'air';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;

-- Create tanaman_cycle table
CREATE TABLE public.tanaman_cycle (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  tanah_id uuid REFERENCES public.tanah(id) ON DELETE CASCADE,
  tarikh_mula date NOT NULL DEFAULT CURRENT_DATE,
  fasa_semasa text NOT NULL DEFAULT 'penyediaan',
  progress_percent integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'aktif',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.tanaman_cycle ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own cycles" ON public.tanaman_cycle FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own cycles" ON public.tanaman_cycle FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own cycles" ON public.tanaman_cycle FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own cycles" ON public.tanaman_cycle FOR DELETE USING (auth.uid() = user_id);

-- Create aktiviti table
CREATE TABLE public.aktiviti (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cycle_id uuid NOT NULL REFERENCES public.tanaman_cycle(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  jenis text NOT NULL DEFAULT '',
  tarikh date NOT NULL DEFAULT CURRENT_DATE,
  kos numeric NOT NULL DEFAULT 0,
  nota text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.aktiviti ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own aktiviti" ON public.aktiviti FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own aktiviti" ON public.aktiviti FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own aktiviti" ON public.aktiviti FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own aktiviti" ON public.aktiviti FOR DELETE USING (auth.uid() = user_id);
