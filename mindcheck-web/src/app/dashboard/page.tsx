"use client";

import { useCallback, useEffect, useState } from "react";
import { Logo } from "@/components/brand";
import { Alert, Check, Close, Download, LogOut, Plus } from "@/components/icons";
import { useRouter } from "next/navigation";

type UserRole = "it_admin" | "psychologist" | "ml_engineer";
type AccountStatus = "active" | "suspended" | "revoked";

type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: AccountStatus;
  division: string;
  last_login_at: string | null;
  created_at?: string;
};

type TelemetryRow = {
  id: string;
  session_code: string;
  prediction_status: string;
  detected_language: string;
  consent_research_storage: boolean;
  safety_flag_triggered: boolean;
  is_fallback: boolean;
  inference_latency_ms: number | null;
  created_at: string;
};

type AuditRow = {
  id: number;
  actor_role: string;
  action: string;
  target_table: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

type ValidationRow = {
  id: string;
  true_scores: number[];
  true_total_score: number;
  true_severity: string;
  confidence_level: "low" | "medium" | "high";
  crisis_flag: boolean;
  eligible_for_retraining: boolean;
  clinical_notes: string | null;
  revision_count: number;
  validated_at: string;
};

type ScreeningRow = {
  id: string;
  answers: string[];
  ai_scores: number[];
  ai_total_score: number;
  ai_severity: string;
  avg_answer_words: number;
  review_status: string;
  created_at: string;
  session_telemetry: {
    session_code: string;
    detected_language: string;
    safety_flag_triggered: boolean;
    is_fallback: boolean;
  } | null;
  clinical_validations: ValidationRow | ValidationRow[] | null;
};

type DriftSummary = {
  total_screenings: number;
  validated_count: number;
  retraining_eligible: number;
  mae: number | null;
  mean_bias: number | null;
  severity_match_rate: number | null;
  drift_alerts: number;
  avg_answer_words: number | null;
  language_distribution: Record<string, number>;
};

type DriftRecord = {
  screening_id: string;
  session_code: string;
  screened_at: string;
  model_version: string | null;
  detected_language: string;
  language_mismatch: boolean;
  avg_answer_words: number;
  ai_total_score: number;
  ai_severity: string;
  true_total_score: number | null;
  true_severity: string | null;
  score_diff: number | null;
  abs_error: number | null;
  severity_match: boolean | null;
  drift_alert: boolean;
  eligible_for_retraining: boolean | null;
};

type ModelVersionRow = {
  id: string;
  version_tag: string;
  base_model: string;
  checkpoint_hash: string;
  supported_language: string;
  baseline_mae: number | null;
  baseline_avg_words: number | null;
  is_active: boolean;
};

const PHQ_ITEMS = [
  "Loss of Interest",
  "Feeling Depressed",
  "Sleep Issues",
  "Fatigue",
  "Appetite Changes",
  "Self-Criticism",
  "Concentration",
  "Psychomotor",
];

const ROLE_LABELS: Record<UserRole, string> = {
  it_admin: "IT / ComSec Admin",
  psychologist: "Clinical Psychologist",
  ml_engineer: "ML Engineer",
};

function getValidation(row: ScreeningRow): ValidationRow | null {
  if (!row.clinical_validations) return null;
  if (Array.isArray(row.clinical_validations)) return row.clinical_validations[0] ?? null;
  return row.clinical_validations;
}

function severityFromTotal(total: number): string {
  if (total <= 4) return "Minimal";
  if (total <= 9) return "Mild";
  if (total <= 14) return "Moderate";
  if (total <= 19) return "Moderately Severe";
  return "Severe";
}

/* ---------- small UI helpers (dashboard only) ---------- */

type Tone = "neutral" | "success" | "warn" | "orange" | "danger" | "info";
const TONE: Record<Tone, string> = {
  neutral: "bg-muted-surface text-on-surface-variant",
  success: "bg-[#e1f1e8] text-sev-minimal",
  warn: "bg-warn-bg text-warn-text",
  orange: "bg-[#f8e4d6] text-sev-moderate",
  danger: "bg-error-container text-on-error-container",
  info: "bg-tint text-primary-strong",
};

function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${TONE[tone]}`}>
      {children}
    </span>
  );
}

function severityTone(label: string | null | undefined): Tone {
  const l = (label || "").toLowerCase();
  if (l.startsWith("minimal")) return "success";
  if (l.startsWith("moderately") || l.startsWith("severe")) return "danger";
  if (l.startsWith("moderate")) return "orange";
  if (l.startsWith("mild")) return "warn";
  return "neutral";
}

function reviewTone(status: string): Tone {
  if (status === "verified") return "success";
  if (status === "flagged") return "danger";
  if (status === "pending") return "warn";
  return "neutral";
}

const CARD = "bg-white rounded-[28px] border border-outline-variant";
const TH = "py-3 px-5 text-[12px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant whitespace-nowrap";
const TD = "py-3.5 px-5 align-middle";
const ROW = "border-t border-outline-variant hover:bg-muted-surface/60 transition-colors";
const INPUT =
  "w-full h-11 px-4 rounded-2xl border border-field-border bg-white text-[15px] text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary focus:ring-4 focus:ring-tint transition";
const SMALL_SELECT =
  "h-9 pl-3 pr-8 rounded-xl border border-field-border bg-white text-[13px] text-on-surface focus:outline-none focus:border-primary focus:ring-4 focus:ring-tint disabled:opacity-50";
const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-primary text-on-primary text-[14px] font-semibold hover:bg-primary-strong transition-colors disabled:opacity-50";
const BTN_GHOST =
  "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full border border-outline-variant bg-white text-[14px] font-semibold text-on-surface hover:border-field-border transition-colors";

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-semibold text-on-surface">
        {label}
      </label>
      {children}
      {hint && <p className="text-[12px] text-on-surface-variant">{hint}</p>}
    </div>
  );
}

function Notice({ text }: { text: string }) {
  const isError = text.startsWith("Error");
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[14px] ${
        isError ? "bg-error-container text-on-error-container" : "bg-[#e1f1e8] text-sev-minimal"
      }`}
    >
      {isError ? <Alert size={18} className="mt-0.5 shrink-0" /> : <Check size={18} className="mt-0.5 shrink-0" />}
      <span>{text}</span>
    </div>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full bg-calm p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-9 px-4 rounded-full text-[13px] font-semibold transition ${
            value === o.value ? "bg-white text-ink shadow-[var(--shadow-soft)]" : "text-on-surface-variant hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function PageHeading({ eyebrow, title, desc, children }: { eyebrow: string; title: string; desc: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-2xl">
        <p className="text-[13px] font-semibold text-primary">{eyebrow}</p>
        <h1 className="font-display text-[34px] md:text-[42px] leading-[1.05] text-ink mt-1 text-balance">{title}</h1>
        <p className="text-[15px] text-on-surface-variant mt-2 text-pretty">{desc}</p>
      </div>
      {children}
    </div>
  );
}

function EmptyRow({ cols, text }: { cols: number; text: string }) {
  return (
    <tr className="border-t border-outline-variant">
      <td colSpan={cols} className="py-12 px-5 text-center text-[14px] text-on-surface-variant">
        {text}
      </td>
    </tr>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub: React.ReactNode; tone?: string }) {
  return (
    <div className={`${CARD} p-5`}>
      <div className="text-[13px] font-medium text-on-surface-variant">{label}</div>
      <div className={`font-display text-[40px] leading-none mt-3 ${tone ?? "text-ink"}`}>{value}</div>
      <div className="text-[12px] text-on-surface-variant mt-3">{sub}</div>
    </div>
  );
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Admin state
  const [users, setUsers] = useState<Profile[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetryRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [adminTab, setAdminTab] = useState<"users" | "telemetry" | "audit">("users");
  const [newUser, setNewUser] = useState({
    email: "",
    password: "",
    full_name: "",
    role: "psychologist" as UserRole,
    division: "",
  });
  const [adminMsg, setAdminMsg] = useState<string | null>(null);

  // Psychologist state
  const [screenings, setScreenings] = useState<ScreeningRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedScreening, setSelectedScreening] = useState<ScreeningRow | null>(null);
  const [trueScores, setTrueScores] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const [confidence, setConfidence] = useState<"low" | "medium" | "high">("medium");
  const [crisisFlag, setCrisisFlag] = useState(false);
  const [retrainEligible, setRetrainEligible] = useState(true);
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [savingValidation, setSavingValidation] = useState(false);
  const [psychMsg, setPsychMsg] = useState<string | null>(null);

  // ML state
  const [driftSummary, setDriftSummary] = useState<DriftSummary | null>(null);
  const [driftRecords, setDriftRecords] = useState<DriftRecord[]>([]);
  const [models, setModels] = useState<ModelVersionRow[]>([]);

  const loadRoleData = useCallback(async (role: UserRole, filter = "all") => {
    if (role === "it_admin") {
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users ?? []);
        setTelemetry(data.telemetry ?? []);
        setAuditLogs(data.auditLogs ?? []);
      }
    } else if (role === "psychologist") {
      const res = await fetch(`/api/validations?status=${encodeURIComponent(filter)}`);
      if (res.ok) {
        const data = await res.json();
        setScreenings(data.screenings ?? []);
      }
    } else if (role === "ml_engineer") {
      const res = await fetch("/api/ml/drift");
      if (res.ok) {
        const data = await res.json();
        setDriftSummary(data.summary ?? null);
        setDriftRecords(data.records ?? []);
        setModels(data.models ?? []);
      }
    }
  }, []);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      setProfile(data.profile);
      await loadRoleData(data.profile.role);
      setLoading(false);
    })();
  }, [router, loadRoleData]);

  useEffect(() => {
    if (!selectedScreening) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedScreening(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedScreening]);

  const handleSignOut = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    router.push("/login");
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    const data = await res.json();
    if (!res.ok) {
      setAdminMsg(`Error: ${data.error}`);
      return;
    }
    setAdminMsg(`Account created for ${data.user.email} (${ROLE_LABELS[data.user.role as UserRole]}).`);
    setNewUser({ email: "", password: "", full_name: "", role: "psychologist", division: "" });
    await loadRoleData("it_admin");
  };

  const handleUpdateUser = async (id: string, patch: { role?: UserRole; status?: AccountStatus }) => {
    setAdminMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAdminMsg(`Error: ${data.error}`);
      return;
    }
    setAdminMsg(`Updated ${data.user.email}.`);
    await loadRoleData("it_admin");
  };

  const openScreeningReview = (row: ScreeningRow) => {
    setSelectedScreening(row);
    setPsychMsg(null);
    const existing = getValidation(row);
    if (existing) {
      setTrueScores(existing.true_scores.map((n) => Math.round(Number(n))));
      setConfidence(existing.confidence_level);
      setCrisisFlag(existing.crisis_flag);
      setRetrainEligible(existing.eligible_for_retraining);
      setClinicalNotes(existing.clinical_notes || "");
    } else {
      setTrueScores(row.ai_scores.map((n) => Math.min(3, Math.max(0, Math.round(Number(n))))));
      setConfidence("medium");
      setCrisisFlag(row.session_telemetry?.safety_flag_triggered ?? false);
      setRetrainEligible(true);
      setClinicalNotes("");
    }
  };

  const handleSaveValidation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedScreening) return;
    setSavingValidation(true);
    setPsychMsg(null);

    const res = await fetch("/api/validations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        screening_id: selectedScreening.id,
        true_scores: trueScores,
        confidence_level: confidence,
        crisis_flag: crisisFlag,
        eligible_for_retraining: retrainEligible,
        clinical_notes: clinicalNotes,
      }),
    });

    const data = await res.json();
    setSavingValidation(false);
    if (!res.ok) {
      setPsychMsg(`Error: ${data.error}`);
      return;
    }
    setPsychMsg("True label saved and synced for ML drift monitoring.");
    await loadRoleData("psychologist", statusFilter);
    setSelectedScreening(null);
  };

  if (loading || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" role="status" aria-label="Loading">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const trueTotalPreview = trueScores.reduce((s, v) => s + v, 0);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur border-b border-outline-variant">
        <div className="max-w-container-max mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Logo />
            <span className="hidden sm:inline-flex">
              <Badge tone="info">{ROLE_LABELS[profile.role]}</Badge>
            </span>
          </div>
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden md:block text-right leading-tight min-w-0">
              <div className="text-[14px] font-semibold text-ink truncate">{profile.full_name}</div>
              <div className="text-[12px] text-on-surface-variant truncate">{profile.email}</div>
            </div>
            <button onClick={handleSignOut} className={`${BTN_GHOST} h-10 px-4`}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-container-max mx-auto w-full px-5 md:px-8 py-10 md:py-12 space-y-8">
        {/* ======================== IT / COMSEC ADMIN ======================== */}
        {profile.role === "it_admin" && (
          <>
            <PageHeading
              eyebrow="IT / ComSec"
              title="Control panel"
              desc="Manage team access, inspect anonymous system telemetry and review the security audit log."
            >
              <Segmented
                label="Admin sections"
                value={adminTab}
                onChange={setAdminTab}
                options={[
                  { value: "users", label: "Accounts & roles" },
                  { value: "telemetry", label: "Telemetry" },
                  { value: "audit", label: "Audit log" },
                ]}
              />
            </PageHeading>

            {adminMsg && <Notice text={adminMsg} />}

            {adminTab === "users" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form onSubmit={handleCreateUser} className={`${CARD} lg:col-span-4 p-6 space-y-4`}>
                  <div>
                    <h2 className="font-display text-[24px] text-ink leading-tight">New team account</h2>
                    <p className="text-[13px] text-on-surface-variant mt-1">Share the temporary password with them privately.</p>
                  </div>
                  <Field id="nu-name" label="Full name">
                    <input
                      id="nu-name"
                      required
                      autoComplete="off"
                      value={newUser.full_name}
                      onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                      className={INPUT}
                    />
                  </Field>
                  <Field id="nu-email" label="Email">
                    <input
                      id="nu-email"
                      required
                      type="email"
                      autoComplete="off"
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                      className={INPUT}
                    />
                  </Field>
                  <Field id="nu-pass" label="Temporary password" hint="At least 8 characters.">
                    <input
                      id="nu-pass"
                      required
                      type="password"
                      minLength={8}
                      autoComplete="new-password"
                      value={newUser.password}
                      onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                      className={INPUT}
                    />
                  </Field>
                  <Field id="nu-role" label="Role">
                    <select
                      id="nu-role"
                      value={newUser.role}
                      onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
                      className={INPUT}
                    >
                      <option value="psychologist">Clinical Psychologist</option>
                      <option value="ml_engineer">ML Engineer</option>
                      <option value="it_admin">IT / ComSec Admin</option>
                    </select>
                  </Field>
                  <Field id="nu-div" label="Division (optional)">
                    <input
                      id="nu-div"
                      value={newUser.division}
                      onChange={(e) => setNewUser({ ...newUser, division: e.target.value })}
                      className={INPUT}
                    />
                  </Field>
                  <button type="submit" className={`${BTN_PRIMARY} w-full`}>
                    <Plus size={16} /> Create account
                  </button>
                </form>

                <div className={`${CARD} lg:col-span-8 overflow-hidden`}>
                  <div className="px-6 pt-5 pb-4 flex items-baseline justify-between gap-3">
                    <h2 className="font-display text-[24px] text-ink leading-tight">Team members</h2>
                    <span className="text-[13px] text-on-surface-variant">{users.length} accounts</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[14px]">
                      <thead>
                        <tr>
                          <th className={TH}>Member</th>
                          <th className={TH}>Role</th>
                          <th className={TH}>Status</th>
                          <th className={TH}>Last sign-in</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u) => (
                          <tr key={u.id} className={ROW}>
                            <td className={TD}>
                              <div className="font-semibold text-ink">
                                {u.full_name}
                                {u.id === profile.id && (
                                  <span className="ml-2 text-[12px] font-medium text-on-surface-variant">(you)</span>
                                )}
                              </div>
                              <div className="text-[12px] text-on-surface-variant">{u.email}</div>
                            </td>
                            <td className={TD}>
                              <select
                                aria-label={`Role for ${u.full_name}`}
                                value={u.role}
                                onChange={(e) => handleUpdateUser(u.id, { role: e.target.value as UserRole })}
                                className={SMALL_SELECT}
                              >
                                <option value="it_admin">IT / ComSec</option>
                                <option value="psychologist">Psychologist</option>
                                <option value="ml_engineer">ML Engineer</option>
                              </select>
                            </td>
                            <td className={TD}>
                              <select
                                aria-label={`Status for ${u.full_name}`}
                                value={u.status}
                                onChange={(e) => handleUpdateUser(u.id, { status: e.target.value as AccountStatus })}
                                disabled={u.id === profile.id}
                                className={`${SMALL_SELECT} ${
                                  u.status === "active"
                                    ? ""
                                    : u.status === "suspended"
                                      ? "!border-warn-text !text-warn-text"
                                      : "!border-error !text-error"
                                }`}
                              >
                                <option value="active">Active</option>
                                <option value="suspended">Suspended</option>
                                <option value="revoked">Revoked</option>
                              </select>
                            </td>
                            <td className={`${TD} text-[13px] text-on-surface-variant whitespace-nowrap`}>
                              {u.last_login_at ? fmtDate(u.last_login_at) : "Never"}
                            </td>
                          </tr>
                        ))}
                        {users.length === 0 && <EmptyRow cols={4} text="No team accounts yet." />}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {adminTab === "telemetry" && (
              <div className={`${CARD} overflow-hidden`}>
                <div className="px-6 py-4 flex items-start gap-2.5 bg-tint text-[13px] text-primary-strong">
                  <Check size={16} className="mt-0.5 shrink-0" />
                  Privacy-preserving monitoring (FR-15): no interview answers are shown in this view.
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[14px]">
                    <thead>
                      <tr>
                        <th className={TH}>Session</th>
                        <th className={TH}>Status</th>
                        <th className={TH}>Lang</th>
                        <th className={TH}>Opt-in</th>
                        <th className={TH}>Safety</th>
                        <th className={`${TH} text-right`}>Latency</th>
                        <th className={TH}>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {telemetry.map((t) => (
                        <tr key={t.id} className={ROW}>
                          <td className={`${TD} font-mono text-[12px] text-ink`}>{t.session_code}</td>
                          <td className={TD}>
                            <Badge tone={t.is_fallback ? "warn" : t.prediction_status === "success" ? "success" : "neutral"}>
                              {t.prediction_status}
                            </Badge>
                          </td>
                          <td className={`${TD} uppercase text-[12px] font-semibold text-on-surface-variant`}>
                            {t.detected_language}
                          </td>
                          <td className={TD}>{t.consent_research_storage ? "Yes" : "No"}</td>
                          <td className={TD}>
                            {t.safety_flag_triggered ? (
                              <Badge tone="danger">Flagged</Badge>
                            ) : (
                              <span className="text-on-surface-variant">Normal</span>
                            )}
                          </td>
                          <td className={`${TD} text-right tabular-nums text-[13px]`}>
                            {t.inference_latency_ms !== null ? `${t.inference_latency_ms} ms` : "–"}
                          </td>
                          <td className={`${TD} text-[13px] text-on-surface-variant whitespace-nowrap`}>
                            {fmtDate(t.created_at)}
                          </td>
                        </tr>
                      ))}
                      {telemetry.length === 0 && <EmptyRow cols={7} text="No screening telemetry recorded yet." />}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {adminTab === "audit" && (
              <div className={`${CARD} overflow-hidden`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[14px]">
                    <thead>
                      <tr>
                        <th className={TH}>Time</th>
                        <th className={TH}>Role</th>
                        <th className={TH}>Action</th>
                        <th className={TH}>Target</th>
                        <th className={TH}>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((a) => (
                        <tr key={a.id} className={ROW}>
                          <td className={`${TD} text-[13px] text-on-surface-variant whitespace-nowrap`}>
                            {fmtDate(a.created_at)}
                          </td>
                          <td className={`${TD} text-[13px]`}>{a.actor_role}</td>
                          <td className={TD}>
                            <code className="rounded-lg bg-muted-surface px-2 py-0.5 font-mono text-[12px] text-ink">
                              {a.action}
                            </code>
                          </td>
                          <td className={`${TD} text-[13px]`}>{a.target_table}</td>
                          <td className={`${TD} font-mono text-[11px] text-on-surface-variant max-w-[360px] break-all`}>
                            {JSON.stringify(a.metadata)}
                          </td>
                        </tr>
                      ))}
                      {auditLogs.length === 0 && <EmptyRow cols={5} text="No audit events yet." />}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* ======================== CLINICAL PSYCHOLOGIST ======================== */}
        {profile.role === "psychologist" && (
          <>
            <PageHeading
              eyebrow="Clinical validation"
              title="Review queue"
              desc="Read anonymous, opt-in screenings and record the verified PHQ-8 scores (true labels)."
            >
              <Segmented
                label="Filter by review status"
                value={statusFilter}
                onChange={(st) => {
                  setStatusFilter(st);
                  loadRoleData("psychologist", st);
                }}
                options={["all", "pending", "flagged", "verified"].map((st) => ({
                  value: st,
                  label: st[0].toUpperCase() + st.slice(1),
                }))}
              />
            </PageHeading>

            {psychMsg && <Notice text={psychMsg} />}

            <div className={`${CARD} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[14px]">
                  <thead>
                    <tr>
                      <th className={TH}>Session</th>
                      <th className={TH}>Lang</th>
                      <th className={TH}>Model estimate</th>
                      <th className={TH}>True label</th>
                      <th className={TH}>Status</th>
                      <th className={`${TH} text-right`}>
                        <span className="sr-only">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {screenings.map((row) => {
                      const val = getValidation(row);
                      return (
                        <tr key={row.id} className={ROW}>
                          <td className={`${TD} font-mono text-[12px] text-ink whitespace-nowrap`}>
                            {row.session_telemetry?.session_code || row.id.slice(0, 8)}
                            {row.session_telemetry?.safety_flag_triggered && (
                              <span className="ml-2 align-middle font-sans">
                                <Badge tone="danger">
                                  <Alert size={12} /> Safety
                                </Badge>
                              </span>
                            )}
                          </td>
                          <td className={`${TD} uppercase text-[12px] font-semibold text-on-surface-variant`}>
                            {row.session_telemetry?.detected_language || "–"}
                          </td>
                          <td className={TD}>
                            <div className="flex items-center gap-2">
                              <span className="font-display text-[20px] text-ink tabular-nums">
                                {Number(row.ai_total_score).toFixed(1)}
                              </span>
                              <Badge tone={severityTone(row.ai_severity)}>{row.ai_severity}</Badge>
                            </div>
                          </td>
                          <td className={TD}>
                            {val ? (
                              <div className="flex items-center gap-2">
                                <span className="font-display text-[20px] text-ink tabular-nums">{val.true_total_score}</span>
                                <Badge tone={severityTone(val.true_severity)}>{val.true_severity}</Badge>
                              </div>
                            ) : (
                              <span className="text-[13px] text-on-surface-variant">Not reviewed</span>
                            )}
                          </td>
                          <td className={TD}>
                            <Badge tone={reviewTone(row.review_status)}>
                              {(row.review_status[0]?.toUpperCase() ?? "") + row.review_status.slice(1)}
                            </Badge>
                          </td>
                          <td className={`${TD} text-right`}>
                            <button
                              onClick={() => openScreeningReview(row)}
                              className={val ? `${BTN_GHOST} h-9 px-4 text-[13px]` : `${BTN_PRIMARY} h-9 px-4 text-[13px]`}
                            >
                              {val ? "Edit label" : "Review"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {screenings.length === 0 && (
                      <EmptyRow
                        cols={6}
                        text="No opt-in screenings yet. Complete a screening with the optional sharing consent ticked to fill this queue."
                      />
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* True label review dialog */}
            {selectedScreening && (
              <div
                className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-sm sm:p-6"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setSelectedScreening(null);
                }}
              >
                <form
                  onSubmit={handleSaveValidation}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="review-title"
                  className="bg-background w-full max-w-3xl max-h-[92vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] shadow-[var(--shadow-lift)] overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-4 px-6 md:px-8 pt-6 pb-5 bg-white border-b border-outline-variant">
                    <div>
                      <p className="text-[13px] font-semibold text-primary">
                        Session {selectedScreening.session_telemetry?.session_code ?? selectedScreening.id.slice(0, 8)}
                      </p>
                      <h2 id="review-title" className="font-display text-[28px] leading-tight text-ink mt-0.5">
                        Record the true label
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-[13px] text-on-surface-variant">
                        <span className="inline-flex items-center gap-2">
                          Model{" "}
                          <strong className="text-ink tabular-nums">{Number(selectedScreening.ai_total_score).toFixed(1)}</strong>
                          <Badge tone={severityTone(selectedScreening.ai_severity)}>{selectedScreening.ai_severity}</Badge>
                        </span>
                        <span className="inline-flex items-center gap-2" aria-live="polite">
                          Your label <strong className="text-ink tabular-nums">{trueTotalPreview}</strong>
                          <Badge tone={severityTone(severityFromTotal(trueTotalPreview))}>
                            {severityFromTotal(trueTotalPreview)}
                          </Badge>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedScreening(null)}
                      aria-label="Close"
                      className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-muted-surface hover:text-ink"
                    >
                      <Close size={20} />
                    </button>
                  </div>

                  <div className="overflow-y-auto px-6 md:px-8 py-6 space-y-4">
                    <p className="text-[13px] text-on-surface-variant">
                      Score each answer: 0 = not at all, 1 = several days, 2 = more than half the days, 3 = nearly every day.
                    </p>
                    {selectedScreening.answers.map((ans, idx) => (
                      <div key={idx} className="rounded-2xl bg-white border border-outline-variant p-4 md:p-5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="text-[13px] font-semibold text-primary">
                            Q{idx + 1} · {PHQ_ITEMS[idx]}
                          </div>
                          <div className="text-[12px] text-on-surface-variant tabular-nums">
                            Model: {Number(selectedScreening.ai_scores[idx]).toFixed(2)}
                          </div>
                        </div>
                        <p className="text-[15px] text-on-surface mt-2 leading-relaxed">{ans}</p>
                        <div role="radiogroup" aria-label={`True score for question ${idx + 1}`} className="flex gap-2 mt-4">
                          {[0, 1, 2, 3].map((v) => {
                            const on = trueScores[idx] === v;
                            return (
                              <button
                                key={v}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                onClick={() => {
                                  const next = [...trueScores];
                                  next[idx] = v;
                                  setTrueScores(next);
                                }}
                                className={`w-11 h-11 rounded-full text-[15px] font-semibold border transition ${
                                  on
                                    ? "bg-primary border-primary text-on-primary"
                                    : "bg-white border-field-border text-on-surface hover:border-primary"
                                }`}
                              >
                                {v}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                      <Field id="rv-conf" label="Clinical confidence">
                        <select
                          id="rv-conf"
                          value={confidence}
                          onChange={(e) => setConfidence(e.target.value as "low" | "medium" | "high")}
                          className={INPUT}
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </Field>
                      <label
                        className={`flex items-center gap-3 rounded-2xl border px-4 min-h-11 sm:mt-[26px] cursor-pointer text-[14px] font-medium ${
                          crisisFlag ? "border-error bg-error-container text-on-error-container" : "border-outline-variant bg-white"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={crisisFlag}
                          onChange={(e) => setCrisisFlag(e.target.checked)}
                          className="w-4 h-4 accent-[var(--color-error)]"
                        />
                        Flag crisis risk
                      </label>
                      <label
                        className={`flex items-center gap-3 rounded-2xl border px-4 min-h-11 sm:mt-[26px] cursor-pointer text-[14px] font-medium ${
                          retrainEligible ? "border-primary bg-tint text-primary-strong" : "border-outline-variant bg-white"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={retrainEligible}
                          onChange={(e) => setRetrainEligible(e.target.checked)}
                          className="w-4 h-4 accent-[var(--color-primary)]"
                        />
                        Use for retraining
                      </label>
                    </div>

                    <Field id="rv-notes" label="Clinical notes (optional)">
                      <textarea
                        id="rv-notes"
                        rows={3}
                        value={clinicalNotes}
                        onChange={(e) => setClinicalNotes(e.target.value)}
                        placeholder="Observations for clinical review or ML error analysis"
                        className={`${INPUT} h-auto py-3 resize-y`}
                      />
                    </Field>
                  </div>

                  <div className="flex justify-end gap-3 px-6 md:px-8 py-4 bg-white border-t border-outline-variant">
                    <button type="button" onClick={() => setSelectedScreening(null)} className={BTN_GHOST}>
                      Cancel
                    </button>
                    <button type="submit" disabled={savingValidation} className={BTN_PRIMARY}>
                      {savingValidation ? "Saving…" : "Save true label"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </>
        )}

        {/* ======================== ML ENGINEER (DRIFT MONITOR) ======================== */}
        {profile.role === "ml_engineer" && (
          <>
            <PageHeading
              eyebrow="ML evaluation"
              title="Model & drift monitor"
              desc="Compare MPNet estimates with psychologist true labels and watch for shifts in language and answer length."
            >
              <a href="/api/ml/drift?export=csv" className={BTN_PRIMARY}>
                <Download size={16} /> Export verified CSV ({driftSummary?.retraining_eligible ?? 0})
              </a>
            </PageHeading>

            {driftSummary && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Stat
                  label="Live MAE vs true label"
                  value={driftSummary.mae !== null ? driftSummary.mae : "N/A"}
                  tone="text-primary"
                  sub={`${driftSummary.validated_count} of ${driftSummary.total_screenings} screenings reviewed`}
                />
                <Stat
                  label="Severity match rate"
                  value={driftSummary.severity_match_rate !== null ? `${driftSummary.severity_match_rate}%` : "N/A"}
                  sub={`Mean bias ${driftSummary.mean_bias !== null ? driftSummary.mean_bias : "N/A"}`}
                />
                <Stat
                  label="Drift alerts (|error| ≥ 5)"
                  value={driftSummary.drift_alerts}
                  tone={driftSummary.drift_alerts > 0 ? "text-sev-modsevere" : "text-ink"}
                  sub={`Avg ${driftSummary.avg_answer_words ?? "–"} words per answer`}
                />
                <div className={`${CARD} p-5`}>
                  <div className="text-[13px] font-medium text-on-surface-variant">Language mix</div>
                  <div className="flex flex-wrap gap-2 mt-4">
                    {Object.entries(driftSummary.language_distribution).map(([lang, count]) => (
                      <span key={lang} className="inline-flex items-baseline gap-1.5 rounded-full bg-calm px-3 py-1">
                        <span className="text-[12px] font-semibold uppercase text-primary-strong">{lang}</span>
                        <span className="font-display text-[18px] text-ink leading-none">{count}</span>
                      </span>
                    ))}
                    {Object.keys(driftSummary.language_distribution).length === 0 && (
                      <span className="text-[13px] text-on-surface-variant">No data yet</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className={`${CARD} overflow-hidden`}>
              <div className="px-6 pt-5 pb-4">
                <h2 className="font-display text-[24px] text-ink leading-tight">Model registry</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[14px]">
                  <thead>
                    <tr>
                      <th className={TH}>Version</th>
                      <th className={TH}>Base model</th>
                      <th className={TH}>Lang</th>
                      <th className={`${TH} text-right`}>Baseline MAE</th>
                      <th className={TH}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {models.map((m) => (
                      <tr key={m.id} className={ROW}>
                        <td className={`${TD} font-mono text-[12px] text-ink`}>{m.version_tag}</td>
                        <td className={`${TD} text-[13px]`}>{m.base_model}</td>
                        <td className={`${TD} uppercase text-[12px] font-semibold text-on-surface-variant`}>
                          {m.supported_language}
                        </td>
                        <td className={`${TD} text-right tabular-nums`}>{m.baseline_mae ?? "–"}</td>
                        <td className={TD}>{m.is_active ? <Badge tone="success">Active</Badge> : <Badge>Archived</Badge>}</td>
                      </tr>
                    ))}
                    {models.length === 0 && <EmptyRow cols={5} text="No model versions registered." />}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={`${CARD} overflow-hidden`}>
              <div className="px-6 pt-5 pb-4">
                <h2 className="font-display text-[24px] text-ink leading-tight">Estimate vs true label</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[14px]">
                  <thead>
                    <tr>
                      <th className={TH}>Session</th>
                      <th className={TH}>Lang</th>
                      <th className={TH}>Model</th>
                      <th className={TH}>True label</th>
                      <th className={`${TH} text-right`}>Abs. error</th>
                      <th className={TH}>Signal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {driftRecords.map((r) => (
                      <tr key={r.screening_id} className={ROW}>
                        <td className={`${TD} font-mono text-[12px] text-ink`}>{r.session_code}</td>
                        <td className={`${TD} whitespace-nowrap`}>
                          <span className="uppercase text-[12px] font-semibold text-on-surface-variant">{r.detected_language}</span>
                          {r.language_mismatch && (
                            <span className="ml-2">
                              <Badge tone="warn">Domain shift</Badge>
                            </span>
                          )}
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>
                          <span className="tabular-nums font-semibold text-ink">{Number(r.ai_total_score).toFixed(1)}</span>{" "}
                          <span className="text-[13px] text-on-surface-variant">{r.ai_severity}</span>
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>
                          {r.true_total_score !== null ? (
                            <>
                              <span className="tabular-nums font-semibold text-ink">{r.true_total_score}</span>{" "}
                              <span className="text-[13px] text-on-surface-variant">{r.true_severity}</span>
                            </>
                          ) : (
                            <span className="text-[13px] text-on-surface-variant">Pending</span>
                          )}
                        </td>
                        <td
                          className={`${TD} text-right tabular-nums font-semibold ${
                            r.drift_alert ? "text-sev-modsevere" : "text-ink"
                          }`}
                        >
                          {r.abs_error ?? "–"}
                        </td>
                        <td className={TD}>
                          {r.drift_alert ? (
                            <Badge tone="danger">
                              <Alert size={12} /> Drift alert
                            </Badge>
                          ) : r.true_total_score !== null ? (
                            <Badge tone="success">Aligned</Badge>
                          ) : (
                            <Badge>Awaiting review</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                    {driftRecords.length === 0 && <EmptyRow cols={6} text="No opt-in screenings recorded yet." />}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
