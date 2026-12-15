"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MindCheckLogo } from "@/components/MindCheckLogo";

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
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const trueTotalPreview = trueScores.reduce((s, v) => s + v, 0);

  return (
    <div className="min-h-screen flex flex-col bg-surface-container-lowest">
      {/* Top Navbar */}
      <header className="bg-surface border-b border-outline-variant sticky top-0 z-50">
        <div className="max-w-container-max mx-auto px-4 sm:px-gutter h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link href="/" className="flex items-center shrink-0">
              <MindCheckLogo size={28} wordmarkClassName="font-bold text-primary text-base sm:text-lg" />
            </Link>
            <span className="text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-primary-container text-on-primary font-medium truncate">
              {ROLE_LABELS[profile.role]}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs sm:text-sm shrink-0">
            <span className="hidden md:inline text-on-surface-variant">
              {profile.full_name} ({profile.email})
            </span>
            <button
              onClick={handleSignOut}
              className="px-3 py-1.5 min-h-[38px] rounded border border-outline-variant text-on-surface hover:bg-surface-container transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-container-max mx-auto w-full px-4 sm:px-gutter py-6 md:py-8 space-y-6">
        {/* ======================== IT / COMSEC ADMIN ======================== */}
        {profile.role === "it_admin" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-on-surface">IT / ComSec Control Panel</h1>
                <p className="text-sm text-on-surface-variant">
                  Manage expert team access, inspect non-PII system telemetry, and review security audit logs.
                </p>
              </div>
              <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                {(["users", "telemetry", "audit"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setAdminTab(tab)}
                    className={`px-3.5 sm:px-4 py-2 min-h-[40px] rounded text-xs sm:text-sm font-medium border whitespace-nowrap transition-colors ${
                      adminTab === tab
                        ? "bg-primary-container text-on-primary border-primary"
                        : "bg-surface text-on-surface border-outline-variant hover:bg-surface-container"
                    }`}
                  >
                    {tab === "users" ? "Accounts & Roles" : tab === "telemetry" ? "System Telemetry" : "Audit Logs"}
                  </button>
                ))}
              </div>
            </div>

            {adminMsg && (
              <div className="p-3 rounded border border-outline-variant bg-surface text-sm text-on-surface">
                {adminMsg}
              </div>
            )}

            {adminTab === "users" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Create Account Form */}
                <form
                  onSubmit={handleCreateUser}
                  className="lg:col-span-4 bg-surface border border-outline-variant rounded-xl p-5 space-y-3 h-fit"
                >
                  <h2 className="font-semibold text-on-surface">Provision New Team Account</h2>
                  <input
                    required
                    placeholder="Full name"
                    value={newUser.full_name}
                    onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                    className="w-full h-10 px-3 rounded border border-outline-variant text-sm"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email address"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    className="w-full h-10 px-3 rounded border border-outline-variant text-sm"
                  />
                  <input
                    required
                    type="password"
                    minLength={8}
                    placeholder="Temporary password (min 8 chars)"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    className="w-full h-10 px-3 rounded border border-outline-variant text-sm"
                  />
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
                    className="w-full h-10 px-3 rounded border border-outline-variant text-sm bg-white"
                  >
                    <option value="psychologist">Clinical Psychologist</option>
                    <option value="ml_engineer">ML Engineer</option>
                    <option value="it_admin">IT / ComSec Admin</option>
                  </select>
                  <input
                    placeholder="Division (optional)"
                    value={newUser.division}
                    onChange={(e) => setNewUser({ ...newUser, division: e.target.value })}
                    className="w-full h-10 px-3 rounded border border-outline-variant text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full h-10 bg-primary-container text-on-primary rounded text-sm font-medium hover:opacity-90"
                  >
                    Create Account
                  </button>
                </form>

                {/* Accounts Table */}
                <div className="lg:col-span-8 bg-surface border border-outline-variant rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-secondary">
                        <tr>
                          <th className="py-3 px-4">Member</th>
                          <th className="py-3 px-4">Role</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Last Login</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u) => (
                          <tr key={u.id} className="border-b border-outline-variant">
                            <td className="py-3 px-4">
                              <div className="font-medium text-on-surface">{u.full_name}</div>
                              <div className="text-xs text-on-surface-variant">{u.email}</div>
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={u.role}
                                onChange={(e) => handleUpdateUser(u.id, { role: e.target.value as UserRole })}
                                className="h-8 px-2 rounded border border-outline-variant text-xs bg-white"
                              >
                                <option value="it_admin">IT / ComSec</option>
                                <option value="psychologist">Psychologist</option>
                                <option value="ml_engineer">ML Engineer</option>
                              </select>
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={u.status}
                                onChange={(e) => handleUpdateUser(u.id, { status: e.target.value as AccountStatus })}
                                disabled={u.id === profile.id}
                                className="h-8 px-2 rounded border border-outline-variant text-xs bg-white disabled:opacity-50"
                              >
                                <option value="active">Active</option>
                                <option value="suspended">Suspended</option>
                                <option value="revoked">Revoked</option>
                              </select>
                            </td>
                            <td className="py-3 px-4 text-xs text-on-surface-variant">
                              {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : "Never"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {adminTab === "telemetry" && (
              <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
                <div className="p-4 border-b border-outline-variant text-xs text-on-surface-variant">
                  Privacy-preserving monitoring (FR-15): no user interview transcripts are exposed in this view.
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-secondary">
                      <tr>
                        <th className="py-3 px-4">Session</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Lang</th>
                        <th className="py-3 px-4">Opt-In</th>
                        <th className="py-3 px-4">Safety</th>
                        <th className="py-3 px-4">Latency</th>
                        <th className="py-3 px-4">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {telemetry.map((t) => (
                        <tr key={t.id} className="border-b border-outline-variant">
                          <td className="py-2.5 px-4 font-mono text-xs">{t.session_code}</td>
                          <td className="py-2.5 px-4">{t.prediction_status}</td>
                          <td className="py-2.5 px-4 uppercase text-xs">{t.detected_language}</td>
                          <td className="py-2.5 px-4">{t.consent_research_storage ? "Yes" : "No"}</td>
                          <td className="py-2.5 px-4">
                            {t.safety_flag_triggered ? (
                              <span className="text-xs px-2 py-0.5 rounded bg-red-100 text-red-700 font-medium">Flagged</span>
                            ) : (
                              "Normal"
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-xs">{t.inference_latency_ms ?? "-"} ms</td>
                          <td className="py-2.5 px-4 text-xs text-on-surface-variant">
                            {new Date(t.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                      {telemetry.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-on-surface-variant">
                            No screening telemetry recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {adminTab === "audit" && (
              <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-secondary">
                      <tr>
                        <th className="py-3 px-4">Time</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Action</th>
                        <th className="py-3 px-4">Target</th>
                        <th className="py-3 px-4">Metadata</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((a) => (
                        <tr key={a.id} className="border-b border-outline-variant">
                          <td className="py-2.5 px-4 text-xs text-on-surface-variant">
                            {new Date(a.created_at).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-xs">{a.actor_role}</td>
                          <td className="py-2.5 px-4 font-mono text-xs">{a.action}</td>
                          <td className="py-2.5 px-4 text-xs">{a.target_table}</td>
                          <td className="py-2.5 px-4 font-mono text-[11px] text-on-surface-variant">
                            {JSON.stringify(a.metadata)}
                          </td>
                        </tr>
                      ))}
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
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-on-surface">Clinical Validation Queue</h1>
                <p className="text-sm text-on-surface-variant">
                  Review opt-in anonymous screenings and provide verified PHQ-8 True Labels.
                </p>
              </div>
              <div className="flex gap-2">
                {["all", "pending", "flagged", "verified"].map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      setStatusFilter(st);
                      loadRoleData("psychologist", st);
                    }}
                    className={`px-3 py-1.5 rounded text-sm border capitalize ${
                      statusFilter === st
                        ? "bg-primary-container text-on-primary border-primary"
                        : "bg-surface text-on-surface border-outline-variant"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {psychMsg && (
              <div className="p-3 rounded border border-green-200 bg-green-50 text-green-800 text-sm">
                {psychMsg}
              </div>
            )}

            <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-secondary">
                    <tr>
                      <th className="py-3 px-4">Session</th>
                      <th className="py-3 px-4">Lang</th>
                      <th className="py-3 px-4">AI Prediction</th>
                      <th className="py-3 px-4">True Label</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {screenings.map((row) => {
                      const val = getValidation(row);
                      return (
                        <tr key={row.id} className="border-b border-outline-variant hover:bg-surface-container-low">
                          <td className="py-3 px-4 font-mono text-xs">
                            {row.session_telemetry?.session_code || row.id.slice(0, 8)}
                          </td>
                          <td className="py-3 px-4 uppercase text-xs">
                            {row.session_telemetry?.detected_language || "-"}
                          </td>
                          <td className="py-3 px-4">
                            <strong>{Number(row.ai_total_score).toFixed(1)}</strong> ({row.ai_severity})
                          </td>
                          <td className="py-3 px-4">
                            {val ? (
                              <span>
                                <strong>{val.true_total_score}</strong> ({val.true_severity})
                              </span>
                            ) : (
                              <span className="text-on-surface-variant text-xs">Not validated</span>
                            )}
                          </td>
                          <td className="py-3 px-4 capitalize text-xs font-medium">{row.review_status}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => openScreeningReview(row)}
                              className="px-3 py-1.5 rounded bg-primary-container text-on-primary text-xs font-medium hover:opacity-90"
                            >
                              {val ? "Edit True Label" : "Validate"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {screenings.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-on-surface-variant">
                          No opt-in screenings available yet. Complete a screening with the optional validation consent checked to test this queue.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* True Label Modal */}
            {selectedScreening && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
                <form
                  onSubmit={handleSaveValidation}
                  className="bg-surface border border-outline-variant rounded-t-2xl sm:rounded-xl max-w-3xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                    <div>
                      <h2 className="text-lg font-bold text-on-surface">
                        Validate Session {selectedScreening.session_telemetry?.session_code}
                      </h2>
                      <p className="text-xs text-on-surface-variant">
                        AI Predicted: {Number(selectedScreening.ai_total_score).toFixed(2)} ({selectedScreening.ai_severity}) | True Label Preview:{" "}
                        <strong>
                          {trueTotalPreview} ({severityFromTotal(trueTotalPreview)})
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedScreening(null)}
                      className="text-sm text-on-surface-variant hover:text-on-surface"
                    >
                      Close
                    </button>
                  </div>

                  <div className="space-y-3">
                    {selectedScreening.answers.map((ans, idx) => (
                      <div key={idx} className="p-3 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="text-xs font-semibold text-primary">
                            Q{idx + 1}: {PHQ_ITEMS[idx]} (AI: {Number(selectedScreening.ai_scores[idx]).toFixed(2)})
                          </div>
                          <p className="text-sm text-on-surface mt-1">{ans}</p>
                        </div>
                        <div className="shrink-0">
                          <label className="block text-[11px] text-on-surface-variant mb-1">True Score (0-3)</label>
                          <select
                            value={trueScores[idx]}
                            onChange={(e) => {
                              const next = [...trueScores];
                              next[idx] = Number(e.target.value);
                              setTrueScores(next);
                            }}
                            className="h-9 px-2 rounded border border-outline-variant bg-white text-sm"
                          >
                            <option value={0}>0 (Not at all)</option>
                            <option value={1}>1 (Several days)</option>
                            <option value={2}>2 (More than half)</option>
                            <option value={3}>3 (Nearly every day)</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1">Clinical Confidence</label>
                      <select
                        value={confidence}
                        onChange={(e) => setConfidence(e.target.value as "low" | "medium" | "high")}
                        className="w-full h-10 px-3 rounded border border-outline-variant bg-white text-sm"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-sm pt-5">
                      <input
                        type="checkbox"
                        checked={crisisFlag}
                        onChange={(e) => setCrisisFlag(e.target.checked)}
                        className="w-4 h-4 accent-red-600"
                      />
                      Flag Crisis Risk
                    </label>
                    <label className="flex items-center gap-2 text-sm pt-5">
                      <input
                        type="checkbox"
                        checked={retrainEligible}
                        onChange={(e) => setRetrainEligible(e.target.checked)}
                        className="w-4 h-4 accent-primary"
                      />
                      Eligible for ML Retraining
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">Clinical Notes</label>
                    <textarea
                      rows={3}
                      value={clinicalNotes}
                      onChange={(e) => setClinicalNotes(e.target.value)}
                      placeholder="Optional observations for clinical review or ML error analysis..."
                      className="w-full p-3 rounded border border-outline-variant text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedScreening(null)}
                      className="px-4 py-2 rounded border border-outline-variant text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingValidation}
                      className="px-5 py-2 rounded bg-primary-container text-on-primary text-sm font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      {savingValidation ? "Saving..." : "Save True Label"}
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
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-on-surface">ML Evaluation & Domain Drift Monitor</h1>
                <p className="text-sm text-on-surface-variant">
                  Compare MPNet predictions against Psychologist True Labels and track input language/length shifts.
                </p>
              </div>
              <a
                href="/api/ml/drift?export=csv"
                className="px-4 py-2 rounded bg-primary-container text-on-primary text-sm font-medium hover:opacity-90"
              >
                Export Verified CSV ({driftSummary?.retraining_eligible ?? 0})
              </a>
            </div>

            {driftSummary && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-surface border border-outline-variant rounded-xl p-4">
                  <div className="text-xs text-on-surface-variant">Live MAE (vs True Label)</div>
                  <div className="text-2xl font-bold text-primary mt-1">
                    {driftSummary.mae !== null ? driftSummary.mae : "N/A"}
                  </div>
                  <div className="text-[11px] text-on-surface-variant mt-1">
                    Validated: {driftSummary.validated_count} / {driftSummary.total_screenings}
                  </div>
                </div>
                <div className="bg-surface border border-outline-variant rounded-xl p-4">
                  <div className="text-xs text-on-surface-variant">Severity Match Rate</div>
                  <div className="text-2xl font-bold text-on-surface mt-1">
                    {driftSummary.severity_match_rate !== null ? `${driftSummary.severity_match_rate}%` : "N/A"}
                  </div>
                  <div className="text-[11px] text-on-surface-variant mt-1">
                    Mean Bias: {driftSummary.mean_bias !== null ? driftSummary.mean_bias : "N/A"}
                  </div>
                </div>
                <div className="bg-surface border border-outline-variant rounded-xl p-4">
                  <div className="text-xs text-on-surface-variant">Drift Alerts (|err| &gt;= 5)</div>
                  <div className="text-2xl font-bold text-red-600 mt-1">{driftSummary.drift_alerts}</div>
                  <div className="text-[11px] text-on-surface-variant mt-1">
                    Avg Words/Ans: {driftSummary.avg_answer_words ?? "-"}
                  </div>
                </div>
                <div className="bg-surface border border-outline-variant rounded-xl p-4">
                  <div className="text-xs text-on-surface-variant">Language Distribution</div>
                  <div className="text-sm font-medium text-on-surface mt-2 flex flex-wrap gap-2">
                    {Object.entries(driftSummary.language_distribution).map(([lang, count]) => (
                      <span key={lang} className="px-2 py-0.5 rounded bg-surface-container text-xs uppercase">
                        {lang}: {count}
                      </span>
                    ))}
                    {Object.keys(driftSummary.language_distribution).length === 0 && (
                      <span className="text-xs text-on-surface-variant">No data yet</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Registered Model Manifests */}
            <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-outline-variant font-semibold text-sm">
                Model Artifact Registry
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-secondary">
                    <tr>
                      <th className="py-2.5 px-4">Version</th>
                      <th className="py-2.5 px-4">Base Model</th>
                      <th className="py-2.5 px-4">Lang</th>
                      <th className="py-2.5 px-4">Baseline MAE</th>
                      <th className="py-2.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {models.map((m) => (
                      <tr key={m.id} className="border-b border-outline-variant">
                        <td className="py-2.5 px-4 font-mono text-xs">{m.version_tag}</td>
                        <td className="py-2.5 px-4 text-xs">{m.base_model}</td>
                        <td className="py-2.5 px-4 uppercase text-xs">{m.supported_language}</td>
                        <td className="py-2.5 px-4">{m.baseline_mae ?? "-"}</td>
                        <td className="py-2.5 px-4">
                          {m.is_active ? (
                            <span className="text-xs px-2 py-0.5 rounded bg-green-100 text-green-800">Active</span>
                          ) : (
                            <span className="text-xs text-on-surface-variant">Archived</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Prediction vs True Label Drift Table */}
            <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-outline-variant font-semibold text-sm">
                Prediction vs True Label Comparison
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-secondary">
                    <tr>
                      <th className="py-2.5 px-4">Session</th>
                      <th className="py-2.5 px-4">Lang</th>
                      <th className="py-2.5 px-4">AI Score</th>
                      <th className="py-2.5 px-4">True Label</th>
                      <th className="py-2.5 px-4">Abs Error</th>
                      <th className="py-2.5 px-4">Drift Signal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {driftRecords.map((r) => (
                      <tr key={r.screening_id} className="border-b border-outline-variant">
                        <td className="py-2.5 px-4 font-mono text-xs">{r.session_code}</td>
                        <td className="py-2.5 px-4 text-xs uppercase">
                          {r.detected_language}
                          {r.language_mismatch && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                              Domain Shift
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4">
                          {Number(r.ai_total_score).toFixed(1)} ({r.ai_severity})
                        </td>
                        <td className="py-2.5 px-4">
                          {r.true_total_score !== null ? `${r.true_total_score} (${r.true_severity})` : "Pending"}
                        </td>
                        <td className="py-2.5 px-4 font-medium">{r.abs_error ?? "-"}</td>
                        <td className="py-2.5 px-4">
                          {r.drift_alert ? (
                            <span className="text-xs px-2 py-0.5 rounded bg-red-100 text-red-700 font-medium">
                              Drift Alert
                            </span>
                          ) : r.true_total_score !== null ? (
                            <span className="text-xs px-2 py-0.5 rounded bg-green-100 text-green-700">Aligned</span>
                          ) : (
                            <span className="text-xs text-on-surface-variant">Awaiting review</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {driftRecords.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-on-surface-variant">
                          No opt-in screenings recorded yet.
                        </td>
                      </tr>
                    )}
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
