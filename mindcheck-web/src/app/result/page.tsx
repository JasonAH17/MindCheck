"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/brand";
import { ArrowRight, Bookmark, Check, Heart, Info, Phone } from "@/components/icons";

type SeverityInfo = {
  label: string;
  color: string;
  description: string;
};

type ResultData = {
  scores: number[];
  total_score: number;
  severity: SeverityInfo;
  filler_count: number;
  negative_words: string[];
  positive_words: string[];
  item_names: string[];
  answers: string[];
  questions: string[];
  itemShortNames: string[];
  date: string;
  fallback?: boolean;
  language_warning?: string | null;
  safety_flag_triggered?: boolean;
  session_code?: string;
};

const SEVERITY_TEXT: Record<string, string> = {
  Minimal: "text-sev-minimal",
  Mild: "text-sev-mild",
  Moderate: "text-sev-moderate",
  "Moderately Severe": "text-sev-modsevere",
  Severe: "text-sev-severe",
};

const SEVERITY_TINT: Record<string, string> = {
  Minimal: "bg-[#e1f1e8]",
  Mild: "bg-warn-bg",
  Moderate: "bg-[#f8e4d6]",
  "Moderately Severe": "bg-[#f6dfdb]",
  Severe: "bg-[#f1d6d4]",
};

const SCALE = [
  { label: "Minimal", short: "Minimal", range: "0–4", color: "bg-bar-minimal" },
  { label: "Mild", short: "Mild", range: "5–9", color: "bg-bar-mild" },
  { label: "Moderate", short: "Moderate", range: "10–14", color: "bg-bar-moderate" },
  { label: "Moderately Severe", short: "Mod. severe", range: "15–19", color: "bg-bar-modsevere" },
  { label: "Severe", short: "Severe", range: "20–24", color: "bg-bar-severe" },
];

/* Bar colour follows the value shown next to the bar. */
function barColor(value: number): string {
  if (value < 0.75) return "bg-bar-minimal";
  if (value < 1.25) return "bg-bar-mild";
  if (value < 1.75) return "bg-bar-moderate";
  if (value < 2.5) return "bg-bar-modsevere";
  return "bg-bar-severe";
}

const SHORT_NAMES = [
  "Loss of interest",
  "Feeling down",
  "Sleep",
  "Energy",
  "Appetite",
  "How you see yourself",
  "Concentration",
  "Moving or speaking",
];

function ResultContent() {
  const searchParams = useSearchParams();
  const [result, setResult] = useState<ResultData | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const historyId = searchParams.get("id");

    if (historyId !== null) {
      /* Load from history */
      const historyRaw = localStorage.getItem("mindcheck_history");
      if (historyRaw) {
        try {
          const history = JSON.parse(historyRaw) as ResultData[];
          const idx = parseInt(historyId, 10);
          if (history[idx]) setResult(history[idx]);
        } catch { /* ignore */ }
      }
    } else {
      /* Load latest result */
      const raw = localStorage.getItem("mindcheck_latest_result");
      if (raw) {
        try {
          setResult(JSON.parse(raw));
        } catch { /* ignore */ }
      }
    }
  }, [searchParams]);

  const isInHistory = (r: ResultData) => {
    try {
      const history: ResultData[] = JSON.parse(localStorage.getItem("mindcheck_history") || "[]");
      return history.some((h) => h.date === r.date);
    } catch {
      return false;
    }
  };

  const handleSave = () => {
    if (!result) return;
    if (!isInHistory(result)) {
      const historyRaw = localStorage.getItem("mindcheck_history");
      const history: ResultData[] = historyRaw ? JSON.parse(historyRaw) : [];
      history.unshift(result);
      localStorage.setItem("mindcheck_history", JSON.stringify(history));
    }
    setSaved(true);
  };

  if (!result) {
    return (
      <>
        <ResultHeader label="Start screening" />
        <main className="flex-grow flex flex-col items-center justify-center px-gutter py-20 max-w-container-max mx-auto w-full text-center gap-3">
          <span className="w-14 h-14 rounded-2xl bg-calm text-primary-strong flex items-center justify-center mb-2">
            <Bookmark size={22} />
          </span>
          <h1 className="font-display text-[36px] text-ink">No results yet</h1>
          <p className="text-on-surface-variant mb-5 max-w-sm">Finish a screening first, and your estimate will show up here.</p>
          <Link href="/chat" className="inline-flex items-center gap-2 h-[52px] px-7 rounded-full bg-primary text-white font-semibold hover:bg-primary-strong transition-colors">
            Start screening <ArrowRight />
          </Link>
        </main>
      </>
    );
  }

  const sevColor = SEVERITY_TEXT[result.severity.label] || "text-sev-moderate";
  const sevTint = SEVERITY_TINT[result.severity.label] || "bg-calm";
  const maxScore = 24;
  const total = Math.round(result.total_score);
  const alreadySaved = saved || isInHistory(result);
  const needsSupport = result.total_score >= 15 || !!result.safety_flag_triggered;
  const markerPct = Math.min(Math.max(result.total_score / maxScore, 0), 1) * 100;
  const screenedAt = new Date(result.date);

  return (
    <>
      <ResultHeader label="Restart screening" />

      <main className="flex-grow w-full max-w-container-max mx-auto px-4 sm:px-gutter py-8 md:py-12 flex flex-col gap-6">
        {/* Estimate */}
        <section
          className="bg-white rounded-[32px] border border-outline-variant shadow-[var(--shadow-soft)] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-8 lg:gap-14 items-center"
          style={{ animation: "fadeSlideIn 0.5s ease-out" }}
        >
          <div className="flex flex-col gap-4">
            <p className="text-[14px] font-semibold text-primary">Your estimate</p>
            <div className="flex items-end gap-4 flex-wrap">
              <div className="flex items-baseline">
                <span className="font-display text-[88px] md:text-[112px] leading-[0.85] text-ink">{total}</span>
                <span className="text-[24px] text-on-surface-variant ml-1">/{maxScore}</span>
              </div>
              <span className={`mb-2 inline-flex items-center rounded-full px-4 py-1.5 text-[15px] font-semibold ${sevTint} ${sevColor}`}>
                {result.severity.label}
              </span>
            </div>
            <p className="text-pretty text-[17px] leading-relaxed text-on-surface-variant max-w-md">
              {result.severity.description} This is an estimate from a language model, not a diagnosis.
            </p>
            <p className="text-[13px] text-outline">
              Screened {screenedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })},{" "}
              {screenedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
              {result.fallback ? " · Keyword scoring" : " · MPNet model"}
            </p>
          </div>

          {/* Where the score sits on the PHQ-8 scale */}
          <div className="bg-background rounded-3xl p-5 sm:p-6">
            <p className="text-[14px] font-semibold text-ink">Where this sits on the PHQ-8 scale</p>
            <div className="relative mt-8">
              <div
                className="absolute -top-6 -translate-x-1/2 flex flex-col items-center"
                style={{ left: `${markerPct}%` }}
                aria-hidden
              >
                <span className="text-[12px] font-semibold text-ink tabular-nums">{total}</span>
                <span className="w-0 h-0 border-x-[5px] border-x-transparent border-t-[6px] border-t-ink" />
              </div>
              <div className="flex gap-1">
                {SCALE.map((seg) => (
                  <span
                    key={seg.label}
                    className={`h-2.5 flex-1 rounded-full ${seg.color} ${seg.label === result.severity.label ? "" : "opacity-35"}`}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1 mt-3 text-[10.5px] sm:text-[11.5px] leading-tight text-on-surface-variant">
              {SCALE.map((seg) => (
                <span
                  key={seg.label}
                  className={seg.label === result.severity.label ? "font-semibold text-ink" : ""}
                >
                  {seg.short}
                  <span className="hidden sm:block tabular-nums text-outline">{seg.range}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {(result.fallback || result.language_warning) && (
          <div className="flex flex-col gap-2">
            {result.fallback && (
              <div className="flex gap-3 items-start bg-warn-bg text-warn-text rounded-2xl px-5 py-3.5 text-[14.5px]">
                <Info size={17} className="shrink-0 mt-0.5" />
                The model server was unavailable, so this was scored with simple keyword matching. Treat it as a rough guide.
              </div>
            )}
            {result.language_warning && (
              <div className="flex gap-3 items-start bg-warn-bg text-warn-text rounded-2xl px-5 py-3.5 text-[14.5px]">
                <Info size={17} className="shrink-0 mt-0.5" />
                {result.language_warning}
              </div>
            )}
          </div>
        )}

        {needsSupport && (
          <section
            aria-labelledby="support-heading"
            className="bg-error-container text-on-error-container rounded-[28px] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-5 md:items-center"
          >
            <span className="w-12 h-12 rounded-2xl bg-white/70 flex items-center justify-center">
              <Heart size={22} />
            </span>
            <div>
              <h2 id="support-heading" className="font-display text-[26px] leading-tight">Please talk to someone soon</h2>
              <p className="text-pretty text-[15.5px] leading-relaxed mt-1.5 max-w-2xl">
                Your answers suggest you may be carrying a lot right now, and you don&apos;t have to handle it alone. If you
                are having thoughts of harming yourself or feel unsafe, get help now.
              </p>
            </div>
            <SupportNumbers variant="strong" />
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
          {/* Per question */}
          <section
            className="self-start bg-white border border-outline-variant rounded-[28px] p-6 sm:p-8"
            style={{ animation: "fadeSlideIn 0.6s ease-out 0.1s both" }}
          >
            <div className="flex items-end justify-between gap-4 flex-wrap mb-7">
              <div>
                <h2 className="font-display text-[26px] leading-tight text-ink">Score per question</h2>
                <p className="text-[14px] text-on-surface-variant mt-1">How often each symptom showed up in your answers</p>
              </div>
              <div className="flex gap-4 text-[12px] text-on-surface-variant" aria-hidden>
                <span>0 = not at all</span>
                <span>3 = nearly every day</span>
              </div>
            </div>
            <ul className="flex flex-col gap-5">
              {result.scores.map((score, i) => {
                const name = SHORT_NAMES[i] || result.itemShortNames?.[i] || `Q${i + 1}`;
                const displayScore = Math.min(Math.max(score, 0), 3);
                const pct = (displayScore / 3) * 100;
                return (
                  <li key={i} className="grid grid-cols-[1fr_auto] sm:grid-cols-[180px_1fr_44px] items-center gap-x-4 gap-y-2">
                    <span className="text-[15px] leading-snug text-ink">{name}</span>
                    <span
                      className="sm:order-last text-[15px] text-right font-semibold text-ink tabular-nums"
                      aria-label={`${name}: ${displayScore.toFixed(1)} out of 3`}
                    >
                      {displayScore.toFixed(1)}
                    </span>
                    <div className="col-span-2 sm:col-span-1 relative h-2.5 bg-surface-container rounded-full overflow-hidden">
                      {[1, 2].map((t) => (
                        <span key={t} className="absolute top-0 bottom-0 w-px bg-white" style={{ left: `${(t / 3) * 100}%` }} aria-hidden />
                      ))}
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ease-out ${barColor(displayScore)}`}
                        style={{ width: `${pct}%`, transitionDelay: `${i * 60}ms` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Side column */}
          <div className="flex flex-col gap-4" style={{ animation: "fadeSlideIn 0.5s ease-out 0.2s both" }}>
            <div className="bg-calm rounded-[28px] p-6 flex flex-col gap-2">
              <h3 className="font-display text-[22px] leading-tight text-ink">What you can do next</h3>
              <p className="text-pretty text-[15px] leading-relaxed text-on-surface-variant">
                {result.total_score <= 4
                  ? "Keep doing what helps you feel steady, and check in again if things change."
                  : result.total_score <= 9
                  ? "Talk with someone you trust about how you've been, and check in again in two weeks."
                  : result.total_score <= 14
                  ? "Consider booking a conversation with a psychologist or counselor to talk this through."
                  : "Please reach out to a psychologist, psychiatrist or your nearest mental health service soon."}
              </p>
            </div>

            <div className="bg-bubble/70 rounded-[28px] p-6 flex flex-col gap-2 text-ink">
              <h3 className="font-display text-[22px] leading-tight">Talk to a professional</h3>
              <p className="text-pretty text-[15px] leading-relaxed">
                A psychologist or doctor can give you a real assessment. If you are in danger right now, get help immediately.
              </p>
              <SupportNumbers />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white border border-outline-variant rounded-3xl p-4 flex flex-col gap-1">
                <span className="text-[13px] text-on-surface-variant">Negative words</span>
                <span className="font-display text-[30px] leading-none text-ink mt-1">{result.negative_words.length}</span>
                {result.negative_words.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {result.negative_words.slice(0, 4).map((w) => (
                      <span key={w} className="text-[11.5px] px-2 py-0.5 bg-calm text-on-surface-variant rounded-full">{w}</span>
                    ))}
                    {result.negative_words.length > 4 && (
                      <span className="text-[11.5px] px-1 py-0.5 text-on-surface-variant">+{result.negative_words.length - 4}</span>
                    )}
                  </div>
                )}
              </div>
              <div className="bg-white border border-outline-variant rounded-3xl p-4 flex flex-col gap-1">
                <span className="text-[13px] text-on-surface-variant">Filler words</span>
                <span className="font-display text-[30px] leading-none text-ink mt-1">{result.filler_count}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-1">
              <button
                onClick={handleSave}
                disabled={alreadySaved}
                className="inline-flex items-center justify-center gap-2 h-[52px] px-4 cursor-pointer rounded-full bg-white border border-field-border text-ink font-semibold hover:bg-surface-container-low transition disabled:cursor-default disabled:hover:bg-white"
              >
                {alreadySaved ? <><Check size={17} /> Saved</> : <><Bookmark size={17} /> Save</>}
              </button>
              <Link
                href="/history"
                className="inline-flex items-center justify-center gap-2 h-[52px] px-4 rounded-full bg-primary text-white font-semibold hover:bg-primary-strong transition-colors"
              >
                View history
              </Link>
            </div>
            <p role="status" className="text-[13px] text-on-surface-variant min-h-5 px-2">
              {saved ? "Saved to this browser. Only people using this device can see it." : ""}
            </p>
          </div>
        </div>
      </main>
    </>
  );
}

function SupportNumbers({ variant = "plain" }: { variant?: "plain" | "strong" }) {
  const item =
    variant === "strong"
      ? "inline-flex items-center gap-2 h-11 px-4 rounded-full bg-white/80 hover:bg-white font-semibold whitespace-nowrap transition-colors"
      : "inline-flex items-center gap-1.5 font-semibold underline underline-offset-4 whitespace-nowrap";
  return (
    <ul className={`flex ${variant === "strong" ? "flex-col sm:flex-row md:flex-col gap-2" : "flex-col gap-1.5 mt-1"} text-[15px]`}>
      <li>
        <a className={item} href="tel:112">
          <Phone size={15} /> Emergency 112
        </a>
      </li>
      <li>
        <a className={item} href="tel:119">
          <Phone size={15} /> Kemenkes 119 ext. 8
        </a>
      </li>
    </ul>
  );
}

function ResultHeader({ label }: { label: string }) {
  return (
    <header className="w-full sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-outline-variant/70">
      <div className="flex justify-between items-center h-[68px] px-4 sm:px-gutter max-w-container-max mx-auto">
        <Logo />
        <Link
          href="/chat"
          className="min-h-11 inline-flex items-center text-[15px] font-semibold px-5 rounded-full border border-field-border text-ink hover:bg-white transition-colors"
        >
          {label}
        </Link>
      </div>
    </header>
  );
}

export default function ResultPage() {
  return (
    <Suspense fallback={
      <div className="flex-grow flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ResultContent />
    </Suspense>
  );
}
