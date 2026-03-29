
CREATE TABLE public.ndvi_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  tanah_id uuid REFERENCES public.tanah(id) ON DELETE CASCADE,
  ndvi_value numeric NOT NULL DEFAULT 0,
  zone_index integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'sihat',
  koordinat jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.ndvi_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ndvi" ON public.ndvi_data FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own ndvi" ON public.ndvi_data FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own ndvi" ON public.ndvi_data FOR DELETE USING (auth.uid() = user_id);
