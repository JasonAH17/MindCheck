import Link from "next/link";
import { MindCheckLogo } from "@/components/MindCheckLogo";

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
          <div className="hidden md:flex items-center gap-8">
            <a className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="#how-it-works">How it works</a>
            <Link className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="/history">History</Link>
            <Link className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="/login">Team Portal</Link>
            <Link href="/chat" className="font-body-md text-body-md bg-primary-container text-on-primary px-5 py-3 rounded active:scale-95 duration-150 hover:opacity-90 whitespace-nowrap">
              Start Screening
            </Link>
          </div>

          {/* Mobile Links */}
          <div className="flex md:hidden items-center gap-4">
            <Link href="/history" className="text-on-surface-variant hover:text-primary p-2 flex items-center">
              <span className="material-symbols-outlined text-2xl" data-icon="history">history</span>
            </Link>
            <Link href="/login" className="text-on-surface-variant hover:text-primary p-2 flex items-center" title="Team Portal">
              <span className="material-symbols-outlined text-2xl" data-icon="admin_panel_settings">admin_panel_settings</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow flex flex-col items-center w-full max-w-container-max mx-auto px-gutter py-section-padding gap-stack-lg mt-8 md:mt-16">
        {/* Hero Section */}
        <section className="w-full grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left: Content (60%) */}
          <div className="md:col-span-7 flex flex-col gap-stack-md">
            <h1 className="font-hero-lg-mobile md:font-hero-lg text-hero-lg-mobile md:text-hero-lg text-on-surface">
              Understand your mental health in 5 minutes
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-lg">
              8 short PHQ-8 based questions. Anonymous, free, and does not replace professional diagnosis.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-4">
              <Link href="/chat" className="font-body-md text-body-md bg-primary-container text-on-primary px-5 py-3 rounded active:scale-95 duration-150 hover:opacity-90">
                Start Screening
              </Link>
              <a className="font-body-md text-body-md text-primary font-medium hover:underline flex items-center gap-1" href="#how-it-works">
                How it works <span className="material-symbols-outlined text-sm" data-icon="arrow_forward">arrow_forward</span>
              </a>
            </div>
          </div>

          {/* Right: Abstract Decorative Block (40%) */}
          <div className="md:col-span-5 relative h-48 md:h-80 w-full flex justify-center items-center">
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
        <section id="how-it-works" className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 scroll-mt-24">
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
                    className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-baseline gap-1.5 sm:gap-4 py-2 border-b border-outline-variant/50 last:border-b-0"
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
        <section className="w-full mt-12">
          <h2 className="font-section-heading text-section-heading text-on-surface mb-8 text-center">How It Works</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: "chat_bubble", title: "Answer 8 Questions", desc: "Respond to 8 open-ended PHQ-8 questions in your own words at your own pace." },
              { icon: "psychology", title: "Text Analysis", desc: "Your responses are evaluated by an MPNet language model trained on DAIC-WOZ clinical interviews." },
              { icon: "analytics", title: "Get Your Score", desc: "View your per-question breakdown, total PHQ-8 score, and severity category." },
              { icon: "history", title: "Track Progress", desc: "Save results to your local browser history and review changes over time." },
            ].map((step, i) => (
              <div key={i} className="flex flex-col items-center text-center gap-3 p-4">
                <div className="w-12 h-12 rounded-full bg-primary-container flex items-center justify-center mb-2">
                  <span className="material-symbols-outlined text-on-primary text-[22px]" data-icon={step.icon}>{step.icon}</span>
                </div>
                <span className="font-label-uppercase text-label-uppercase text-secondary">Step {i + 1}</span>
                <h3 className="font-body-md text-body-md font-semibold text-on-surface">{step.title}</h3>
                <p className="font-caption-sm text-caption-sm text-on-surface-variant">{step.desc}</p>
              </div>
            ))}
          </div>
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
