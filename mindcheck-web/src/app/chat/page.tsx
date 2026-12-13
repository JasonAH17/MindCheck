"use client";

import Link from "next/link";
import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Logo, LogoMark } from "@/components/brand";
import { ArrowLeft, ArrowRight, Check, Heart, Info, Lock, Send, Shield } from "@/components/icons";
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
  "Loss of interest",
  "Feeling down",
  "Sleep",
  "Energy",
  "Appetite",
  "How you see yourself",
  "Concentration",
  "Moving or speaking",
];

type Message = { role: "bot" | "user"; text: string };

export default function ChatScreening() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    { role: "bot", text: "Hi! I'll ask you 8 short questions based on the PHQ-8 screening. Take your time and answer in your own words. Your answers are only stored if you chose to share them.\n\nLet's begin." },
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
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  /* auto-scroll on new messages */
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  /* focus input */
  useEffect(() => {
    if (hasStarted && !isSubmitting && !isTyping) inputRef.current?.focus();
  }, [hasStarted, currentStep, isSubmitting, isTyping]);

  /* warn before closing the tab mid-screening, so answers aren't lost by accident */
  const inProgress = answers.length > 0 && currentStep < QUESTIONS.length;
  useEffect(() => {
    if (!inProgress) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [inProgress]);

  useEffect(() => () => {
    if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
  }, []);

  const handleExit = () => {
    if (inProgress && !window.confirm("Leave the screening? Your answers so far will not be saved.")) return;
    router.push("/");
  };

  /* ── Submit all answers to backend ──────────────────────────────────── */
  const submitToBackend = useCallback(
    async (allAnswers: string[]) => {
      setIsSubmitting(true);
      setIsTyping(true);
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "Thank you for completing all 8 questions! I'm now analyzing your responses..." },
      ]);
      slowTimerRef.current = setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          { role: "bot", text: "Still working on it. If the model server was asleep, waking it up can take up to a minute. Please keep this page open." },
        ]);
      }, 8000);
      const stopSlowNotice = () => {
        if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
        slowTimerRef.current = null;
      };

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

        stopSlowNotice();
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
        stopSlowNotice();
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

  /* Let the user change their previous answer (removes it and the question that followed). */
  const handleEditLast = () => {
    if (answers.length === 0 || isTyping || isSubmitting) return;
    const last = answers[answers.length - 1];
    setAnswers(answers.slice(0, -1));
    setMessages((prev) => {
      const next = [...prev];
      if (next[next.length - 1]?.role === "bot") next.pop();
      if (next[next.length - 1]?.role === "user") next.pop();
      return next;
    });
    setCurrentStep((s) => s - 1);
    setInputValue(last);
    setInputError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAnswer(inputValue);
    }
  };

  const isDone = currentStep >= QUESTIONS.length;

  /* ── Consent screen ─────────────────────────────────────────────────── */
  if (!hasStarted) {
    return (
      <>
        <header className="w-full sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-outline-variant/70">
          <div className="flex justify-between items-center h-[68px] px-gutter max-w-container-max mx-auto">
            <Logo />
            <Link href="/" className="min-h-11 px-3 -mr-3 inline-flex items-center text-[15px] text-on-surface-variant hover:text-ink transition-colors">
              Exit
            </Link>
          </div>
        </header>

        <main className="flex-grow w-full px-4 sm:px-gutter py-10 md:py-16">
          <div
            className="w-full max-w-2xl mx-auto bg-white rounded-[32px] border border-outline-variant shadow-[var(--shadow-soft)] p-6 sm:p-10 flex flex-col gap-7"
            style={{ animation: "fadeSlideIn 0.4s ease-out" }}
          >
            <div>
              <p className="text-[14px] font-semibold text-primary">Before you start</p>
              <h1 className="font-display text-[36px] md:text-[44px] leading-[1.1] text-ink mt-1">A few things to know</h1>
            </div>

            <ul className="flex flex-col gap-4">
              {[
                { icon: Info, text: "MindCheck is an academic screening prototype. Your result is an estimate and does not replace a diagnosis from a professional." },
                { icon: Lock, text: "You don't need an account, and you can stop at any time." },
                { icon: Shield, text: "Your answers are only stored if you choose to share them below, and never with your name." },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex gap-4 items-start">
                  <span className="w-10 h-10 shrink-0 rounded-2xl bg-calm text-primary-strong flex items-center justify-center">
                    <Icon size={18} />
                  </span>
                  <p className="text-pretty text-[15.5px] leading-relaxed text-on-surface-variant pt-2">{text}</p>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-3">
              {[
                {
                  checked: consentScreening,
                  set: setConsentScreening,
                  tag: "Required",
                  text: "I am 18 or older, I understand this is not a clinical diagnosis, and I agree to start.",
                },
                {
                  checked: consentResearch,
                  set: setConsentResearch,
                  tag: "Optional",
                  text: "Share my anonymous answers (no name or identity) so psychologists can check the model's accuracy.",
                },
              ].map((opt) => (
                <label
                  key={opt.tag}
                  className={`flex items-start gap-4 cursor-pointer rounded-2xl border p-4 transition-colors ${
                    opt.checked ? "border-primary bg-tint" : "border-outline-variant hover:border-field-border"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={(e) => opt.set(e.target.checked)}
                    className="mt-0.5 w-5 h-5 accent-primary shrink-0 cursor-pointer"
                  />
                  <span className="text-[15px] leading-relaxed text-on-surface-variant">
                    <span className="block text-[13px] font-semibold uppercase tracking-[0.06em] text-ink mb-0.5">{opt.tag}</span>
                    {opt.text}
                  </span>
                </label>
              ))}
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              <Link href="/" className="min-h-11 inline-flex items-center justify-center px-2 text-[15px] text-on-surface-variant hover:text-ink transition-colors">
                Cancel
              </Link>
              <button
                onClick={() => setHasStarted(true)}
                disabled={!consentScreening}
                className="group inline-flex items-center justify-center gap-2 h-[52px] px-7 cursor-pointer rounded-full bg-primary text-white text-[16px] font-semibold shadow-[var(--shadow-lift)] hover:bg-primary-strong disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed transition"
              >
                Continue to questions
                <ArrowRight className="transition-transform group-enabled:group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </main>
      </>
    );
  }

  /* ── Chat screen ────────────────────────────────────────────────────── */
  return (
    <>
      <header className="w-full sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-outline-variant/70">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] md:grid-cols-[1fr_auto_1fr] items-center h-[68px] px-4 md:px-gutter max-w-[1280px] mx-auto gap-3 md:gap-4">
          <span className="hidden sm:block"><Logo asLink={false} /></span>
          <span className="sm:hidden"><LogoMark /></span>
          <div
            className="flex flex-col items-center gap-2 w-full max-w-[300px] mx-auto md:w-[300px]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={QUESTIONS.length}
            aria-valuenow={Math.min(currentStep, QUESTIONS.length)}
            aria-label="Screening progress"
          >
            <span className="text-[13px] md:text-[14px] font-semibold text-ink whitespace-nowrap">
              {isDone ? "All questions answered" : `Question ${currentStep + 1} of ${QUESTIONS.length}`}
            </span>
            <div className="w-full flex gap-1">
              {QUESTIONS.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
                    i < currentStep ? "bg-primary" : i === currentStep && !isDone ? "bg-primary-fixed-dim" : "bg-calm"
                  }`}
                />
              ))}
            </div>
          </div>
          <button
            onClick={handleExit}
            className="justify-self-end min-h-11 px-3 -mr-3 text-[15px] text-on-surface-variant hover:text-ink transition-colors cursor-pointer"
          >
            Exit
          </button>
        </div>
      </header>

      <div className="flex-1 w-full max-w-[1180px] mx-auto px-4 md:px-gutter flex gap-10">
        {/* Sidebar stepper */}
        <aside className="hidden lg:flex flex-col gap-6 w-[250px] shrink-0 pt-10 sticky top-[68px] self-start">
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">Topics</p>
          <ol className="relative flex flex-col gap-1 -mt-2">
            <span className="absolute left-[15px] top-4 bottom-4 w-px bg-outline-variant" aria-hidden />
            {ITEM_SHORT_NAMES.map((name, i) => {
              const isCompleted = i < currentStep;
              const isCurrent = i === currentStep && !isDone;
              return (
                <li
                  key={name}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`relative flex items-center gap-3 py-1.5 text-[15px] transition-colors duration-300 ${
                    isCurrent ? "text-ink font-semibold" : isCompleted ? "text-on-surface-variant" : "text-on-surface-variant/80"
                  }`}
                >
                  <span
                    className={`relative z-10 w-[31px] h-[31px] rounded-full flex items-center justify-center text-[13px] tabular-nums transition-colors ${
                      isCompleted
                        ? "bg-bubble text-ink"
                        : isCurrent
                        ? "bg-primary text-white shadow-[0_0_0_4px_var(--color-tint)]"
                        : "bg-background border border-outline-variant text-on-surface-variant"
                    }`}
                  >
                    {isCompleted ? <Check size={15} strokeWidth={2.25} /> : i + 1}
                  </span>
                  <span>{name}</span>
                  {isCompleted && <span className="sr-only">(answered)</span>}
                </li>
              );
            })}
          </ol>
          <div className="bg-bubble/60 rounded-3xl p-5 text-[14px] leading-relaxed text-ink flex gap-3">
            <Heart size={18} className="shrink-0 mt-0.5 text-primary-strong" />
            <span>There are no wrong answers. Write as much or as little as feels right.</span>
          </div>
        </aside>

        {/* Conversation */}
        <main className="flex-1 min-w-0 flex flex-col pt-8 md:pt-10">
          <div className="flex-1 flex flex-col gap-5 pb-6" role="log" aria-live="polite" aria-label="Conversation">
            {messages.map((msg, i) => {
              const qIndex = msg.role === "bot" ? QUESTIONS.indexOf(msg.text) : -1;
              if (msg.role === "user") {
                return (
                  <div
                    key={i}
                    className="self-end max-w-[85%] md:max-w-[65%] bg-bubble text-ink rounded-3xl rounded-tr-lg px-5 py-3.5 text-[16px] leading-relaxed whitespace-pre-line"
                    style={{ animation: "fadeSlideIn 0.35s ease-out" }}
                  >
                    <span className="sr-only">You: </span>
                    {msg.text}
                  </div>
                );
              }
              return (
                <div key={i} className="flex gap-3 items-start max-w-[92%] md:max-w-[80%]" style={{ animation: "fadeSlideIn 0.35s ease-out" }}>
                  <span className="hidden sm:flex w-9 h-9 shrink-0 rounded-full bg-white border border-outline-variant items-center justify-center">
                    <LogoMark size={20} />
                  </span>
                  <div className="flex flex-col gap-2 min-w-0">
                    {qIndex >= 0 && (
                      <span className="text-[12.5px] font-semibold text-primary">
                        Question {qIndex + 1} · {ITEM_SHORT_NAMES[qIndex]}
                      </span>
                    )}
                    <div className="bg-white border border-outline-variant rounded-3xl rounded-tl-lg px-5 py-4 text-[16px] leading-relaxed text-ink whitespace-pre-line shadow-[0_1px_2px_rgba(37,35,47,0.03)]">
                      <span className="sr-only">MindCheck: </span>
                      {msg.text}
                    </div>
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex gap-3 items-center" role="status" aria-label="MindCheck is typing">
                <span className="hidden sm:flex w-9 h-9 shrink-0 rounded-full bg-white border border-outline-variant items-center justify-center">
                  <LogoMark size={20} />
                </span>
                <div className="bg-white border border-outline-variant rounded-3xl rounded-tl-lg px-5 py-4 flex gap-1.5 items-center">
                  <span className="w-2 h-2 bg-primary-fixed-dim rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-primary-fixed-dim rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-primary-fixed-dim rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {!isDone && (
            <div className="sticky bottom-0 bg-gradient-to-t from-background from-80% to-transparent pt-6 pb-5 md:pb-8 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3 px-1">
                <label htmlFor="answer" className="text-[14px] font-semibold text-ink">Your answer</label>
                {answers.length > 0 && (
                  <button
                    type="button"
                    onClick={handleEditLast}
                    disabled={isTyping || isSubmitting}
                    className="min-h-11 -my-3 px-2 -mr-2 inline-flex items-center gap-1.5 text-[14px] font-medium text-primary hover:text-primary-strong disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowLeft size={15} /> Change my last answer
                  </button>
                )}
              </div>
              {inputError && (
                <div id="answer-error" role="alert" className="flex gap-2 items-start text-[14px] text-warn-text bg-warn-bg rounded-2xl px-4 py-2.5">
                  <Info size={16} className="shrink-0 mt-0.5" />
                  {inputError}
                </div>
              )}
              <div
                className={`flex items-end gap-2 bg-white rounded-3xl border p-2 pl-4 shadow-[var(--shadow-soft)] transition focus-within:ring-4 focus-within:ring-tint ${
                  inputError ? "border-warn-text" : "border-field-border focus-within:border-primary"
                }`}
              >
                <textarea
                  id="answer"
                  ref={inputRef}
                  rows={2}
                  aria-invalid={inputError ? true : undefined}
                  aria-describedby={inputError ? "answer-error answer-hint" : "answer-hint"}
                  className="flex-1 min-w-0 resize-none bg-transparent py-2.5 text-[16px] leading-relaxed text-ink placeholder:text-outline focus:outline-none focus-visible:outline-none"
                  placeholder="Write a few sentences about how it's been..."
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
                  disabled={isTyping || isSubmitting}
                  aria-label="Send answer"
                  className="w-12 h-12 shrink-0 cursor-pointer rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary-strong active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <Send size={18} />
                </button>
              </div>
              <div id="answer-hint" className="flex justify-between gap-3 text-[13px] text-on-surface-variant px-2">
                <span>
                  At least {MIN_WORDS_PER_ANSWER} words.<span className="hidden sm:inline"> Enter to send, Shift+Enter for a new line.</span>
                </span>
                <span className="whitespace-nowrap tabular-nums">{countMeaningfulWords(inputValue)} / {MIN_WORDS_PER_ANSWER}+ words</span>
              </div>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
