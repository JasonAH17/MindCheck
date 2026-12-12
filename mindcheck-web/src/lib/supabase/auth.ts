import { createServerSupabaseClient } from "./server";
import { createAdminClient } from "./admin";

export type UserRole = "it_admin" | "psychologist" | "ml_engineer";
export type AccountStatus = "active" | "suspended" | "revoked";

export type ActiveProfile = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: AccountStatus;
  division: string;
  last_login_at: string | null;
};

export async function getAuthenticatedProfile(): Promise<ActiveProfile | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const admin = createAdminClient();
  if (!admin) return null;

  const { data: profile } = await admin
    .from("profiles")
    .select("id, email, full_name, role, status, division, last_login_at")
    .eq("id", user.id)
    .single();

  if (!profile || profile.status !== "active") return null;

  return profile as ActiveProfile;
}

export async function requireRole(
  allowed: UserRole[],
): Promise<
  | { ok: true; profile: ActiveProfile }
  | { ok: false; status: number; error: string }
> {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return { ok: false, status: 401, error: "Unauthorized. Active expert account required." };
  }
  if (!allowed.includes(profile.role)) {
    return { ok: false, status: 403, error: "Forbidden. Insufficient role permissions." };
  }
  return { ok: true, profile };
}

export async function writeAuditLog(params: {
  actorId: string | null;
  actorRole: string;
  action: string;
  targetTable: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const admin = createAdminClient();
  if (!admin) return;

  await admin.from("audit_logs").insert({
    actor_id: params.actorId,
    actor_role: params.actorRole,
    action: params.action,
    target_table: params.targetTable,
    target_id: params.targetId ?? null,
    metadata: params.metadata ?? {},
  });
}
