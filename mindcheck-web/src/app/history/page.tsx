"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MindCheckLogo } from "@/components/MindCheckLogo";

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
  Minimal:             "bg-[#ebe7ff] text-[#2a1f7a] border-[#d5ceff]",
  Mild:                "bg-[#d5ceff] text-[#24196b] border-[#bfb5fb]",
  Moderate:            "bg-[#8d84db] text-white border-[#7b72cf]",
  "Moderately Severe": "bg-[#534ab7] text-white border-[#433aa3]",
  Severe:              "bg-[#2a1f7a] text-white border-[#1e174a]",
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
    if (confirm("Are you sure you want to clear all history? This cannot be undone.")) {
      localStorage.removeItem("mindcheck_history");
      setHistory([]);
    }
  };

  return (
    <>
      {/* TopNavBar */}
      <nav className="bg-surface dark:bg-on-background w-full top-0 sticky border-b border-outline-variant z-50">
        <div className="flex items-center h-16 px-gutter max-w-container-max mx-auto">
          {/* Left Side */}
          <div className="flex-1 flex justify-start">
            <Link href="/" className="hidden md:flex items-center">
              <MindCheckLogo
                size={32}
                wordmarkClassName="font-hero-lg text-hero-lg font-bold text-primary dark:text-inverse-primary"
              />
            </Link>
            <Link href="/" className="md:hidden text-primary flex items-center p-2 -ml-2">
              <span className="material-symbols-outlined">arrow_back</span>
            </Link>
          </div>
          
          {/* Center */}
          <div className="text-base md:text-section-heading md:font-section-heading font-semibold text-primary truncate shrink-0 text-center">
            Screening History
          </div>
          
          {/* Right Side */}
          <div className="flex-1 flex justify-end items-center gap-2 md:gap-4">
            {history.length > 0 && (
              <button
                onClick={clearHistory}
                className="text-error hover:opacity-80 transition-opacity font-caption-sm text-caption-sm flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
                <span className="hidden md:inline">Clear</span>
              </button>
            )}
            <Link href="/" className="p-2 md:px-4 md:py-2 bg-surface-container-high hover:bg-surface-container text-on-surface rounded font-caption-sm text-caption-sm transition-colors border border-outline-variant flex items-center gap-1">
              <span className="hidden md:inline">Back to Home</span>
              <span className="material-symbols-outlined text-[20px] md:hidden">home</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow px-gutter py-section-padding max-w-container-max mx-auto w-full">
        {!loaded ? (
          /* Loading skeleton */
          <div className="flex justify-center items-center py-24">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : history.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-24 text-center" style={{ animation: "fadeSlideIn 0.5s ease-out" }}>
            <span className="material-symbols-outlined text-outline-variant text-[64px] mb-4" data-icon="history">history</span>
            <h2 className="font-section-heading text-section-heading text-on-surface mb-2">No History Yet</h2>
            <p className="text-on-surface-variant mb-6 max-w-md">
              Complete a screening and save your results to see them here. Your history is stored locally on this device.
            </p>
            <Link href="/chat" className="bg-primary-container text-on-primary px-5 py-3 rounded hover:opacity-90 transition-opacity active:scale-95">
              Start Screening
            </Link>
          </div>
        ) : (
          /* Responsive History: Cards on Mobile, Table on sm+ */
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden" style={{ animation: "fadeSlideIn 0.5s ease-out" }}>
            {/* Mobile Card List */}
            <div className="sm:hidden divide-y divide-outline-variant">
              {history.map((item, i) => {
                const badgeStyle = SEVERITY_BADGE_STYLES[item.severity.label] || SEVERITY_BADGE_STYLES.Moderate;
                return (
                  <Link
                    key={i}
                    href={`/result?id=${i}`}
                    className="flex items-center justify-between gap-3 p-4 hover:bg-surface-container-low active:bg-surface-container transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-primary">{Math.round(item.total_score)}/24</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${badgeStyle}`}>
                          {item.severity.label}
                        </span>
                      </div>
                      <div className="text-xs text-on-surface-variant">
                        {new Date(item.date).toLocaleDateString("en-US", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        · {item.fallback ? "Keyword" : "AI Model"}
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-primary text-[20px] shrink-0">chevron_right</span>
                  </Link>
                );
              })}
            </div>

            {/* Desktop & Tablet Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low font-label-uppercase text-label-uppercase text-secondary">
                    <th className="py-3 px-3 md:py-4 md:px-6 font-semibold hidden md:table-cell">#</th>
                    <th className="py-3 px-3 md:py-4 md:px-6 font-semibold">Date</th>
                    <th className="py-3 px-3 md:py-4 md:px-6 font-semibold">Score</th>
                    <th className="py-3 px-3 md:py-4 md:px-6 font-semibold">Category</th>
                    <th className="py-3 px-3 md:py-4 md:px-6 font-semibold hidden md:table-cell">Method</th>
                    <th className="py-3 px-3 md:py-4 md:px-6 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="font-body-md text-body-md text-on-surface">
                  {history.map((item, i) => {
                    const badgeStyle = SEVERITY_BADGE_STYLES[item.severity.label] || SEVERITY_BADGE_STYLES.Moderate;
                    return (
                      <tr
                        key={i}
                        className="border-b border-outline-variant hover:bg-surface-container-low transition-colors"
                        style={{ animation: `fadeSlideIn 0.4s ease-out ${i * 50}ms both` }}
                      >
                        <td className="py-3 px-3 md:py-4 md:px-6 text-on-surface-variant hidden md:table-cell">{i + 1}</td>
                        <td className="py-3 px-3 md:py-4 md:px-6">
                          {new Date(item.date).toLocaleDateString("en-US", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-3 px-3 md:py-4 md:px-6 font-medium">{Math.round(item.total_score)}</td>
                        <td className="py-3 px-3 md:py-4 md:px-6">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeStyle}`}>
                            {item.severity.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 md:py-4 md:px-6 hidden md:table-cell">
                          <span className={`text-xs ${item.fallback ? "text-[#F57C00]" : "text-primary"}`}>
                            {item.fallback ? "Keyword" : "AI Model"}
                          </span>
                        </td>
                        <td className="py-3 px-3 md:py-4 md:px-6 text-right">
                          <Link
                            className="text-primary hover:text-primary-container font-medium flex items-center justify-end gap-1"
                            href={`/result?id=${i}`}
                          >
                            Detail <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Summary Footer */}
            <div className="border-t border-outline-variant bg-surface-container-lowest px-3 py-3 md:px-6 md:py-4 flex items-center justify-between">
              <div className="font-caption-sm text-caption-sm text-secondary">
                {history.length} screening{history.length !== 1 ? "s" : ""} saved
              </div>
              <Link href="/chat" className="text-primary font-caption-sm text-caption-sm hover:underline flex items-center gap-1">
                New Screening <span className="material-symbols-outlined text-[16px]">add</span>
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-surface-container-lowest dark:bg-background w-full py-section-padding border-t border-outline-variant mt-auto">
        <div className="flex flex-col items-center text-center px-gutter max-w-container-max mx-auto">
          <p className="font-caption-sm text-caption-sm text-on-surface-variant max-w-2xl">
            MindCheck is not a replacement for professional medical diagnosis. Please contact a mental health professional if you are in an emergency.
          </p>
          <p className="font-caption-sm text-caption-sm text-on-surface-variant mt-2">© {new Date().getFullYear()} MindCheck. All rights reserved.</p>
        </div>
      </footer>

      <style jsx global>{`
        @keyframes fadeSlideIn {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </>
  );
}
