import { NextResponse } from "next/server";
import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

// A sleeping HF Space can take a while to wake up and load the model.
export const maxDuration = 60;

const FLASK_URL = (process.env.FLASK_BACKEND_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const HF_TOKEN = process.env.HF_SPACE_TOKEN;
const TIMEOUT_MS = 55_000;

const ID_WORDS = new Set([
  "saya", "aku", "tidak", "nggak", "gak", "ga", "yang", "dan", "atau", "dengan",
  "untuk", "karena", "merasa", "tidur", "makan", "lelah", "capek", "sedih", "hari",
  "sangat", "banget", "sering", "kadang", "selalu", "kurang", "lebih", "dalam",
]);

const EN_WORDS = new Set([
  "the", "and", "have", "been", "feel", "feeling", "sleep", "tired", "with",
  "that", "this", "from", "about", "days", "every", "not", "very", "just",
  "more", "less", "work", "energy", "focus", "mood", "lately", "usually",
]);

const SAFETY_REGEX =
  /\b(suicide|suicidal|kill myself|end my life|self[\s-]?harm|hurt myself|want to die|bunuh diri|akhiri hidup|mengakhiri hidup|ingin mati|mau mati|menyakiti diri)\b/i;

function detectLanguage(text: string): "en" | "id" | "mixed" | "unknown" {
  const tokens = text.toLowerCase().match(/[a-z]+/g) || [];
  if (tokens.length < 3) return "unknown";
  let idCount = 0;
  let enCount = 0;
  for (const t of tokens) {
    if (ID_WORDS.has(t)) idCount++;
    if (EN_WORDS.has(t)) enCount++;
  }
  if (idCount === 0 && enCount === 0) return "unknown";
  if (idCount > 0 && enCount > 0) {
    const ratio = Math.min(idCount, enCount) / Math.max(idCount, enCount);
    if (ratio >= 0.35) return "mixed";
  }
  return idCount > enCount ? "id" : "en";
}

function generateSessionCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `MC-${year}-${suffix}`;
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const sessionCode = generateSessionCode();

  try {
    const body = await request.json();
    const answers: unknown = body?.answers;
    const consentScreening = body?.consent_screening !== false;
    const consentResearch = body?.consent_research_storage === true;

    if (!consentScreening) {
      return NextResponse.json(
        { error: "Screening consent is required before submitting answers." },
        { status: 400 },
      );
    }

    if (
      !Array.isArray(answers) ||
      answers.length !== 8 ||
      answers.some((a) => typeof a !== "string" || !a.trim())
    ) {
      return NextResponse.json(
        { error: "Exactly 8 non-empty text answers are required." },
        { status: 400 },
      );
    }

    const cleanAnswers = answers.map((a) => a.trim().slice(0, 2000));
    const combinedText = cleanAnswers.join(" ");
    const detectedLanguage = detectLanguage(combinedText);
    const safetyFlagTriggered = SAFETY_REGEX.test(combinedText);
    const totalWordCount = combinedText.split(/\s+/).filter(Boolean).length;
    const avgAnswerWords = Number((totalWordCount / 8).toFixed(2));

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (HF_TOKEN) headers.Authorization = `Bearer ${HF_TOKEN}`;

    let res: Response;
    try {
      res = await fetch(`${FLASK_URL}/predict`, {
        method: "POST",
        headers,
        body: JSON.stringify({ answers: cleanAnswers }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (fetchErr) {
      const latency = Date.now() - startedAt;
      await logToSupabase({
        sessionCode,
        predictionStatus: "unavailable",
        detectedLanguage,
        consentScreening,
        consentResearch,
        safetyFlagTriggered,
        nvScalerLoaded: false,
        isFallback: true,
        latencyMs: latency,
      });

      const timedOut = fetchErr instanceof Error && fetchErr.name === "TimeoutError";
      return NextResponse.json(
        {
          error: timedOut
            ? "Prediction backend is still waking up. Please try again in a minute."
            : "Failed to connect to prediction backend. Is the Flask server running?",
          session_code: sessionCode,
          safety_flag_triggered: safetyFlagTriggered,
        },
        { status: timedOut ? 504 : 502 },
      );
    }

    const latencyMs = Date.now() - startedAt;

    if (!res.ok) {
      const errText = await res.text();
      await logToSupabase({
        sessionCode,
        predictionStatus: "unavailable",
        detectedLanguage,
        consentScreening,
        consentResearch,
        safetyFlagTriggered,
        nvScalerLoaded: false,
        isFallback: true,
        latencyMs,
      });
      return NextResponse.json(
        {
          error: `Flask backend error: ${errText}`,
          session_code: sessionCode,
          safety_flag_triggered: safetyFlagTriggered,
        },
        { status: res.status },
      );
    }

    const data = await res.json();

    const savedForValidation = await logToSupabase({
      sessionCode,
      predictionStatus: "ok",
      detectedLanguage,
      consentScreening,
      consentResearch,
      safetyFlagTriggered,
      nvScalerLoaded: data?.nv_scaler_loaded === true,
      isFallback: false,
      latencyMs,
      screeningPayload: consentResearch
        ? {
            answers: cleanAnswers,
            aiScores: data.scores,
            aiTotalScore: data.total_score,
            aiSeverity: data.severity?.label || "Minimal",
            totalWordCount,
            avgAnswerWords,
            fillerCount: data.filler_count ?? 0,
            negativeWordCount: Array.isArray(data.negative_words)
              ? data.negative_words.length
              : 0,
            positiveWordCount: Array.isArray(data.positive_words)
              ? data.positive_words.length
              : 0,
          }
        : undefined,
    });

    return NextResponse.json({
      ...data,
      session_code: sessionCode,
      detected_language: detectedLanguage,
      safety_flag_triggered: safetyFlagTriggered,
      saved_for_validation: savedForValidation,
    });
  } catch (error) {
    console.error("Proxy error:", error);
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }
}

async function logToSupabase(params: {
  sessionCode: string;
  predictionStatus: "ok" | "insufficient_input" | "unsupported_language" | "unavailable" | "invalid_request";
  detectedLanguage: string;
  consentScreening: boolean;
  consentResearch: boolean;
  safetyFlagTriggered: boolean;
  nvScalerLoaded: boolean;
  isFallback: boolean;
  latencyMs: number;
  screeningPayload?: {
    answers: string[];
    aiScores: number[];
    aiTotalScore: number;
    aiSeverity: string;
    totalWordCount: number;
    avgAnswerWords: number;
    fillerCount: number;
    negativeWordCount: number;
    positiveWordCount: number;
  };
}): Promise<boolean> {
  const admin = createAdminClient();
  if (!admin) return false;

  try {
    const [{ data: activeModel }, { data: activeQuestions }] = await Promise.all([
      admin.from("model_versions").select("id").eq("is_active", true).maybeSingle(),
      admin.from("question_sets").select("id").eq("is_active", true).limit(1).maybeSingle(),
    ]);

    const { data: telemetry, error: telErr } = await admin
      .from("session_telemetry")
      .insert({
        session_code: params.sessionCode,
        model_version_id: activeModel?.id ?? null,
        prediction_status: params.predictionStatus,
        detected_language: params.detectedLanguage,
        consent_screening: params.consentScreening,
        consent_research_storage: params.consentResearch,
        safety_flag_triggered: params.safetyFlagTriggered,
        nv_scaler_loaded: params.nvScalerLoaded,
        is_fallback: params.isFallback,
        inference_latency_ms: params.latencyMs,
      })
      .select("id")
      .single();

    if (telErr || !telemetry) {
      console.error("Telemetry insert error:", telErr?.message);
      return false;
    }

    if (params.consentResearch && params.screeningPayload) {
      const p = params.screeningPayload;
      const { error: scrErr } = await admin.from("screenings").insert({
        telemetry_id: telemetry.id,
        model_version_id: activeModel?.id ?? null,
        question_set_id: activeQuestions?.id ?? null,
        answers: p.answers,
        ai_scores: p.aiScores,
        ai_total_score: p.aiTotalScore,
        ai_severity: p.aiSeverity,
        total_word_count: p.totalWordCount,
        avg_answer_words: p.avgAnswerWords,
        filler_count: p.fillerCount,
        negative_word_count: p.negativeWordCount,
        positive_word_count: p.positiveWordCount,
        review_status: params.safetyFlagTriggered ? "flagged" : "pending",
      });

      if (scrErr) {
        console.error("Screening insert error:", scrErr.message);
        return false;
      }
      return true;
    }

    return false;
  } catch (err) {
    console.error("Supabase logging error:", err);
    return false;
  }
}
