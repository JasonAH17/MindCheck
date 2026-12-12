# 🧠 MindCheck

**MindCheck** adalah aplikasi web *full-stack* berbasis kecerdasan buatan (AI) yang dirancang untuk melakukan *screening* kesehatan mental (depresi) menggunakan standar kuisioner **PHQ-8** secara interaktif.

Alih-alih menyuruh pengguna mengisi formulir pilihan ganda yang kaku, MindCheck mensimulasikan sebuah **wawancara virtual**. Pengguna dapat mengetik jawaban secara bebas dan bercerita. Model *Deep Learning* di balik aplikasi ini akan menganalisa transkrip teks tersebut (baik secara semantik maupun dari ekstraksi fitur linguistik) untuk memprediksi skor keparahan depresi.

> ⚠️ MindCheck adalah alat *screening* untuk keperluan edukasi, bukan pengganti diagnosis profesional.

---

## 📊 Dataset: DAIC-WOZ
Model AI pada MindCheck dilatih menggunakan **DAIC-WOZ Database** (Distress Analysis Interview Corpus - Wizard of Oz).
Dataset ini dirilis oleh *Institute for Creative Technologies, University of Southern California (USC)*. Dataset DAIC-WOZ berisi rekaman audio, video, dan transkrip wawancara klinis ekstensif antara agen virtual (Ellie) dan pasien, lengkap dengan label skor kejiwaan PHQ-8.

MindCheck memanfaatkan data **transkrip teks** dari DAIC-WOZ untuk melatih model MPNet *multi-output regressor* agar mampu memahami pola bahasa, rasio sentimen negatif, dan penggunaan *filler words* dari orang yang mengalami gejala depresi.

---

## 🚀 Fitur Utama
* **Conversational Interface:** Wawancara 8 langkah berbasis pertanyaan terbuka.
* **AI-Powered Analysis:** Analisis teks menggunakan arsitektur MPNet dari *Hugging Face* yang di-*finetune* secara kustom.
* **Instant Dashboard:** Hasil prediksi langsung diakumulasi menjadi skor PHQ-8, kategori keparahan (Minimal hingga Severe), serta statistik deteksi kata negatif.
* **Privacy First:** History disimpan di `localStorage` perangkat pengguna, tanpa database cloud.
* **Graceful Fallback:** Jika server AI mati atau tidak bisa dijangkau, sistem otomatis beralih menggunakan algoritma *Keyword & Sentiment Matching* lokal yang tertanam di frontend.

---

## 🏗️ Arsitektur Deployment (v1)

```text
Browser ──► Vercel (Next.js, mindcheck-web/)
              │  /api/predict  (proxy, timeout 55 detik)
              ▼
            Hugging Face Space (Docker, backend/)  ──►  Flask + PyTorch
              │  saat start, unduh model.pt
              ▼
            Hugging Face Model Repo  JAH17/DAICWOZ-MPNet (private)
```

| Bagian | Platform | Folder |
|---|---|---|
| Frontend | Vercel | `mindcheck-web/` |
| Backend API | Hugging Face Space (Docker, CPU) | `backend/` |
| Model weights (`model.pt`) | Hugging Face Model Repo | — |

---

## 🛠️ Menjalankan di Komputer Sendiri

### 1. Request Dataset DAIC-WOZ (Opsional)
Hanya diperlukan untuk melatih ulang (*retrain*) model:
1. Kunjungi website resmi [DAIC-WOZ (USC ICT)](http://dcapswoz.ict.usc.edu/).
2. Tanda tangani *Data Use Agreement* (EULA) untuk keperluan riset non-komersial.
3. Setelah disetujui, kamu akan mendapat akses untuk mengunduh dataset.

### 2. Clone Repositori
```bash
git clone https://github.com/JasonAH17/MindCheck.git
cd MindCheck
```

### 3. Menjalankan Backend API (Flask)
1. Masuk ke folder `backend` dan buat *virtual environment*:
   ```bash
   cd backend
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # macOS/Linux
   source venv/bin/activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Sediakan model, pilih salah satu:
   - Taruh `model.pt` di `NOTEBOOK&MODEL/model.pt`, **atau**
   - Set environment variable `HF_TOKEN` berisi token Hugging Face yang punya akses baca ke `JAH17/DAICWOZ-MPNet`. Model akan diunduh otomatis.
4. Jalankan server (default di `http://127.0.0.1:8000`):
   ```bash
   python app.py
   ```
5. Cek: buka `http://127.0.0.1:8000/health`.

### 4. Menjalankan Frontend (Next.js)
1. Buka terminal baru (biarkan backend tetap menyala):
   ```bash
   cd mindcheck-web
   npm install
   npm run dev
   ```
2. Buka **`http://localhost:3000`**.

---

## ☁️ Deployment

### Backend ke Hugging Face Space
1. Upload isi folder `backend/` ke Space bertipe **Docker**:
   - `SPACE_README.md` → `README.md`
   - `Dockerfile`, `app.py`, `preprocessing.py`, `requirements.txt`
2. Di **Settings → Variables and secrets**, tambahkan secret `HF_TOKEN` (token *read* untuk `JAH17/DAICWOZ-MPNet`).
3. Tunggu build selesai, lalu cek `https://<space>.hf.space/health`.

### Frontend ke Vercel
1. Import repositori ini di Vercel.
2. **Root Directory:** `mindcheck-web`
3. **Environment Variable:** `FLASK_BACKEND_URL` = URL Space, misalnya `https://expanic-mindcheck.hf.space`
4. Deploy.

> 💡 Space gratis akan tidur setelah 48 jam tidak dipakai. Buka `/health` beberapa menit sebelum demo supaya backend sudah aktif.

---

## 📁 Struktur Aplikasi
Penjelasan detail setiap folder dan file ada di **[`blueprint.md`](blueprint.md)**.
