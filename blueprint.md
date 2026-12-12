# MindCheck Blueprint

Dokumen ini menjelaskan struktur lengkap dan arsitektur dari repositori MindCheck. Aplikasi ini dibagi menjadi dua bagian utama: **Frontend (Next.js)** dan **Backend (Flask + PyTorch)**.

---

## 📂 Struktur Repositori

```text
MindCheck/
├── NOTEBOOK&MODEL/
│   ├── DAIC_WOZ_REG.ipynb           # 📓 Notebook utama: EDA, ekstraksi fitur DAIC-WOZ, training, dan evaluasi model
│   └── Copy_of_NLP_AOL.ipynb        # 📓 Notebook eksperimen awal
│                                    #    (model.pt tidak disimpan di repo; ada di HF Hub JAH17/DAICWOZ-MPNet)
│
├── backend/
│   ├── app.py                       # ⚙️ Flask API Server: memuat model dan melayani /health & /predict
│   ├── preprocessing.py             # 🧹 Pembersihan teks (slang, stopword, lemmatisasi) yang sama dengan saat training
│   ├── requirements.txt             # 📦 Python Dependencies (torch, flask, transformers, nltk, gunicorn, dll)
│   ├── Dockerfile                   # 🐳 Image Docker untuk Hugging Face Space (gunicorn di port 7860)
│   └── SPACE_README.md              # 🏷️ README + metadata untuk Hugging Face Space (sdk: docker)
│
├── mindcheck-web/                   # 🖥️ Frontend Directory (Next.js)
│   ├── next.config.ts               # ⚙️ Konfigurasi Next.js
│   ├── postcss.config.mjs           # 🎨 Konfigurasi PostCSS / Tailwind CSS
│   ├── eslint.config.mjs            # 🧪 Konfigurasi ESLint
│   ├── tsconfig.json                # 🛠️ Konfigurasi TypeScript
│   ├── package.json                 # 📜 Daftar dependencies JavaScript dan script npm (dev, build, start)
│   │
│   └── src/
│       └── app/                     # 🛣️ Next.js App Router
│           ├── globals.css          # 💅 Global CSS & Tailwind Directives
│           ├── layout.tsx           # 🧩 Root Layout: struktur HTML utama semua halaman
│           ├── page.tsx             # 🏠 Landing Page (/)
│           ├── chat/page.tsx        # 💬 Chatbot Interface (/chat): wawancara 8 pertanyaan
│           ├── result/page.tsx      # 📊 Result Page (/result): skor PHQ-8, severity, dan rekomendasi
│           ├── history/page.tsx     # 🕰️ History Page (/history): riwayat screening di localStorage
│           └── api/predict/route.ts # 🔌 API Proxy: meneruskan request ke backend Flask (FLASK_BACKEND_URL)
│
├── README.md                        # 📖 Dokumentasi utama proyek
├── blueprint.md                     # 🗺️ Dokumentasi struktur direktori (file ini)
└── example_answers.md               # 📝 Skenario jawaban contoh untuk testing chatbot
```

---

## 🧩 Penjelasan Komponen

### 1. 🧠 AI Model (`model.pt` di Hugging Face Hub)
Ini adalah *core* kecerdasan buatan dari aplikasi. Model dibangun menggunakan arsitektur `sentence-transformers/all-mpnet-base-v2` yang di-finetune dengan dataset **DAIC-WOZ** (class `MultiOutputTransformer` di `DAIC_WOZ_REG.ipynb`).
Model menerima 2 bentuk input:
- **Teks transkrip** yang sudah dibersihkan dan di-lemmatize, lalu di-tokenisasi menjadi `input_ids` dan `attention_mask` dengan strategi pemotongan Head-Tail (256 token awal + 256 token akhir).
- **Fitur tambahan** berupa vektor 18 dimensi (tag non-verbal, jumlah *filler words*, panjang jawaban, rasio kata negatif/positif).

Model memakai **CLS pooling** dan satu MLP head dengan **9 output**: 8 skor item PHQ-8 (0–3) dan skor total. Backend memakai 8 skor item, lalu menjumlahkannya menjadi skor total 0–24.

File `model.pt` (±418 MB) disimpan di repo model Hugging Face `JAH17/DAICWOZ-MPNet` dan diunduh backend saat start.

### 2. ⚙️ Backend API (`backend/`)
Ditulis menggunakan **Python** dan **Flask**. Bertugas sebagai jembatan antara aplikasi web dan model AI.
- Membaca request JSON berisi 8 jawaban teks dari user.
- Menggabungkannya menjadi satu transkrip.
- Membersihkan teks dengan `preprocessing.py` (sama seperti saat training) dan mengekstrak 18 fitur tambahan dengan `extract_nv_features`.
- Menjalankan inferensi model PyTorch di CPU.
- Mengembalikan response JSON berisi skor per item, skor total, kategori depresi (Minimal – Severe), serta kata negatif/positif dan jumlah *filler words* yang terdeteksi.
- Lokal: berjalan di **port 8000** (`python app.py`). Di Hugging Face Space: dijalankan dengan **gunicorn di port 7860**.

### 3. 🖥️ Frontend Web (`mindcheck-web/`)
Ditulis menggunakan **Next.js (App Router)**, **TypeScript**, dan **Tailwind CSS**, di-deploy ke **Vercel**.
- **`/` (Landing Page):** Penjelasan aplikasi, edukasi tentang tes PHQ-8, dan cara kerja.
- **`/chat` (Screening Interface):** Menyimulasikan wawancara klinis dengan 8 pertanyaan terbuka. Terdapat *fallback scoring* berbasis keyword & sentimen yang aktif otomatis jika backend AI tidak bisa dijangkau.
- **`/api/predict` (API Proxy):** Frontend tidak memanggil Flask langsung, melainkan route internal Next.js ini, yang meneruskannya ke `FLASK_BACKEND_URL` (default `http://127.0.0.1:8000`). Route ini punya timeout 55 detik untuk menangani Space yang sedang "bangun".
- **Data Storage:** Riwayat hasil disimpan lokal di browser menggunakan `localStorage` (`mindcheck_latest_result` dan `mindcheck_history`). Tidak ada database cloud demi privasi.
