import Link from "next/link";
import { Logo, SiteFooter } from "@/components/brand";
import { ArrowRight, Device, Info, Lock, Message, Shield, Bookmark, Heart } from "@/components/icons";

const STEPS = [
  { icon: Message, title: "Answer in your own words", desc: "Eight questions about the past two weeks, at your own pace. No multiple choice." },
  { icon: Shield, title: "We read your answers", desc: "A language model estimates how often each symptom shows up in what you wrote." },
  { icon: Heart, title: "See your estimate", desc: "A score from 0 to 24, a category, and gentle suggestions for what to do next." },
  { icon: Bookmark, title: "Keep it on your device", desc: "Save results to this browser and look back over time. Nothing needs an account." },
];

const RANGES = [
  { range: "0–4", label: "Minimal", desc: "Normal ups and downs.", dot: "bg-bar-minimal" },
  { range: "5–9", label: "Mild", desc: "Keep an eye on how you feel.", dot: "bg-bar-mild" },
  { range: "10–14", label: "Moderate", desc: "Talking with a professional is recommended.", dot: "bg-bar-moderate" },
  { range: "15–19", label: "Moderately severe", desc: "Therapy or medical support is recommended.", dot: "bg-bar-modsevere" },
  { range: "20–24", label: "Severe", desc: "Please reach out to a specialist soon.", dot: "bg-bar-severe" },
];

const NAV_LINK =
  "min-h-11 inline-flex items-center text-[15px] text-on-surface-variant hover:text-ink transition-colors";

export default function Home() {
  return (
    <>
      {/* Top nav */}
      <nav className="w-full sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-outline-variant/70">
        <div className="flex justify-between items-center h-[68px] px-gutter max-w-container-max mx-auto">
          <Logo />
          <div className="hidden md:flex items-center gap-8">
            <a className={NAV_LINK} href="#how-it-works">How it works</a>
            <a className={NAV_LINK} href="#about-phq8">About PHQ-8</a>
            <Link className={NAV_LINK} href="/history">History</Link>
            <Link className={NAV_LINK} href="/login">Team portal</Link>
            <Link
              href="/chat"
              className="min-h-11 inline-flex items-center gap-2 text-[15px] font-semibold bg-ink text-white px-5 rounded-full hover:bg-primary transition-colors"
            >
              Start screening
            </Link>
          </div>
          <div className="flex md:hidden items-center gap-2">
            <Link href="/history" className="min-h-11 inline-flex items-center px-2 text-[15px] text-on-surface-variant">History</Link>
            <Link href="/chat" className="min-h-11 inline-flex items-center font-semibold bg-ink text-white px-4 rounded-full text-[15px]">
              Start
            </Link>
          </div>
        </div>
      </nav>

      <main id="main" className="flex-grow w-full">
        {/* Hero */}
        <section className="max-w-container-max mx-auto px-gutter pt-12 md:pt-20 pb-20 md:pb-28 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-14 lg:gap-16 items-center">
          <div className="flex flex-col items-start">
            <span className="inline-flex items-center gap-2 rounded-full bg-white border border-outline-variant px-3.5 py-1.5 text-[13px] font-medium text-on-surface-variant shadow-[var(--shadow-soft)]">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
              Anonymous · About 5 minutes · Free
            </span>

            <h1 className="font-display text-balance text-[44px] sm:text-[56px] lg:text-[68px] leading-[1.02] font-normal text-ink mt-6">
              Understand what you&apos;ve been{" "}
              <em className="italic text-primary">going through</em>
            </h1>

            <p className="text-pretty text-[18px] leading-relaxed text-on-surface-variant max-w-[30rem] mt-6">
              A quiet check-in that gives you an estimate of how you&apos;ve been feeling lately. Eight short questions,
              answered in your own words. Not a diagnosis.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-9">
              <Link
                href="/chat"
                className="group inline-flex items-center gap-2 h-[52px] px-7 rounded-full bg-primary text-white text-[16px] font-semibold shadow-[var(--shadow-lift)] hover:bg-primary-strong transition-colors"
              >
                Start screening
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center h-[52px] px-6 rounded-full text-[16px] font-medium text-ink border border-field-border/60 hover:bg-white transition-colors"
              >
                How it works
              </a>
            </div>

            <ul className="flex flex-wrap gap-x-5 gap-y-3 mt-10 text-[14px] text-on-surface-variant">
              <li className="inline-flex items-center gap-2"><Lock className="text-primary" /> No account</li>
              <li className="inline-flex items-center gap-2"><Device className="text-primary" /> Stays on your device</li>
              <li className="inline-flex items-center gap-2"><Info className="text-primary" /> Not a diagnosis</li>
            </ul>
          </div>

          {/* Product preview */}
          <div aria-hidden className="relative">
            <div className="absolute -inset-4 sm:-inset-6 rounded-[40px] bg-calm paper" />
            <div className="absolute -right-2 -top-8 w-40 h-40 rounded-full bg-bubble/50 blur-2xl" />

            <div className="relative bg-white rounded-[28px] shadow-[var(--shadow-lift)] p-5 sm:p-6 sm:pb-16 flex flex-col gap-3 max-w-[480px] mx-auto lg:mr-0">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                <span className="text-[13px] font-semibold text-ink">Question 1 of 8</span>
                <span className="w-24 h-1.5 rounded-full bg-calm overflow-hidden">
                  <span className="block h-full bg-primary rounded-full" style={{ width: "12.5%" }} />
                </span>
              </div>
              <div className="bg-muted-surface rounded-2xl rounded-tl-md px-4 py-3 text-[14.5px] leading-relaxed text-ink max-w-[90%]">
                Lately, have you felt less interested in your hobbies or daily activities?
              </div>
              <div className="self-end bg-bubble rounded-2xl rounded-tr-md px-4 py-3 text-[14.5px] leading-relaxed text-ink max-w-[80%]">
                Kind of. I&apos;ve been skipping things I used to enjoy.
              </div>
              <div className="bg-muted-surface rounded-2xl rounded-tl-md px-4 py-3 text-[14.5px] leading-relaxed text-ink max-w-[75%]">
                Thanks for sharing that. Next, let&apos;s talk about your mood.
              </div>
              <div className="flex items-center gap-1.5 px-2 pt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-fixed-dim" />
                <span className="w-1.5 h-1.5 rounded-full bg-primary-fixed-dim" />
                <span className="w-1.5 h-1.5 rounded-full bg-primary-fixed-dim" />
              </div>
            </div>

            <div className="relative sm:absolute sm:left-[calc(50%-260px)] lg:-left-12 sm:-bottom-10 mt-4 sm:mt-0 bg-white rounded-2xl shadow-[var(--shadow-lift)] p-4 w-[220px] flex flex-col gap-2">
              <span className="text-[12px] font-medium text-on-surface-variant">Your estimate</span>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-[38px] leading-none text-ink">8</span>
                <span className="text-[14px] text-on-surface-variant">/24</span>
                <span className="ml-auto text-[13px] font-semibold text-warn-text bg-warn-bg rounded-full px-2.5 py-0.5">Mild</span>
              </div>
              <div className="flex gap-1 mt-1">
                {["bg-bar-minimal", "bg-bar-mild", "bg-calm", "bg-calm", "bg-calm"].map((c, i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${c}`} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="max-w-container-max mx-auto px-gutter py-20 md:py-24 scroll-mt-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-16 items-end">
            <div>
              <p className="text-[14px] font-semibold text-primary">How it works</p>
              <h2 className="font-display text-balance text-[36px] md:text-[44px] leading-[1.1] text-ink mt-2">
                Four calm steps, no sign-up
              </h2>
            </div>
            <p className="text-pretty text-[17px] leading-relaxed text-on-surface-variant md:max-w-md md:justify-self-end">
              You can stop at any time. Your answers are only stored if you choose to share them anonymously.
            </p>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-12">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="bg-white rounded-3xl border border-outline-variant p-6 flex flex-col gap-4 hover:shadow-[var(--shadow-soft)] hover:-translate-y-0.5 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-2xl bg-tint text-primary flex items-center justify-center">
                    <step.icon size={20} />
                  </span>
                  <span className="font-display text-[28px] text-primary-fixed-dim" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="text-[18px] font-semibold text-ink mt-2">{step.title}</h3>
                <p className="text-pretty text-[15px] leading-relaxed text-on-surface-variant">{step.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* PHQ-8 */}
        <section id="about-phq8" className="scroll-mt-20 px-3 sm:px-6">
          <div className="bg-calm rounded-[40px] max-w-[1280px] mx-auto">
            <div className="max-w-container-max mx-auto px-gutter py-16 md:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              <div className="flex flex-col gap-5">
                <p className="text-[14px] font-semibold text-primary-strong">About the questionnaire</p>
                <h2 className="font-display text-balance text-[36px] md:text-[44px] leading-[1.1] text-ink -mt-2">What is the PHQ-8?</h2>
                <p className="text-pretty text-[17px] leading-relaxed text-on-surface-variant">
                  The Patient Health Questionnaire (PHQ-8) is a screening tool used by health professionals. MindCheck
                  estimates a score in the same 0–24 range from what you write, so treat it as a starting point, not a
                  result from a clinician.
                </p>

                <div className="bg-white/70 rounded-3xl p-5 md:p-6 mt-2">
                  <div className="flex gap-1.5" aria-hidden>
                    {RANGES.map((r) => (
                      <span key={r.range} className={`h-2 flex-1 rounded-full ${r.dot}`} />
                    ))}
                  </div>
                  <ul className="flex flex-col divide-y divide-outline-variant mt-4">
                    {RANGES.map((r) => (
                      <li key={r.range} className="grid grid-cols-[14px_56px_1fr] items-baseline gap-3 py-2.5 text-[15px]">
                        <span className={`w-2.5 h-2.5 rounded-full ${r.dot} translate-y-[1px]`} />
                        <span className="font-semibold text-ink tabular-nums">{r.range}</span>
                        <span className="text-on-surface-variant">
                          <span className="font-semibold text-ink">{r.label}.</span> {r.desc}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <figure className="flex flex-col gap-3">
                <div className="w-full aspect-video rounded-3xl overflow-hidden bg-calm-deep shadow-[var(--shadow-lift)] ring-8 ring-white/60">
                  <iframe
                    width="100%"
                    height="100%"
                    src="https://www.youtube.com/embed/8Su5VtKeXU8"
                    title="How to cope with depression, by The School of Life"
                    frameBorder="0"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
                <figcaption className="text-[14px] text-on-surface-variant px-2">
                  &ldquo;How to cope with depression&rdquo;, a short video by The School of Life.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="max-w-container-max mx-auto px-gutter py-20 md:py-28">
          <div className="relative overflow-hidden rounded-[40px] bg-ink text-white px-8 py-14 md:px-16 md:py-20 flex flex-col md:flex-row md:items-end justify-between gap-10">
            <div className="absolute -right-20 -top-24 w-80 h-80 rounded-full bg-primary/50 blur-3xl" aria-hidden />
            <div className="absolute right-40 -bottom-32 w-72 h-72 rounded-full bg-bubble/25 blur-3xl" aria-hidden />
            <div className="relative max-w-xl">
              <h2 className="font-display text-balance text-[36px] md:text-[52px] leading-[1.05]">
                Ready when <em className="italic text-accent">you</em> are.
              </h2>
              <p className="text-pretty text-[17px] leading-relaxed text-white/75 mt-4">
                Take five minutes for yourself. You can stop at any time, and nothing is saved unless you choose to.
              </p>
            </div>
            <Link
              href="/chat"
              className="relative group inline-flex items-center gap-2 h-[52px] px-7 rounded-full bg-background text-ink text-[16px] font-semibold hover:bg-white transition-colors self-start md:self-auto"
            >
              Start screening
              <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
