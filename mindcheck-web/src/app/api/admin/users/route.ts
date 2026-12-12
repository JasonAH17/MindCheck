import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole, writeAuditLog, type AccountStatus, type UserRole } from "@/lib/supabase/auth";

const VALID_ROLES: UserRole[] = ["it_admin", "psychologist", "ml_engineer"];
const VALID_STATUSES: AccountStatus[] = ["active", "suspended", "revoked"];

export async function GET() {
  const auth = await requireRole(["it_admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database admin client not configured." }, { status: 500 });
  }

  const [profilesRes, telemetryRes, auditRes] = await Promise.all([
    admin
      .from("profiles")
      .select("id, email, full_name, role, status, division, last_login_at, created_at")
      .order("created_at", { ascending: false }),
    admin
      .from("session_telemetry")
      .select(
        "id, session_code, prediction_status, detected_language, consent_research_storage, safety_flag_triggered, is_fallback, inference_latency_ms, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("audit_logs")
      .select("id, actor_role, action, target_table, target_id, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return NextResponse.json({
    users: profilesRes.data ?? [],
    telemetry: telemetryRes.data ?? [],
    auditLogs: auditRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await requireRole(["it_admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database admin client not configured." }, { status: 500 });
  }

  const body = await request.json();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");
  const fullName = String(body?.full_name || "").trim();
  const role = body?.role as UserRole;
  const division = String(body?.division || "").trim() || defaultDivision(role);

  if (!email || !password || password.length < 8 || !fullName || !VALID_ROLES.includes(role)) {
    return NextResponse.json(
      { error: "Valid email, full name, role, and password (min 8 chars) are required." },
      { status: 400 },
    );
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role },
  });

  if (createErr || !created.user) {
    return NextResponse.json(
      { error: createErr?.message || "Failed to create auth user." },
      { status: 400 },
    );
  }

  const { data: profile, error: profErr } = await admin
    .from("profiles")
    .insert({
      id: created.user.id,
      email,
      full_name: fullName,
      role,
      status: "active",
      division,
      created_by: auth.profile.id,
    })
    .select("id, email, full_name, role, status, division, created_at")
    .single();

  if (profErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return NextResponse.json({ error: profErr.message }, { status: 500 });
  }

  await writeAuditLog({
    actorId: auth.profile.id,
    actorRole: auth.profile.role,
    action: "ACCOUNT_CREATED",
    targetTable: "profiles",
    targetId: profile.id,
    metadata: { email, role, division },
  });

  return NextResponse.json({ user: profile }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireRole(["it_admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database admin client not configured." }, { status: 500 });
  }

  const body = await request.json();
  const targetId = String(body?.id || "");
  const updates: Record<string, unknown> = {};

  if (body?.role && VALID_ROLES.includes(body.role)) {
    updates.role = body.role;
  }
  if (body?.status && VALID_STATUSES.includes(body.status)) {
    if (targetId === auth.profile.id && body.status !== "active") {
      return NextResponse.json(
        { error: "You cannot suspend or revoke your own admin account." },
        { status: 400 },
      );
    }
    updates.status = body.status;
  }
  if (typeof body?.division === "string" && body.division.trim()) {
    updates.division = body.division.trim();
  }

  if (!targetId || Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Target user id and at least one update field required." }, { status: 400 });
  }

  const { data: updated, error } = await admin
    .from("profiles")
    .update(updates)
    .eq("id", targetId)
    .select("id, email, full_name, role, status, division, last_login_at, created_at")
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: error?.message || "Update failed." }, { status: 400 });
  }

  if (updates.role) {
    await admin.auth.admin.updateUserById(targetId, {
      app_metadata: { role: updates.role },
    });
  }

  await writeAuditLog({
    actorId: auth.profile.id,
    actorRole: auth.profile.role,
    action: "ACCOUNT_UPDATED",
    targetTable: "profiles",
    targetId,
    metadata: updates,
  });

  return NextResponse.json({ user: updated });
}

function defaultDivision(role: UserRole): string {
  if (role === "it_admin") return "ComSec / IT";
  if (role === "psychologist") return "Tim Validasi Psikologi";
  return "Tim Machine Learning";
}
