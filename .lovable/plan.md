
## Pelan Pelaksanaan AgroSpace Upgrade

### Fasa 1: Harga Pasaran Live (Web Scraping MPOB/BERNAS)
- Update edge function `market-prices` untuk scrape data sebenar dari:
  - **MPOB** (befriso.mpob.gov.my) — harga FFB sawit terkini
  - **BERNAS** — harga padi semasa
- Fallback ke data contoh jika scraping gagal
- Cache data selama 1 jam untuk elak rate limiting

### Fasa 2: Universal Crop Doctor (Vision AI)
- Update edge function `ai-scan` dengan prompt baru untuk sokongan semua tanaman
- Tambah pemilihan kategori tanaman sebelum scan (Padi, Sawit, Sayur, Buah, Bunga)
- Output: Nama Penyakit, Tahap Serius, Cadangan Rawatan (jenama Malaysia), Tindakan Segera
- Bahasa Melayu Santai/Kampung dalam respons AI
- Simpan sejarah scan ke `scan_history`
- Update UI halaman ScanTanaman.tsx

### Fasa 3: Marketplace — Nurseri & Bengkel
- Tambah kategori baru dalam agents: "Nurseri" dan "Bengkel"
- Butang "SOS Rosak" pada Dashboard — cari 3 bengkel terdekat
- Update halaman ServisSawah.tsx dengan kategori baru
- Integrasi cadangan "Nurseri Terdekat" dalam Smart Farm Planner

### Fail yang akan diubah:
- `supabase/functions/market-prices/index.ts` (scraping)
- `supabase/functions/ai-scan/index.ts` (universal crop doctor)
- `src/pages/ScanTanaman.tsx` (UI crop doctor)
- `src/pages/HargaPasaran.tsx` (live ticker)
- `src/pages/ServisSawah.tsx` (nurseri & bengkel)
- `src/pages/Index.tsx` (SOS button)
- `src/components/SmartFarmPlanner.tsx` (nurseri suggestion)
