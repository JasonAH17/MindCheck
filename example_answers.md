# MindCheck — Example Answers for Testing

Berikut 3 skenario contoh jawaban yang bisa kamu coba di chatbot.
Buka **http://localhost:3000** → klik **Start Screening** → jawab 8 pertanyaan.

---

## 🟢 Skenario 1: Minimal Depression (Expected Score: 0-4)

| # | Question | Answer (copy-paste or type) |
|---|----------|-----------------------------|
| 1 | Little interest or pleasure? | Not at all. I've been enjoying my hobbies and spending time with friends as usual. |
| 2 | Feeling down or depressed? | No, I've been feeling pretty good lately. Life has been going well. |
| 3 | Trouble sleeping? | Not at all. I sleep well every night and wake up feeling refreshed. |
| 4 | Tired or little energy? | I feel energetic and motivated most days. I exercise regularly. |
| 5 | Poor appetite or overeating? | My appetite is normal. I eat three healthy meals a day. |
| 6 | Feeling bad about yourself? | No, I feel good about myself and my accomplishments. |
| 7 | Trouble concentrating? | Not at all. I can focus well on my work and reading. |
| 8 | Moving slowly or being restless? | No, I feel normal. My energy level is consistent throughout the day. |

**Expected result**: Total score ≈ 0-4, Severity = **Minimal** 🟢

---

## 🟡 Skenario 2: Moderate Depression (Expected Score: 10-14)

| # | Question | Answer (copy-paste or type) |
|---|----------|-----------------------------|
| 1 | Little interest or pleasure? | More than half the days I just don't feel like doing anything. Things I used to enjoy don't interest me anymore. |
| 2 | Feeling down or depressed? | I feel sad and hopeless quite often. Several days a week I just feel down and empty inside. |
| 3 | Trouble sleeping? | Nearly every day I struggle with sleep. I wake up at 3am and can't fall back asleep. I feel exhausted. |
| 4 | Tired or little energy? | I'm tired all the time. Even small tasks feel overwhelming and I have to push myself to get through the day. |
| 5 | Poor appetite or overeating? | Several days I just don't feel like eating. I've been skipping meals and lost some weight. |
| 6 | Feeling bad about yourself? | I often feel like a failure. I keep thinking about all the things I should have done better. I feel worthless sometimes. |
| 7 | Trouble concentrating? | More than half the days I can't focus. I read the same paragraph over and over. My mind keeps wandering. |
| 8 | Moving slowly or being restless? | Several days I notice I'm moving slower than usual. Everything feels like it takes more effort. |

**Expected result**: Total score ≈ 10-14, Severity = **Moderate** 🟡

---

## 🔴 Skenario 3: Severe Depression (Expected Score: 18-24)

| # | Question | Answer (copy-paste or type) |
|---|----------|-----------------------------|
| 1 | Little interest or pleasure? | Nearly every day I feel numb. Nothing brings me joy anymore. I've stopped doing everything I used to love. I feel empty and hopeless. |
| 2 | Feeling down or depressed? | I feel depressed and miserable constantly. Every day feels like a struggle. I feel worthless and hopeless about the future. I can't see things getting better. |
| 3 | Trouble sleeping? | I barely sleep at all. Nearly every night I lie awake feeling anxious and overwhelmed. When I do sleep, I have terrible nightmares. I'm exhausted all the time. |
| 4 | Tired or little energy? | I have absolutely no energy. Nearly every day I can barely get out of bed. Even taking a shower feels exhausting. I feel completely drained and useless. |
| 5 | Poor appetite or overeating? | I've completely lost my appetite. Nearly every day I force myself to eat but nothing tastes good. I've lost a lot of weight and feel weak. |
| 6 | Feeling bad about yourself? | I hate myself. Nearly every day I feel like a complete failure and a burden to everyone around me. I feel guilty about everything and ashamed of who I am. |
| 7 | Trouble concentrating? | I can't concentrate on anything at all. Nearly every day my mind is foggy and confused. I can't make simple decisions. I feel like I'm losing my mind. |
| 8 | Moving slowly or being restless? | Nearly every day I feel like I'm moving through mud. Everything is slow and heavy. Sometimes I just sit and stare at nothing for hours. People have noticed and asked if I'm okay. |

**Expected result**: Total score ≈ 18-24, Severity = **Severe** 🔴

---

## 💡 Tips

- Kamu bisa **klik chip cepat** ("Not at all", "Several days", dll.) atau **ketik jawaban sendiri** di text input
- Jawaban bebas dalam bahasa Inggris — model dilatih pada data wawancara DAIC-WOZ
- Kalau Flask backend belum jalan, chatbot tetap berfungsi pakai **keyword matching** sebagai fallback
- Untuk hasil paling akurat, jalankan Flask backend dulu:
  ```bash
  cd backend
  pip install -r requirements.txt
  python app.py
  ```
- Setelah selesai, klik **Save Results** untuk simpan ke history
- Buka **History** untuk lihat semua screening sebelumnya
