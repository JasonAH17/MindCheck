# MindCheck

**MindCheck** adalah aplikasi web *full-stack* untuk skrining awal gejala depresi berbasis kerangka klinis **PHQ-8** dengan pendekatan wawancara terbuka (*conversational screening*) dan validasi *Human-in-the-Loop*.

Berbeda dengan formulir pilihan ganda yang kaku, pengguna cukup menjawab 8 pertanyaan terbuka dengan kalimat sendiri. Jawaban tersebut dievaluasi menggunakan model *Deep Learning* **MPNet** yang telah di-*fine-tune* pada korpus wawancara klinis **DAIC-WOZ** untuk mengestimasi skor per butir PHQ-8 (`0–3`) dan total skor keparahan (`0–24`).

> **Disclaimer Medis:** MindCheck adalah prototipe akademik dan alat refleksi/skrining awal, **bukan alat diagnosis medis**. Hasil estimasi tidak menggantikan penilaian psikolog atau psikiater berlisensi. Jika Anda berada dalam kondisi darurat, segera hubungi layanan darurat setempat (`119` / `112` di Indonesia) atau tenaga kesehatan profesional.

---

## Live Deployment

| Komponen | Platform | Tautan |
| :--- | :--- | :--- |
| **Web Aplikasi (Frontend & API Proxy)** | Vercel | [mind-check-pearl.vercel.app](https://mind-check-pearl.vercel.app) |
| **Backend Inference Server (Flask + PyTorch)** | Hugging Face Docker Space | [huggingface.co/spaces/Expanic/MindCheck](https://huggingface.co/spaces/Expanic/MindCheck) (`https://expanic-mindcheck.hf.space`) |
| **Model Weights (`model.pt`)** | Hugging Face Model Hub | `JAH17/DAICWOZ-MPNet` *(private repository)* |
| **Database & Authentication** | Supabase | PostgreSQL + Supabase Auth + Row Level Security (RLS) |

> *Catatan: Hugging Face Space versi gratis akan masuk mode sleep setelah 48 jam tidak digunakan. Buka endpoint `/health` beberapa menit sebelum demo agar server model sudah aktif.*

---

## Latar Belakang

Gejala depresi memengaruhi kualitas tidur, konsentrasi, energi, pola makan, hingga aktivitas sehari-hari. Namun, banyak individu menunda skrining awal karena stigma, rasa canggung saat bercerita, serta format kuesioner klinis tradisional yang terasa terlalu kaku.

**MindCheck** dikembangkan untuk proyek mata kuliah **COMP6100001 Software Engineering (Project AOL)** guna menjembatani hambatan tersebut dengan tiga prinsip utama:
1. **Ekspresif & Terstruktur:** Pengguna dapat bercerita bebas terhadap 8 pertanyaan berbasis PHQ-8 secara anonim tanpa harus membuat akun.
2. **Privasi sebagai Standar (UU PDP No. 27 Tahun 2022):** Secara default, teks jawaban tidak disimpan di server. Penyimpanan anonim hanya aktif jika pengguna menyetujui *opt-in consent* terpisah.
3. **Human-in-the-Loop & Akuntabilitas:** Menyediakan **Team Portal** berbasis peran (*Role-Based Access Control*) agar Tim Psikologi dapat memverifikasi *True Label*, Tim ML dapat memantau akurasi (*Live MAE*) dan *Domain Drift*, serta Tim IT/ComSec dapat mengelola akses dan jejak audit keamanan.

---

## Fitur Utama

### Pengguna Publik (Tanpa Login)
- **Dual Opt-In Informed Consent:** Persetujuan wajib non-diagnostik (18+) dan persetujuan opsional terpisah untuk penyimpanan anonim demi validasi kualitas.
- **Wawancara PHQ-8 Interaktif (`/chat`):** 8 pertanyaan terbuka dengan respons mobile-friendly (`100dvh`) dan counter kata real-time.
- **Validasi Input 3 Lapis + Abstention:**
  - *Layer 1 (UI Guard):* Menolak jawaban terlalu pendek (`< 3` kata), *keyboard mash / gibberish*, dan jawaban duplikat.
  - *Layer 2 (Server Abstention):* Validasi ulang di server (`HTTP 422`) tanpa memaksa skor palsu.
  - *Layer 3 (Local MPNet Semantic Check):* Mendeteksi kalimat *out-of-topic* secara lokal memakai *cosine similarity* MPNet tanpa API LLM eksternal.
- **Hasil Skrining & Riwayat Lokal (`/result`, `/history`):** Breakdown skor per butir, kategori keparahan, *safety banner* otomatis jika terdeteksi sinyal bahaya, serta penyimpanan riwayat di `localStorage`.
- **Halaman Edukasi & Kontak (`/faq`, `#contact`):** Panduan psikologi & *coping* (14 pertanyaan) serta form *Contact Us*.

### Team Portal Berbasis Peran (`/login` & `/dashboard`)
- **Tim IT / ComSec (`it_admin`):** Provisioning akun tim ahli (*public sign-up* dinonaktifkan), manajemen role & status (`active`/`suspended`/`revoked`), monitoring `session_telemetry` **tanpa teks jawaban**, dan `audit_logs` *append-only*.
- **Tim Validasi Psikologi (`psychologist`):** Meninjau antrean jawaban opt-in anonim, mengisi dan merevisi **True Label** PHQ-8 (`0–3` per butir), catatan klinis, `crisis_flag`, dan kelayakan *retraining*.
- **Tim ML (`ml_engineer`):** Memantau **Live MAE**, *Mean Bias*, *Severity Match Rate*, **Domain Shift bahasa**, *Drift Alerts*, registry versi model, dan ekspor dataset tervalidasi ke CSV.
- **Keamanan Login (`v1.2.5`):** Proteksi server-side anti-SQL Injection, anti-XSS, *rate limiting* brute-force (`HTTP 429`), HTTP Security Headers, dan pencatatan insiden otomatis ke `audit_logs`.

---

## Tech Stack & Arsitektur

```text
Browser (Desktop / Mobile)
   |
   v
Vercel : Next.js 16 (App Router, TypeScript, Tailwind CSS)
   |-- /api/predict --------------> Hugging Face Docker Space (Flask + PyTorch MPNet)
   |                                  |-- preprocessing.py (NLTK lemmatization & slang)
   |                                  |-- Layer 3 MPNet Semantic Relevance Check
   |                                  |-- model.pt (JAH17/DAICWOZ-MPNet)
   |
   |-- /api/auth, /api/admin,
       /api/validations, /api/ml -> Supabase (PostgreSQL + Auth + RLS)
```

| Layer | Teknologi |
| :--- | :--- |
| **Frontend & API Proxy** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| **Backend Inference** | Python 3.10, Flask 3.1, Gunicorn, PyTorch, Hugging Face `transformers`, NLTK, NumPy |
| **Model AI** | `sentence-transformers/all-mpnet-base-v2` (*fine-tuned* Multi-Output Regressor pada DAIC-WOZ) |
| **Database & Auth** | Supabase PostgreSQL (7 tabel + view `ml_drift_monitoring`), `@supabase/ssr`, Row Level Security (RLS) |
| **Deployment** | Vercel (Frontend), Hugging Face Docker Space (Backend CPU), Supabase Cloud (`ap-southeast-1`) |

---

## Dataset

Model dilatih menggunakan **DAIC-WOZ Database** (*Distress Analysis Interview Corpus - Wizard of Oz*) dari *Institute for Creative Technologies, University of Southern California (USC)*. MindCheck memanfaatkan transkrip teks wawancara klinis beserta label skor PHQ-8.

Untuk melatih ulang model dengan data asli:
1. Kunjungi [DAIC-WOZ (USC ICT)](http://dcapswoz.ict.usc.edu/).
2. Setujui *End User License Agreement* (EULA) untuk riset non-komersial.
3. Unduh dataset sesuai akses yang diberikan USC ICT.

---

## Keterbatasan & Kelemahan Sistem

Sebagai proyek rekayasa perangkat lunak yang transparan, MindCheck memiliki beberapa keterbatasan yang perlu dipahami:

1. **Keterbatasan Bahasa & Domain Shift (Utama):**
   Model MPNet dilatih sepenuhnya pada korpus **DAIC-WOZ berbahasa Inggris**. Jawaban dalam **Bahasa Indonesia** atau campuran (*code-switching*) tetap diterima aplikasi, namun berpotensi memiliki akurasi lebih rendah akibat *cross-lingual domain shift*. MindCheck memitigasi hal ini dengan deteksi bahasa otomatis, catatan transparan di halaman hasil, serta fitur validasi *True Label* Psikologi dan monitoring *Domain Shift* di dashboard Tim ML.
2. **Fitur Non-Verbal Audio Tidak Tersedia:**
   Pada dataset DAIC-WOZ asli, beberapa fitur non-verbal berasal dari transkrip audio (seperti jeda bicara, tawa, dan helaan napas). Pada wawancara berbasis ketikan teks, fitur audio tersebut bernilai nol sehingga inferensi bergantung pada semantik teks dan fitur leksikal.
3. **Bukan Pengganti Evaluasi Klinis:**
   PHQ-8 tidak mencakup butir penilaian ide bunuh diri (berbeda dengan PHQ-9). Deteksi sinyal bahaya (*Safety Flag*) berbasis kata kunci bersifat pencegahan awal dan tidak menjamin seluruh risiko krisis teridentifikasi.
4. **Cold Start Server Model:**
   Pada tier gratis Hugging Face Space, permintaan pertama setelah server *sleep* membutuhkan waktu bangun sekitar 30 hingga 60 detik. Jika server tidak terjangkau, sistem memiliki *fallback* berbasis kata kunci lokal dengan pemberitahuan jelas di UI.

---

## Cara Penggunaan & Menjalankan Secara Lokal

### Prasyarat
- **Git** & **Node.js 20+** (`npm`)
- **Python 3.10** (disarankan menggunakan `venv` atau `uv`)
- Akun **Supabase** (opsional jika hanya ingin mencoba screening dasar tanpa Team Portal)

### 1. Clone Repositori
```bash
git clone https://github.com/JasonAH17/MindCheck.git
cd MindCheck
```

### 2. Jalankan Backend API (Flask + PyTorch)
1. Masuk ke folder `backend` dan buat *virtual environment*:
   ```bash
   cd backend
   python3.10 -m venv .venv

   # macOS / Linux
   source .venv/bin/activate

   # Windows
   .venv\Scripts\activate
   ```
2. Install dependencies Python dan data NLTK:
   ```bash
   pip install -r requirements.txt
   python -m nltk.downloader wordnet omw-1.4 stopwords
   ```
   *(Catatan macOS Intel x86_64 dengan `torch 2.2.2`: pastikan menggunakan `numpy<2` dan `transformers<5` agar kompatibel).*
3. Sediakan file model `model.pt` dengan salah satu cara berikut:
   - Letakkan `model.pt` secara lokal di `NOTEBOOK&MODEL/model.pt`, **atau**
   - Set environment variable `HF_TOKEN` dengan token Hugging Face yang memiliki akses baca ke `JAH17/DAICWOZ-MPNet` agar model terunduh otomatis saat startup.
4. Jalankan server Flask (default berjalan di `http://127.0.0.1:8000`):
   ```bash
   python app.py
   ```
5. Verifikasi backend aktif dengan membuka `http://127.0.0.1:8000/health`.

### 3. Setup Database Supabase (Untuk Team Portal & Telemetry)
1. Buat project baru di [Supabase](https://supabase.com/dashboard).
2. Buka **SQL Editor**, jalankan seluruh isi file [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
3. *(Disarankan)* Di **Authentication → Sign In / Providers**, matikan **Allow new users to sign up** agar hanya `it_admin` yang dapat membuat akun tim ahli.

### 4. Jalankan Frontend Web (Next.js)
1. Buka terminal baru (biarkan terminal backend tetap berjalan) dan masuk ke folder `mindcheck-web`:
   ```bash
   cd mindcheck-web
   ```
2. Salin contoh konfigurasi environment dan isi dengan kredensial project kamu:
   ```bash
   cp .env.example .env.local
   ```
   Isi `.env.local`:
   ```env
   FLASK_BACKEND_URL=http://127.0.0.1:8000
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
   SUPABASE_SECRET_KEY=<secret-key>
   ```
3. Install dependencies dan jalankan development server:
   ```bash
   npm install
   npm run dev
   ```
4. Buka browser dan akses **`http://localhost:3000`**.

---

## Struktur Repositori

Penjelasan lebih rinci mengenai struktur folder dan alur kode tersedia di [`blueprint.md`](blueprint.md).

## Kontak Tim

Untuk pertanyaan, masukan, atau kolaborasi akademik terkait MindCheck:
- `jason.alexander@binus.ac.id`
- `muhammad.alghifari011@binus.ac.id`
