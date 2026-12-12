import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole, writeAuditLog } from "@/lib/supabase/auth";

export async function GET(request: Request) {
  const auth = await requireRole(["ml_engineer", "it_admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database admin client not configured." }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const exportFormat = searchParams.get("export");

  if (exportFormat === "csv") {
    if (auth.profile.role !== "ml_engineer") {
      return NextResponse.json({ error: "Only ML Engineers can export training datasets." }, { status: 403 });
    }

    const { data: rows, error } = await admin
      .from("ml_drift_monitoring")
      .select("*")
      .eq("eligible_for_retraining", true)
      .order("screened_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const header = [
      "session_code",
      "screened_at",
      "model_version",
      "detected_language",
      "avg_answer_words",
      "ai_total_score",
      "ai_severity",
      "true_total_score",
      "true_severity",
      "score_diff",
      "abs_error",
      "severity_match",
    ];

    const csvLines = [
      header.join(","),
      ...(rows ?? []).map((r) =>
        header
          .map((key) => {
            const val = (r as Record<string, unknown>)[key];
            const str = val === null || val === undefined ? "" : String(val);
            return `"${str.replace(/"/g, '""')}"`;
          })
          .join(","),
      ),
    ];

    await writeAuditLog({
      actorId: auth.profile.id,
      actorRole: auth.profile.role,
      action: "DATASET_EXPORTED",
      targetTable: "ml_drift_monitoring",
      metadata: { row_count: (rows ?? []).length, format: "csv" },
    });

    return new NextResponse(csvLines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="mindcheck_verified_dataset_${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  const [driftRes, modelsRes, telRes] = await Promise.all([
    admin
      .from("ml_drift_monitoring")
      .select("*")
      .order("screened_at", { ascending: false })
      .limit(200),
    admin
      .from("model_versions")
      .select("*")
      .order("created_at", { ascending: false }),
    admin
      .from("session_telemetry")
      .select("prediction_status, detected_language, is_fallback, inference_latency_ms")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const rows = driftRes.data ?? [];
  const validated = rows.filter((r) => r.true_total_score !== null);
  const mae =
    validated.length > 0
      ? Number(
          (
            validated.reduce((s, r) => s + Number(r.abs_error || 0), 0) /
            validated.length
          ).toFixed(2),
        )
      : null;
  const meanBias =
    validated.length > 0
      ? Number(
          (
            validated.reduce((s, r) => s + Number(r.score_diff || 0), 0) /
            validated.length
          ).toFixed(2),
        )
      : null;
  const severityMatchRate =
    validated.length > 0
      ? Math.round(
          (validated.filter((r) => r.severity_match).length / validated.length) * 100,
        )
      : null;
  const driftAlerts = validated.filter((r) => r.drift_alert).length;

  const langCounts: Record<string, number> = {};
  for (const t of telRes.data ?? []) {
    const lang = t.detected_language || "unknown";
    langCounts[lang] = (langCounts[lang] || 0) + 1;
  }

  const avgWords =
    rows.length > 0
      ? Number(
          (
            rows.reduce((s, r) => s + Number(r.avg_answer_words || 0), 0) / rows.length
          ).toFixed(1),
        )
      : null;

  return NextResponse.json({
    summary: {
      total_screenings: rows.length,
      validated_count: validated.length,
      retraining_eligible: rows.filter((r) => r.eligible_for_retraining).length,
      mae,
      mean_bias: meanBias,
      severity_match_rate: severityMatchRate,
      drift_alerts: driftAlerts,
      avg_answer_words: avgWords,
      language_distribution: langCounts,
    },
    models: modelsRes.data ?? [],
    records: rows,
  });
}
