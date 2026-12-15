import Link from "next/link";
import { MindCheckLogo } from "@/components/MindCheckLogo";
import { ContactForm } from "@/components/ContactForm";
import { MobileNav } from "@/components/MobileNav";
import { SmoothScrollButton } from "@/components/SmoothScrollButton";

export default function Home() {
  return (
    <>
      {/* TopNavBar */}
      <nav className="w-full top-0 sticky bg-surface dark:bg-on-background border-b border-outline-variant z-50">
        <div className="flex justify-between items-center h-16 px-gutter max-w-container-max mx-auto">
          {/* Logo */}
          <Link href="/" className="flex items-center">
            <MindCheckLogo
              size={34}
              wordmarkClassName="text-xl md:text-hero-lg md:font-hero-lg font-bold text-primary dark:text-inverse-primary tracking-tight"
            />
          </Link>

          {/* Desktop Links */}
          <div className="hidden lg:flex items-center gap-6">
            <SmoothScrollButton targetId="about-mindcheck" className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors">About</SmoothScrollButton>
            <SmoothScrollButton targetId="how-it-works" className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors">How it works</SmoothScrollButton>
            <Link className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="/faq">FAQ</Link>
            <SmoothScrollButton targetId="contact" className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors">Contact</SmoothScrollButton>
            <Link className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="/history">History</Link>
            <Link className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="/login">Team Portal</Link>
            <Link href="/chat" className="font-body-md text-body-md bg-primary-container text-on-primary px-5 py-2.5 rounded-lg active:scale-95 duration-150 hover:opacity-90 whitespace-nowrap font-medium">
              Start Screening
            </Link>
          </div>

          {/* Mobile Links */}
          <MobileNav />
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow flex flex-col items-center w-full max-w-container-max mx-auto px-4 sm:px-gutter py-6 md:py-section-padding gap-8 md:gap-stack-lg mt-2 md:mt-14">
        {/* Hero Section */}
        <section className="w-full grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left: Content (60%) */}
          <div className="md:col-span-7 flex flex-col gap-4">
            <h1 className="font-hero-lg-mobile md:font-hero-lg text-hero-lg-mobile md:text-hero-lg text-on-surface">
              Understand your mental health in 5 minutes
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-lg">
              8 short PHQ-8 based questions. Anonymous, free, and does not replace professional diagnosis.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-3.5 mt-2">
              <Link
                href="/chat"
                className="w-full sm:w-auto text-center font-body-md text-body-md bg-primary-container text-on-primary px-6 py-3 rounded-lg active:scale-95 transition-all duration-200 hover:opacity-95 hover:shadow-md font-medium"
              >
                Start Screening
              </Link>
              <SmoothScrollButton
                targetId="how-it-works"
                className="w-full sm:w-auto inline-flex items-center justify-center font-body-md text-body-md px-5 py-3 rounded-lg border border-outline-variant bg-surface text-on-surface hover:border-primary hover:bg-surface-container-low hover:text-primary active:scale-95 transition-all duration-200 font-medium"
              >
                How it works
              </SmoothScrollButton>
            </div>
          </div>

          {/* Right: Abstract Decorative Block (40%) */}
          <div className="md:col-span-5 relative h-44 sm:h-56 md:h-80 w-full flex justify-center items-center overflow-hidden px-4">
            {/* Stacked Cards */}
            <div className="absolute bg-surface w-4/5 h-36 md:h-48 border border-outline-variant rounded-lg rotate-6 opacity-60"></div>
            <div className="absolute bg-surface w-4/5 h-36 md:h-48 border border-outline-variant rounded-lg -rotate-3 opacity-80"></div>
            {/* Main Foreground Card */}
            <div className="relative bg-surface w-4/5 h-36 md:h-48 border border-outline-variant rounded-lg p-6 flex flex-col justify-center items-center shadow-sm">
              <span className="font-label-uppercase text-label-uppercase text-secondary mb-2">PHQ-8 SCORE</span>
              <span className="text-4xl md:text-5xl font-bold text-primary mb-4">14</span>
              {/* Fake Bar Chart Snippet */}
              <div className="w-full flex gap-2 h-10 items-end px-4">
                <div className="w-1/4 bg-surface-variant h-1/2 rounded-t"></div>
                <div className="w-1/4 bg-primary-fixed-dim h-3/4 rounded-t"></div>
                <div className="w-1/4 bg-primary-container h-full rounded-t"></div>
                <div className="w-1/4 bg-surface-variant h-1/4 rounded-t"></div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Cards Row */}
        <section className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="bg-surface border-[0.5px] border-outline-variant rounded-lg p-6 flex flex-col gap-2 hover:shadow-md transition-shadow duration-300">
            <span className="material-symbols-outlined text-primary mb-2 text-[24px]" data-icon="visibility_off" style={{ fontVariationSettings: "'FILL' 0, 'wght' 300" }}>visibility_off</span>
            <h3 className="font-section-heading text-section-heading text-on-surface">Anonymous & Free</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">No account needed. Your answers are never stored on a server, and history stays on your device.</p>
          </div>
          <div className="bg-surface border-[0.5px] border-outline-variant rounded-lg p-6 flex flex-col gap-2 hover:shadow-md transition-shadow duration-300">
            <span className="material-symbols-outlined text-primary mb-2 text-[24px]" data-icon="assignment" style={{ fontVariationSettings: "'FILL' 0, 'wght' 300" }}>assignment</span>
            <h3 className="font-section-heading text-section-heading text-on-surface">PHQ-8 Based</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">Built on a clinically validated questionnaire used by healthcare professionals worldwide.</p>
          </div>
          <div className="bg-surface border-[0.5px] border-outline-variant rounded-lg p-6 flex flex-col gap-2 hover:shadow-md transition-shadow duration-300">
            <span className="material-symbols-outlined text-primary mb-2 text-[24px]" data-icon="bolt" style={{ fontVariationSettings: "'FILL' 0, 'wght' 300" }}>bolt</span>
            <h3 className="font-section-heading text-section-heading text-on-surface">Instant Results</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">Get an immediate score breakdown and clear guidance right after you finish.</p>
          </div>
        </section>

        {/* About MindCheck Section */}
        <section id="about-mindcheck" className="w-full mt-20 scroll-mt-24 border-t border-outline-variant pt-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                About MindCheck
              </p>
              <h2 className="text-2xl md:text-[30px] font-semibold tracking-tight text-on-surface leading-tight">
                A calmer way to check in on how you feel
              </h2>
              <p className="text-[15px] text-on-surface-variant leading-relaxed">
                Many people hesitate to take a mental health screening because traditional forms feel clinical, rigid, or intimidating. MindCheck replaces multiple-choice checkboxes with a short guided conversation.
              </p>
              <p className="text-[15px] text-on-surface-variant leading-relaxed">
                You answer 8 open-ended questions in your own words. Our language model, trained on the DAIC-WOZ clinical interview corpus, evaluates patterns in your responses to estimate a PHQ-8 score and highlight areas worth paying attention to.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-surface-container-low border border-outline-variant/80 rounded-xl p-6 space-y-2">
                <span className="text-xs font-mono font-semibold text-primary">01</span>
                <h3 className="text-base font-semibold text-on-surface">Expressive, Not Rigid</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Write naturally about your sleep, mood, energy, and focus instead of forcing your feelings into a single multiple-choice option.
                </p>
              </div>

              <div className="bg-surface-container-low border border-outline-variant/80 rounded-xl p-6 space-y-2">
                <span className="text-xs font-mono font-semibold text-primary">02</span>
                <h3 className="text-base font-semibold text-on-surface">Built-In Quality Checks</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Multi-layer input validation ensures random or off-topic text is never turned into a misleading score, keeping estimates meaningful.
                </p>
              </div>

              <div className="bg-surface-container-low border border-outline-variant/80 rounded-xl p-6 space-y-2">
                <span className="text-xs font-mono font-semibold text-primary">03</span>
                <h3 className="text-base font-semibold text-on-surface">Privacy by Default</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  No sign-up or personal identity is required. By default, your responses are never saved to a server, and personal history stays in your browser.
                </p>
              </div>

              <div className="bg-surface-container-low border border-outline-variant/80 rounded-xl p-6 space-y-2">
                <span className="text-xs font-mono font-semibold text-primary">04</span>
                <h3 className="text-base font-semibold text-on-surface">Human-in-the-Loop Review</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  When users explicitly opt in, anonymous transcripts can be reviewed by clinical psychology and ML teams to monitor accuracy and reduce bias.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* PHQ-8 Educational Section */}
        <section id="about-phq8" className="w-full mt-20 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left: Clean Clinical Overview & Monochromatic Purple Scale */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="space-y-3">
                <h2 className="text-2xl md:text-[30px] font-semibold tracking-tight text-on-surface leading-tight">
                  What is the PHQ-8?
                </h2>
                <p className="text-[15px] text-on-surface-variant leading-relaxed">
                  The Patient Health Questionnaire (PHQ-8) is a clinically validated screening framework used worldwide to assess depression symptom frequency over the past two weeks across 8 core areas.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-medium text-secondary pb-1 border-b border-outline-variant">
                  <span>Severity Scale</span>
                  <span className="font-mono">0–24 points</span>
                </div>

                {[
                  { range: "0–4", label: "Minimal", pill: "bg-[#ebe7ff] text-[#2a1f7a]", note: "Normal emotional ups and downs; routine self-care is usually enough." },
                  { range: "5–9", label: "Mild", pill: "bg-[#d5ceff] text-[#24196b]", note: "Mild symptoms with little daily disruption; monitor over time." },
                  { range: "10–14", label: "Moderate", pill: "bg-[#8d84db] text-white", note: "Noticeable daily impact; speaking with a professional is advised." },
                  { range: "15–19", label: "Moderately Severe", pill: "bg-[#534ab7] text-white", note: "Significant symptoms; active therapy or medical support is recommended." },
                  { range: "20–24", label: "Severe", pill: "bg-[#2a1f7a] text-white", note: "Severe symptoms; prompt specialist evaluation is strongly advised." },
                ].map((item) => (
                  <div
                    key={item.range}
                    className="grid grid-cols-1 sm:grid-cols-[205px_1fr] items-baseline gap-1.5 sm:gap-4 py-2 border-b border-outline-variant/50 last:border-b-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`font-mono text-xs font-semibold px-2 py-0.5 rounded ${item.pill} w-14 text-center shrink-0`}>
                        {item.range}
                      </span>
                      <span className="text-sm font-semibold text-on-surface">{item.label}</span>
                    </div>
                    <p className="text-[13px] text-on-surface-variant leading-relaxed">
                      {item.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Deep Purple Anchored Video Panel */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#1e174a] p-4 sm:p-5 text-white shadow-lg">
                <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">
                  <iframe
                    width="100%"
                    height="100%"
                    src="https://www.youtube.com/embed/8Su5VtKeXU8"
                    title="How To Cope With Depression - The School of Life"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="mt-4 px-1 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">How to Cope With Depression</p>
                    <p className="text-xs text-[#c5c0ff] mt-0.5">The School of Life · Educational overview</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Steps */}
        <section id="how-it-works" className="w-full mt-14 scroll-mt-24 p-2 -m-2">
          <div className="text-center space-y-2 mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
              Process
            </p>
            <h2 className="text-2xl md:text-[28px] font-semibold tracking-tight text-on-surface">
              How It Works
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
            {[
              { icon: "chat_bubble", title: "Answer 8 Questions", desc: "Respond to 8 open-ended PHQ-8 questions in your own words at your own pace." },
              { icon: "psychology", title: "Text Analysis", desc: "Your responses are evaluated by an MPNet language model trained on DAIC-WOZ clinical interviews." },
              { icon: "analytics", title: "Get Your Score", desc: "View your per-question breakdown, total PHQ-8 score, and severity category." },
              { icon: "history", title: "Track Progress", desc: "Save results to your local browser history and review changes over time." },
            ].map((step, i) => (
              <div
                key={i}
                className="group bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-3 hover:-translate-y-1 hover:border-primary/50 hover:shadow-md transition-all duration-200"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-lg bg-primary-fixed flex items-center justify-center group-hover:bg-primary-container transition-colors duration-200">
                    <span className="material-symbols-outlined text-primary group-hover:text-on-primary text-[22px] transition-colors duration-200" data-icon={step.icon}>
                      {step.icon}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-secondary">0{i + 1}</span>
                </div>
                <h3 className="text-base font-semibold text-on-surface pt-1">{step.title}</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>
        {/* Privacy & Clinical Boundaries Band */}
        <section id="privacy" className="w-full mt-14 md:mt-20 scroll-mt-24">
          <div className="rounded-2xl bg-[#1e174a] text-white p-6 sm:p-8 md:p-12 grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#c5c0ff]">
                Privacy & Responsible Use
              </p>
              <h2 className="text-2xl md:text-[28px] font-semibold tracking-tight leading-snug">
                Your privacy comes first, and your safety always matters more than a score.
              </h2>
              <p className="text-sm md:text-[15px] text-[#e3dfff]/85 leading-relaxed">
                Before starting, you choose whether your anonymous answers may be stored for academic quality review. If you decline, only minimal technical telemetry (without your text) is recorded. MindCheck is an early reflection tool and never replaces a licensed psychologist or psychiatrist.
              </p>
            </div>
            <div className="lg:col-span-5 flex flex-col gap-3 bg-white/5 border border-white/10 rounded-xl p-6 text-sm">
              <div className="flex items-start gap-3">
                <span className="font-mono text-xs text-[#c5c0ff] mt-0.5">01</span>
                <p className="text-[#f3eff9]">Zero account or personal identity required for screening.</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="font-mono text-xs text-[#c5c0ff] mt-0.5">02</span>
                <p className="text-[#f3eff9]">Optional research storage follows strict opt-in consent.</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="font-mono text-xs text-[#c5c0ff] mt-0.5">03</span>
                <p className="text-[#f3eff9]">Immediate emergency guidance is shown if crisis language is detected.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Us Section */}
        <section id="contact" className="w-full mt-20 mb-8 scroll-mt-24 border-t border-outline-variant pt-14">
          <ContactForm />
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full py-section-padding border-t border-outline-variant bg-surface-container-lowest dark:bg-background mt-auto">
        <div className="flex flex-col items-center text-center px-gutter max-w-container-max mx-auto gap-4">
          <MindCheckLogo size={32} showWordmark={false} />
          <p className="font-caption-sm text-caption-sm text-on-surface-variant max-w-2xl">
            MindCheck is not a replacement for professional medical diagnosis. Please contact mental health professionals if you are in an emergency.
          </p>
          <p className="font-caption-sm text-caption-sm text-on-surface-variant opacity-60">© {new Date().getFullYear()} MindCheck. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
}
