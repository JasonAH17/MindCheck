import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/supabase/auth";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  isValidStrictEmail,
  recordFailedAttempt,
  sanitizeEmailForLog,
  scanLoginInput,
} from "@/lib/security";

const PASSWORD_SQLI_REGEX =
  /('|"|\s)(or|and)\s+('?\d+'?\s*=\s*'?\d+'?|true)|\bunion\s+(all\s+)?select\b|;\s*(drop|delete|insert|update|alter|truncate)\b|--|\/\*|\*\/|\x00/i;

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rateKey = `login:${clientIp}`;

  // 1. Sliding-window rate limit (Brute-Force / DoS protection — PRD T14)
  const rl = checkRateLimit(rateKey);
  if (!rl.allowed) {
    await writeAuditLog({
      actorId: null,
      actorRole: "anonymous",
      action: "SECURITY_RATE_LIMITED",
      targetTable: "auth.login",
      metadata: { ip: clientIp, retry_after_s: rl.retryAfterSeconds },
    });
    return NextResponse.json(
      {
        error: `Too many failed login attempts. Please wait ${rl.retryAfterSeconds} seconds and try again.`,
        code: "rate_limited",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const rawEmail = typeof body?.email === "string" ? body.email.trim() : "";
  const rawPassword = typeof body?.password === "string" ? body.password : "";

  if (!rawEmail || !rawPassword || rawPassword.length > 128) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  // 2. Application-layer SQLi & XSS inspection on email
  const emailScan = scanLoginInput(rawEmail);
  if (!emailScan.safe) {
    recordFailedAttempt(rateKey);
    await writeAuditLog({
      actorId: null,
      actorRole: "anonymous",
      action: emailScan.threatType === "sqli" ? "SECURITY_SQLI_BLOCKED" : "SECURITY_XSS_BLOCKED",
      targetTable: "auth.login",
      metadata: {
        field: "email",
        rule: emailScan.matchedRule,
        input_preview: sanitizeEmailForLog(rawEmail),
        ip: clientIp,
      },
    });
    return NextResponse.json(
      {
        error: "Blocked: suspicious characters or injection pattern detected in login input.",
        code: "security_blocked",
      },
      { status: 400 },
    );
  }

  // 3. SQLi pattern check on password (never logs the password itself)
  if (PASSWORD_SQLI_REGEX.test(rawPassword)) {
    recordFailedAttempt(rateKey);
    await writeAuditLog({
      actorId: null,
      actorRole: "anonymous",
      action: "SECURITY_SQLI_BLOCKED",
      targetTable: "auth.login",
      metadata: {
        field: "password",
        rule: "password_sqli_pattern",
        email: sanitizeEmailForLog(rawEmail),
        ip: clientIp,
      },
    });
    return NextResponse.json(
      {
        error: "Blocked: suspicious injection pattern detected in login input.",
        code: "security_blocked",
      },
      { status: 400 },
    );
  }

  // 4. Strict RFC email allowlist check
  if (!isValidStrictEmail(rawEmail)) {
    recordFailedAttempt(rateKey);
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const normalizedEmail = rawEmail.toLowerCase();

  // 5. Authenticate via Supabase SSR (parameterized queries + secure cookies)
  const supabase = await createServerSupabaseClient();
  const { data: authData, error: signInErr } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password: rawPassword,
  });

  if (signInErr || !authData.user) {
    recordFailedAttempt(rateKey);
    await writeAuditLog({
      actorId: null,
      actorRole: "anonymous",
      action: "AUTH_LOGIN_FAILED",
      targetTable: "auth.login",
      metadata: { email: normalizedEmail, ip: clientIp },
    });
    // Generic message prevents user enumeration
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 },
    );
  }

  // 6. Verify active expert profile (RBAC status enforcement)
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Auth service misconfigured." }, { status: 500 });
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("id, email, full_name, role, status, division, last_login_at")
    .eq("id", authData.user.id)
    .single();

  if (!profile || profile.status !== "active") {
    await supabase.auth.signOut();
    recordFailedAttempt(rateKey);
    await writeAuditLog({
      actorId: authData.user.id,
      actorRole: profile?.role || "unknown",
      action: "AUTH_BLOCKED_INACTIVE_ACCOUNT",
      targetTable: "profiles",
      targetId: authData.user.id,
      metadata: { status: profile?.status || "missing", ip: clientIp },
    });
    return NextResponse.json(
      { error: "Your account is suspended, revoked, or not authorized for the Team Portal." },
      { status: 403 },
    );
  }

  // 7. Success: clear rate limit, record last_login_at, log audit event
  clearRateLimit(rateKey);
  await admin
    .from("profiles")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", profile.id);

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    action: "EXPERT_LOGIN",
    targetTable: "profiles",
    targetId: profile.id,
    metadata: { ip: clientIp },
  });

  return NextResponse.json({ ok: true, profile });
}
