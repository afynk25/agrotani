
-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- PROFILES TABLE
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  nama TEXT NOT NULL DEFAULT '',
  negeri TEXT NOT NULL DEFAULT '',
  jenis_tanaman TEXT NOT NULL DEFAULT 'padi',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, nama)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- TANAH TABLE
CREATE TABLE public.tanah (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nama_lot TEXT NOT NULL DEFAULT '',
  keluasan NUMERIC NOT NULL DEFAULT 0,
  koordinat JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.tanah ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own tanah" ON public.tanah FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tanah" ON public.tanah FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tanah" ON public.tanah FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own tanah" ON public.tanah FOR DELETE USING (auth.uid() = user_id);

-- HASIL TABLE
CREATE TABLE public.hasil (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  keluasan NUMERIC NOT NULL DEFAULT 0,
  hasil_kg NUMERIC NOT NULL DEFAULT 0,
  pendapatan_rm NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.hasil ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own hasil" ON public.hasil FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own hasil" ON public.hasil FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own hasil" ON public.hasil FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own hasil" ON public.hasil FOR DELETE USING (auth.uid() = user_id);

-- KOS TABLE
CREATE TABLE public.kos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL DEFAULT '',
  jumlah_rm NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.kos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own kos" ON public.kos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own kos" ON public.kos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own kos" ON public.kos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own kos" ON public.kos FOR DELETE USING (auth.uid() = user_id);

-- ZAKAT TABLE
CREATE TABLE public.zakat (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hasil NUMERIC NOT NULL DEFAULT 0,
  kos NUMERIC NOT NULL DEFAULT 0,
  zakat_rm NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.zakat ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own zakat" ON public.zakat FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own zakat" ON public.zakat FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own zakat" ON public.zakat FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own zakat" ON public.zakat FOR DELETE USING (auth.uid() = user_id);

-- CHAT HISTORY TABLE
CREATE TABLE public.chat_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own chats" ON public.chat_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own chats" ON public.chat_history FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own chats" ON public.chat_history FOR DELETE USING (auth.uid() = user_id);

-- SCAN HISTORY TABLE
CREATE TABLE public.scan_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT,
  masalah TEXT,
  cadangan TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.scan_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own scans" ON public.scan_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own scans" ON public.scan_history FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Storage bucket for plant scan images
INSERT INTO storage.buckets (id, name, public) VALUES ('plant-scans', 'plant-scans', true);
CREATE POLICY "Users can upload scan images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'plant-scans' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Scan images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'plant-scans');
