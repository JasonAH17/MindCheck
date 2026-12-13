"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo, SiteFooter } from "@/components/brand";
import { ArrowRight, Bookmark, Plus, Trash } from "@/components/icons";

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
};

const SEVERITY_BADGE_STYLES: Record<string, string> = {
  Minimal:             "bg-[#e1f1e8] text-sev-minimal",
  Mild:                "bg-warn-bg text-warn-text",
  Moderate:            "bg-[#f8e4d6] text-sev-moderate",
  "Moderately Severe": "bg-[#f6dfdb] text-sev-modsevere",
  Severe:              "bg-[#f1d6d4] text-sev-severe",
};

export default function HistoryPage() {
  const [history, setHistory] = useState<ResultData[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem("mindcheck_history");
    if (raw) {
      try {
        setHistory(JSON.parse(raw));
      } catch { /* ignore */ }
    }
    setLoaded(true);
  }, []);

  const clearHistory = () => {
    if (confirm("Delete all saved check-ins from this browser? This cannot be undone.")) {
      localStorage.removeItem("mindcheck_history");
      setHistory([]);
    }
  };

  return (
    <>
      <header className="w-full sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-outline-variant/70">
        <div className="flex justify-between items-center h-[68px] px-4 sm:px-gutter max-w-container-max mx-auto">
          <Logo />
          <Link href="/" className="min-h-11 inline-flex items-center text-[15px] text-on-surface-variant hover:text-ink transition-colors">
            Back to home
          </Link>
        </div>
      </header>

      <main className="flex-grow w-full max-w-[880px] mx-auto px-4 sm:px-gutter py-10 md:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
          <div>
            <p className="text-[14px] font-semibold text-primary">History</p>
            <h1 className="font-display text-[40px] md:text-[48px] leading-[1.05] text-ink mt-1">Your check-ins</h1>
            <p className="text-[15px] text-on-surface-variant mt-2">Saved on this browser only. Nobody else can see them.</p>
          </div>
          {history.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={clearHistory}
                className="min-h-11 inline-flex items-center gap-2 px-4 rounded-full text-[14px] font-medium text-error hover:bg-error-container transition-colors cursor-pointer"
              >
                <Trash size={16} /> Clear all
              </button>
              <Link
                href="/chat"
                className="min-h-11 inline-flex items-center gap-2 px-5 rounded-full bg-primary text-white text-[15px] font-semibold hover:bg-primary-strong transition-colors"
              >
                <Plus size={16} /> New check-in
              </Link>
            </div>
          )}
        </div>

        {!loaded ? (
          <div className="flex justify-center items-center py-24">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : history.length === 0 ? (
          <div
            className="bg-white rounded-[32px] border border-outline-variant p-10 md:p-14 flex flex-col items-center text-center gap-3"
            style={{ animation: "fadeSlideIn 0.5s ease-out" }}
          >
            <span className="w-14 h-14 rounded-2xl bg-calm text-primary-strong flex items-center justify-center mb-2">
              <Bookmark size={22} />
            </span>
            <h2 className="font-display text-[30px] text-ink">Nothing saved yet</h2>
            <p className="text-on-surface-variant max-w-sm text-pretty">
              After a screening, tap &ldquo;Save&rdquo; on your result and it will show up here so you can look back over time.
            </p>
            <Link
              href="/chat"
              className="mt-4 inline-flex items-center gap-2 h-[52px] px-7 rounded-full bg-primary text-white font-semibold hover:bg-primary-strong transition-colors"
            >
              Start screening <ArrowRight />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4" style={{ animation: "fadeSlideIn 0.5s ease-out" }}>
            {history.length >= 2 && <TrendCard history={history} />}

            <ul className="flex flex-col gap-3">
              {history.map((item, i) => {
                const badgeStyle = SEVERITY_BADGE_STYLES[item.severity.label] || SEVERITY_BADGE_STYLES.Moderate;
                const d = new Date(item.date);
                return (
                  <li key={item.date + i} style={{ animation: `fadeSlideIn 0.4s ease-out ${i * 50}ms both` }}>
                    <Link
                      href={`/result?id=${i}`}
                      className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 sm:gap-6 bg-white rounded-3xl border border-outline-variant px-5 py-4 sm:px-6 hover:border-field-border hover:shadow-[var(--shadow-soft)] transition"
                    >
                      <div className="w-14 text-center">
                        <span className="block font-display text-[28px] leading-none text-ink">{d.getDate()}</span>
                        <span className="block text-[12px] uppercase tracking-[0.08em] text-on-surface-variant mt-1">
                          {d.toLocaleDateString("en-GB", { month: "short" })} {String(d.getFullYear()).slice(2)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap min-w-0">
                        <span className="font-display text-[26px] leading-none text-ink tabular-nums">
                          {Math.round(item.total_score)}
                          <span className="text-[14px] font-sans text-on-surface-variant">/24</span>
                        </span>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[13px] font-semibold ${badgeStyle}`}>
                          {item.severity.label}
                        </span>
                        <span className="text-[13px] text-on-surface-variant">
                          {d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} ·{" "}
                          {item.fallback ? "Keyword scoring" : "MPNet model"}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[14px] font-medium text-primary">
                        <span className="hidden sm:inline">Details</span>
                        <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </main>

      <SiteFooter />
    </>
  );
}

/* Small trend line of total scores, oldest on the left. */
function TrendCard({ history }: { history: ResultData[] }) {
  const points = [...history].reverse().map((h) => Math.min(Math.max(h.total_score, 0), 24));
  const w = 600;
  const h = 120;
  const pad = 10;
  const x = (i: number) => pad + (i * (w - pad * 2)) / Math.max(points.length - 1, 1);
  const y = (v: number) => pad + (1 - v / 24) * (h - pad * 2);
  const path = points.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const delta = Math.round(last - first);

  return (
    <section className="bg-calm rounded-[28px] p-6 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 items-center">
      <div>
        <h2 className="font-display text-[22px] leading-tight text-ink">Over time</h2>
        <p className="text-[14px] text-on-surface-variant mt-1">
          {delta === 0
            ? "About the same as your first check-in."
            : delta < 0
            ? `${Math.abs(delta)} points lower than your first check-in.`
            : `${delta} points higher than your first check-in.`}
        </p>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[110px]" role="img" aria-label={`Total scores over time: ${points.map((p) => Math.round(p)).join(", ")}`}>
        {[0, 12, 24].map((v) => (
          <line key={v} x1={pad} x2={w - pad} y1={y(v)} y2={y(v)} stroke="#cbe0db" strokeDasharray="3 5" />
        ))}
        <path d={path} fill="none" stroke="#1c736b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r="4.5" fill="#fff" stroke="#1c736b" strokeWidth="2" />
        ))}
      </svg>
    </section>
  );
}
