"use client";

import Link from "next/link";
import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { MindCheckLogo } from "@/components/MindCheckLogo";
import {
  validateSingleAnswer,
  countMeaningfulWords,
  MIN_WORDS_PER_ANSWER,
} from "@/lib/validation";

/* ── 8 PHQ-8 Interview Questions (DAIC-WOZ style) ───────────────────────── */
const QUESTIONS = [
  "Let's start with things you usually enjoy. Lately, have you felt less interested in your hobbies or daily activities? Tell me a bit about how that's been.",
  "How has your mood been over the past couple of weeks? Have you been feeling down, depressed, or hopeless? Share whatever has been on your mind.",
  "Let's talk about your sleep. Have you had trouble falling asleep, staying asleep, or sleeping much more than usual lately?",
  "How has your energy level been? Do you often feel tired or drained during a typical day?",
  "What about your eating habits? Have you noticed a drop in appetite or found yourself overeating recently?",
  "How have you been feeling about yourself? Have there been times when you felt like a failure or like you let yourself or your family down?",
  "How has your focus and concentration been? For example, do you find it hard to stay focused when reading, studying, or watching something?",
  "Have you or people around you noticed changes in how you move or speak, like moving much slower than usual, or feeling restless and unable to sit still?",
];

const QUICK_OPTIONS = [
  "Not at all",
  "Several days",
  "More than half the days",
  "Nearly every day",
];

const ITEM_SHORT_NAMES = [
  "Loss of Interest",
  "Feeling Depressed",
  "Sleep Issues",
  "Fatigue",
  "Appetite Changes",
  "Self-Criticism",
  "Concentration",
  "Psychomotor",
];

type Message = { role: "bot" | "user"; text: string };

export default function ChatScreening() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    { role: "bot", text: "Hi! I'll ask you 8 short questions based on the PHQ-8 screening. Take your time and answer honestly. Your responses stay anonymous and are never stored on any server.\n\nLet's begin." },
    { role: "bot", text: QUESTIONS[0] },
  ]);
  const [consentScreening, setConsentScreening] = useState(false);
  const [consentResearch, setConsentResearch] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  /* auto-scroll on new messages */
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  /* focus input */
  useEffect(() => {
    if (!isSubmitting) inputRef.current?.focus();
  }, [currentStep, isSubmitting]);

  /* ── Submit all answers to backend ──────────────────────────────────── */
  const submitToBackend = useCallback(
    async (allAnswers: string[]) => {
      setIsSubmitting(true);
      setIsTyping(true);
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "Thank you for completing all 8 questions! I'm now analyzing your responses..." },
      ]);

      try {
        const res = await fetch("/api/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: allAnswers,
            consent_screening: consentScreening,
            consent_research_storage: consentResearch,
          }),
        });

        if (res.status === 422 || res.status === 400) {
          const errData = await res.json().catch(() => ({}));
          setIsTyping(false);
          setIsSubmitting(false);
          setMessages((prev) => [
            ...prev,
            {
              role: "bot",
              text: `${errData.error || "Your responses could not be evaluated reliably."} Please restart the screening and provide clear, detailed answers.`,
            },
          ]);
          return;
        }

        if (!res.ok) {
          console.warn(`Backend returned ${res.status}, falling back to local scoring`);
          throw "Fallback";
        }
        const data = await res.json();

        /* Store result in localStorage */
        const result = {
          ...data,
          answers: allAnswers,
          questions: QUESTIONS,
          itemShortNames: ITEM_SHORT_NAMES,
          date: new Date().toISOString(),
        };

        localStorage.setItem("mindcheck_latest_result", JSON.stringify(result));

        setIsTyping(false);
        setMessages((prev) => [
          ...prev,
          { role: "bot", text: "Analysis complete! Redirecting you to your results..." },
        ]);

        setTimeout(() => router.push("/result"), 1200);
      } catch (err) {
        console.warn("Prediction error:", err);
        setIsTyping(false);

        /* ── Fallback: keyword-based scoring ────────────────── */
        const fallbackScores: number[] = allAnswers.map((ans) => {
          const a = ans.toLowerCase().trim();
          if (/\b(not at all|never|no|none|tidak|ngga|ga|tidak pernah)\b/.test(a)) return 0;
          if (/\b(several days|sometimes|a little|occasionally|kadang|jarang)\b/.test(a)) return 1;
          if (/\b(more than half|often|frequently|most days|sering|lumayan sering)\b/.test(a)) return 2;
          if (/\b(nearly every day|always|every day|constantly|everyday|selalu|tiap hari|hampir tiap hari)\b/.test(a)) return 3;
          
          /* Sentiment-based fallback */
          const negWords = ["hopeless","worthless","empty","tired","sad","lonely","fail","useless","burden","numb","anxious","hate","depressed","miserable","terrible","awful","struggling","suffering","exhausted","overwhelmed","stressed","worried", "sedih", "capek", "lelah", "hampa", "kesepian", "gagal", "beban", "benci", "stres", "bingung", "hancur", "buruk"];
          const words = a.split(/\s+/);
          const negCount = words.filter((w) => negWords.includes(w)).length;
          if (negCount >= 3) return 3;
          if (negCount >= 2) return 2;
          if (negCount >= 1) return 1;
          return 1; // default middle score for ambiguous text

        });

        const totalScore = fallbackScores.reduce((s, v) => s + v, 0);
        let severity;
        if (totalScore <= 4) severity = { label: "Minimal", color: "green", description: "Minimal symptoms. No specific treatment is typically needed." };
        else if (totalScore <= 9) severity = { label: "Mild", color: "amber", description: "Mild symptoms. Watchful waiting and periodic check-ins are recommended." };
        else if (totalScore <= 14) severity = { label: "Moderate", color: "orange", description: "Moderate symptoms. Consultation with a mental health professional is recommended." };
        else if (totalScore <= 19) severity = { label: "Moderately Severe", color: "red-orange", description: "Moderately severe symptoms. Active treatment such as therapy or medical care is recommended." };
        else severity = { label: "Severe", color: "red", description: "Severe symptoms. Immediate consultation with a mental health specialist is strongly advised." };

        const combined = allAnswers.join(" ").toLowerCase();
        const negWordsList = ["hopeless","worthless","empty","tired","sad","lonely","fail","useless","burden","numb","anxious","hate","depressed","miserable","terrible","awful","struggling","suffering","exhausted","overwhelmed","stressed","worried", "sedih", "capek", "lelah", "hampa", "kesepian", "gagal", "beban", "benci", "stres", "bingung", "hancur", "buruk"];
        const foundNeg = negWordsList.filter((w) => combined.includes(w));
        const fillerPattern = /\b(um|uh|uhm|hmm|hm|like|you know)\b/gi;
        const fillerCount = (combined.match(fillerPattern) || []).length;

        const result = {
          scores: fallbackScores,
          total_score: totalScore,
          severity,
          filler_count: fillerCount,
          negative_words: foundNeg,
          positive_words: [],
          item_names: ITEM_SHORT_NAMES.map((n) => n.replace(/ /g, "")),
          answers: allAnswers,
          questions: QUESTIONS,
          itemShortNames: ITEM_SHORT_NAMES,
          date: new Date().toISOString(),
          fallback: true,
        };

        localStorage.setItem("mindcheck_latest_result", JSON.stringify(result));

        setMessages((prev) => [
          ...prev,
          { role: "bot", text: "Analysis complete (using local scoring as the model server is unavailable). Redirecting to your results..." },
        ]);
        setTimeout(() => router.push("/result"), 1200);
      }
    },
    [router, consentScreening, consentResearch],
  );

  /* ── Handle user answer ─────────────────────────────────────────────── */
  const handleAnswer = useCallback(
    (text: string) => {
      if (isSubmitting) return;

      const check = validateSingleAnswer(text, answers);
      if (!check.valid) {
        setInputError(check.message);
        return;
      }

      setInputError(null);
      const newAnswers = [...answers, text.trim()];
      setAnswers(newAnswers);
      setMessages((prev) => [...prev, { role: "user", text: text.trim() }]);
      setInputValue("");

      const nextStep = currentStep + 1;

      if (nextStep >= QUESTIONS.length) {
        /* All questions answered → submit */
        setCurrentStep(nextStep);
        submitToBackend(newAnswers);
      } else {
        /* Show typing indicator, then next question */
        setIsTyping(true);
        setCurrentStep(nextStep);
        setTimeout(() => {
          setIsTyping(false);
          setMessages((prev) => [
            ...prev,
            { role: "bot", text: QUESTIONS[nextStep] },
          ]);
        }, 800);
      }
    },
    [answers, currentStep, isSubmitting, submitToBackend],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAnswer(inputValue);
    }
  };

  const progress = Math.min(((currentStep) / QUESTIONS.length) * 100, 100);
  const isDone = currentStep >= QUESTIONS.length;

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-surface-container-lowest">
      {/* TopAppBar */}
      <header className="bg-surface-bright dark:bg-surface-dim font-section-heading text-section-heading w-full shrink-0 border-b border-outline-variant flex justify-between items-center h-14 px-4 sm:px-gutter z-50 gap-2">
        <Link href="/" className="flex items-center shrink-0">
          <MindCheckLogo
            size={26}
            wordmarkClassName="text-base sm:text-section-heading text-primary font-bold"
          />
        </Link>
        <div className="text-primary dark:text-primary-fixed text-xs sm:text-sm font-medium truncate text-center">
          {!hasStarted
            ? "Consent"
            : isDone
            ? "Complete"
            : `Q${currentStep + 1}/${QUESTIONS.length} · ${ITEM_SHORT_NAMES[currentStep]}`}
        </div>
        <Link href="/" className="text-sm text-secondary hover:opacity-80 transition-opacity active:opacity-70 shrink-0 px-1 py-1">
          Exit
        </Link>
      </header>

      <div className="flex-1 min-h-0 flex w-full overflow-hidden">
        {/* LEFT SIDEBAR */}
        <aside className="hidden md:flex flex-col w-[280px] shrink-0 border-r border-outline-variant bg-surface-container-lowest p-gutter justify-between h-full overflow-y-auto">
          <div>
            <h2 className="font-section-heading text-section-heading text-on-surface mb-stack-md">Questions</h2>
            <ul className="space-y-stack-sm flex flex-col">
              {QUESTIONS.map((_, i) => {
                const isCompleted = i < currentStep;
                const isCurrent = i === currentStep && !isDone;
                return (
                  <li
                    key={i}
                    className={`flex items-center gap-3 p-2 rounded transition-all duration-300 ${
                      isCurrent
                        ? "text-primary bg-surface-container-low border border-outline-variant"
                        : isCompleted
                        ? "text-secondary"
                        : "text-secondary"
                    }`}
                  >
                    <span className="material-symbols-outlined" data-icon={
                      isCompleted ? "check_circle" : isCurrent ? "radio_button_checked" : "radio_button_unchecked"
                    }>
                      {isCompleted ? "check_circle" : isCurrent ? "radio_button_checked" : "radio_button_unchecked"}
                    </span>
                    <span className={`font-caption-sm text-caption-sm ${
                      isCompleted ? "text-on-surface-variant" : isCurrent ? "font-bold" : "text-outline-variant"
                    }`}>
                      {ITEM_SHORT_NAMES[i]}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-stack-lg bg-surface-container-low border border-outline-variant rounded p-stack-md flex items-start gap-2 flex-col">
            <span className="material-symbols-outlined text-primary text-[20px]" data-icon="info">info</span>
            <p className="font-caption-sm text-caption-sm text-on-surface-variant">Answer honestly. Your responses stay anonymous and are never stored on a server.</p>
            <div className="w-full border-t border-outline-variant mt-4 pt-4 text-center">
              <p className="text-[11px] text-on-surface-variant opacity-60">© {new Date().getFullYear()} MindCheck. All rights reserved.</p>
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN */}
        <main className="flex-1 min-h-0 flex flex-col relative bg-surface-container-lowest overflow-hidden">
          {/* Progress Bar */}
          <div className="w-full h-1 bg-surface-variant absolute top-0 left-0 z-10">
            <div
              className="h-full bg-primary transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Chat Area */}
          {!hasStarted ? (
            <div className="flex-1 overflow-y-auto px-4 py-6 sm:p-gutter flex items-start sm:items-center justify-center">
              <div className="w-full max-w-xl bg-surface border border-outline-variant rounded-xl p-5 sm:p-8 shadow-sm flex flex-col gap-4 sm:gap-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-on-primary text-[20px]">verified_user</span>
                  </div>
                  <div>
                    <h1 className="font-section-heading text-section-heading text-on-surface font-semibold">Before We Begin</h1>
                    <p className="font-caption-sm text-caption-sm text-on-surface-variant">Please review and confirm your consent.</p>
                  </div>
                </div>

                <div className="bg-surface-container-low border border-outline-variant rounded-lg p-4 text-sm text-on-surface-variant space-y-2">
                  <p>MindCheck is an academic screening prototype based on PHQ-8. Results are estimates and do not replace professional medical diagnosis.</p>
                  <p>You do not need an account. By default, your answers are not stored on our server.</p>
                </div>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentScreening}
                    onChange={(e) => setConsentScreening(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-primary rounded"
                  />
                  <span className="text-sm text-on-surface">
                    <strong>Required:</strong> I confirm I am 18 or older, understand this is not a clinical diagnosis, and agree to start the screening.
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentResearch}
                    onChange={(e) => setConsentResearch(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-primary rounded"
                  />
                  <span className="text-sm text-on-surface-variant">
                    <strong>Optional (Anonymous Validation):</strong> Allow MindCheck to store my anonymous answers (no name or personal identity) for clinical psychology validation and ML model quality evaluation.
                  </span>
                </label>

                <div className="flex items-center justify-between pt-2">
                  <Link href="/" className="text-sm text-on-surface-variant hover:text-primary">
                    Cancel
                  </Link>
                  <button
                    onClick={() => setHasStarted(true)}
                    disabled={!consentScreening}
                    className="px-5 py-2.5 bg-primary-container text-on-primary rounded font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
                  >
                    Continue to Questions
                  </button>
                </div>
              </div>
            </div>
          ) : (
          <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-gutter pt-6 sm:pt-8 space-y-5 sm:space-y-stack-lg pb-6">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-2.5 sm:gap-4 items-end ${msg.role === "user" ? "justify-end w-full" : "max-w-[92%] sm:max-w-[80%]"}`}
                style={{
                  animation: "fadeSlideIn 0.4s ease-out",
                }}
              >
                {msg.role === "bot" && (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center shrink-0 p-1">
                    <MindCheckLogo size={20} showWordmark={false} />
                  </div>
                )}
                <div
                  className={`${
                    msg.role === "bot"
                      ? "bg-surface-container-lowest border border-outline-variant rounded-t-lg rounded-br-lg"
                      : "bg-[#EEEDFE] border border-outline-variant rounded-t-lg rounded-bl-lg max-w-[88%] sm:max-w-[80%]"
                  } p-3.5 sm:p-4`}
                >
                  <p className="text-sm sm:text-[15px] leading-relaxed text-on-surface whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex gap-4 items-end max-w-[80%]">
                <div className="w-8 h-8 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center shrink-0 p-1">
                  <MindCheckLogo size={22} showWordmark={false} />
                </div>
                <div className="bg-surface-container-lowest border border-outline-variant rounded-t-lg rounded-br-lg p-4 flex gap-1.5 items-center">
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>
          )}

          {/* Input Area Pinned Bottom */}
          {hasStarted && !isDone && (
            <div className="shrink-0 w-full bg-surface-container-lowest border-t border-outline-variant px-4 sm:px-gutter pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2">
              {inputError && (
                <div className="flex items-start gap-2 text-xs text-primary bg-surface-container-low border border-outline-variant rounded px-3 py-2">
                  <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">info</span>
                  <span>{inputError}</span>
                </div>
              )}
              {/* Text Input */}
              <div className="relative flex items-center">
                <input
                  ref={inputRef}
                  className={`w-full h-12 pl-3.5 pr-12 rounded-lg border ${
                    inputError ? "border-primary focus:border-primary" : "border-outline-variant focus:border-primary"
                  } focus:ring-0 focus:outline-none bg-surface-container-lowest text-on-surface placeholder:text-[#888780] text-base sm:text-[15px] transition-colors`}
                  placeholder="Write a short sentence describing how you feel..."
                  type="text"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (inputError) setInputError(null);
                  }}
                  onKeyDown={handleKeyDown}
                  disabled={isTyping || isSubmitting}
                />
                <button
                  onClick={() => handleAnswer(inputValue)}
                  disabled={!inputValue.trim() || isTyping || isSubmitting}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-primary hover:text-on-primary-fixed-variant transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-110 active:scale-90"
                >
                  <span className="material-symbols-outlined" data-icon="send">send</span>
                </button>
              </div>
              <div className="flex justify-between text-[11px] text-on-surface-variant opacity-75 px-1">
                <span>Answer naturally in at least {MIN_WORDS_PER_ANSWER} words.</span>
                <span>
                  {countMeaningfulWords(inputValue)} / {MIN_WORDS_PER_ANSWER}+ words
                </span>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Inline animation keyframes */}
      <style jsx global>{`
        @keyframes fadeSlideIn {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
