import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedProfile, writeAuditLog } from "@/lib/supabase/auth";

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ authenticated: false, profile: null }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, profile });
}

export async function POST() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: "Account not active or not found." }, { status: 403 });
  }

  const admin = createAdminClient();
  if (admin) {
    await admin
      .from("profiles")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", profile.id);
  }

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    action: "EXPERT_LOGIN",
    targetTable: "profiles",
    targetId: profile.id,
  });

  return NextResponse.json({ ok: true, profile });
}

export async function DELETE() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
