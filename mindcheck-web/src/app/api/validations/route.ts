import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole, writeAuditLog } from "@/lib/supabase/auth";

function computeSeverity(total: number): string {
  if (total <= 4) return "Minimal";
  if (total <= 9) return "Mild";
  if (total <= 14) return "Moderate";
  if (total <= 19) return "Moderately Severe";
  return "Severe";
}

export async function GET(request: Request) {
  const auth = await requireRole(["psychologist", "ml_engineer"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database admin client not configured." }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  let query = admin
    .from("screenings")
    .select(
      `
      id,
      answers,
      ai_scores,
      ai_total_score,
      ai_severity,
      total_word_count,
      avg_answer_words,
      filler_count,
      negative_word_count,
      positive_word_count,
      review_status,
      created_at,
      session_telemetry (
        session_code,
        detected_language,
        safety_flag_triggered,
        is_fallback,
        nv_scaler_loaded,
        inference_latency_ms
      ),
      clinical_validations (
        id,
        validator_id,
        true_scores,
        true_total_score,
        true_severity,
        confidence_level,
        crisis_flag,
        eligible_for_retraining,
        clinical_notes,
        revision_count,
        validated_at,
        updated_at
      )
    `,
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (status && status !== "all") {
    query = query.eq("review_status", status);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ screenings: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireRole(["psychologist"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database admin client not configured." }, { status: 500 });
  }

  const body = await request.json();
  const screeningId = String(body?.screening_id || "");
  const rawScores = body?.true_scores;
  const confidenceLevel = ["low", "medium", "high"].includes(body?.confidence_level)
    ? body.confidence_level
    : "medium";
  const crisisFlag = body?.crisis_flag === true;
  const eligibleForRetraining = body?.eligible_for_retraining === true;
  const clinicalNotes = typeof body?.clinical_notes === "string"
    ? body.clinical_notes.trim().slice(0, 2000)
    : null;

  if (
    !screeningId ||
    !Array.isArray(rawScores) ||
    rawScores.length !== 8 ||
    rawScores.some((n) => typeof n !== "number" || n < 0 || n > 3)
  ) {
    return NextResponse.json(
      { error: "screening_id and 8 integer true_scores (0-3) are required." },
      { status: 400 },
    );
  }

  const trueScores = rawScores.map((n: number) => Math.round(n));
  const trueTotal = trueScores.reduce((acc, v) => acc + v, 0);
  const trueSeverity = computeSeverity(trueTotal);

  const { data: existing } = await admin
    .from("clinical_validations")
    .select("id")
    .eq("screening_id", screeningId)
    .maybeSingle();

  let saved;
  let error;

  if (existing) {
    const res = await admin
      .from("clinical_validations")
      .update({
        validator_id: auth.profile.id,
        true_scores: trueScores,
        true_total_score: trueTotal,
        true_severity: trueSeverity,
        confidence_level: confidenceLevel,
        crisis_flag: crisisFlag,
        eligible_for_retraining: eligibleForRetraining,
        clinical_notes: clinicalNotes,
      })
      .eq("id", existing.id)
      .select()
      .single();
    saved = res.data;
    error = res.error;
  } else {
    const res = await admin
      .from("clinical_validations")
      .insert({
        screening_id: screeningId,
        validator_id: auth.profile.id,
        true_scores: trueScores,
        true_total_score: trueTotal,
        true_severity: trueSeverity,
        confidence_level: confidenceLevel,
        crisis_flag: crisisFlag,
        eligible_for_retraining: eligibleForRetraining,
        clinical_notes: clinicalNotes,
      })
      .select()
      .single();
    saved = res.data;
    error = res.error;
  }

  if (error || !saved) {
    return NextResponse.json({ error: error?.message || "Failed to save validation." }, { status: 500 });
  }

  await writeAuditLog({
    actorId: auth.profile.id,
    actorRole: auth.profile.role,
    action: existing ? "VALIDATION_EDITED" : "VALIDATION_SUBMITTED",
    targetTable: "clinical_validations",
    targetId: saved.id,
    metadata: {
      screening_id: screeningId,
      true_total_score: trueTotal,
      true_severity: trueSeverity,
      crisis_flag: crisisFlag,
      eligible_for_retraining: eligibleForRetraining,
    },
  });

  return NextResponse.json({ validation: saved });
}
