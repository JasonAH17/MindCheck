import Link from "next/link";
import { MindCheckLogo } from "@/components/MindCheckLogo";

const FAQ_GROUPS = [
  {
    title: "Understanding Depression & Daily Coping",
    subtitle: "General psychology guidance for navigating low mood, stress, and emotional fatigue.",
    items: [
      {
        q: "What is the difference between everyday sadness and clinical depression?",
        a: "Everyday sadness is a normal emotional response to a specific setback and usually eases as circumstances improve. Clinical depression lasts at least two weeks and affects multiple areas of life at once, such as sleep, appetite, energy, concentration, and interest in activities you normally enjoy.",
      },
      {
        q: "How can I cope when I feel overwhelmed or mentally exhausted?",
        a: "Start by shrinking the day down to one small, manageable step rather than trying to solve everything at once. Pause for slow breathing (inhale 4 seconds, exhale 6 seconds), drink water, step away from screens for 10 minutes, and write down what is weighing on you so your mind does not have to hold everything at once.",
      },
      {
        q: "What should I do if I have lost interest in hobbies I used to enjoy?",
        a: "Loss of interest (anhedonia) is a common symptom of low mood and burnout. Psychologists often recommend gentle behavioral activation: commit to just 5 to 10 minutes of a low-effort activity without expecting immediate excitement. Action often comes before motivation returns, not after.",
      },
      {
        q: "How are sleep problems connected to mood and depression?",
        a: "Sleep and mood influence each other in both directions. Poor sleep makes emotional regulation harder, while stress or low mood disrupts deep sleep. Keeping a consistent wake-up time, reducing caffeine after early afternoon, and avoiding bright screens 45 minutes before bed can gradually stabilize your rhythm.",
      },
      {
        q: "How do I deal with constant self-criticism or feeling like a failure?",
        a: "Notice harsh inner thoughts as mental habits rather than objective facts. Try asking yourself: 'Would I speak this way to a close friend going through the same thing?' Replacing all-or-nothing statements ('I always fail') with realistic, specific observations helps reduce emotional weight.",
      },
      {
        q: "When I cannot focus on studying or working, what helps?",
        a: "Difficulty concentrating is a recognized cognitive sign of stress and depression, not laziness. Break tasks into 15-minute focus blocks with short breaks, remove extra browser tabs, and prioritize only the top one or two tasks for the day.",
      },
    ],
  },
  {
    title: "Seeking Professional Help & Supporting Others",
    subtitle: "Knowing when to reach out and how to talk about mental health safely.",
    items: [
      {
        q: "When should I consider talking to a psychologist or counselor?",
        a: "You do not need to wait until things feel unbearable. Consider reaching out if low mood, anxiety, sleep disruption, or exhaustion lasts more than two weeks, interferes with school, work, or relationships, or feels too heavy to carry alone.",
      },
      {
        q: "What is the difference between a psychologist and a psychiatrist?",
        a: "A clinical psychologist specializes in psychological assessment and evidence-based talk therapy (such as CBT) to help you build coping strategies. A psychiatrist is a medical doctor who can diagnose mental health conditions and prescribe medication when clinically needed. Both often work together.",
      },
      {
        q: "How can I support a friend or family member who seems depressed?",
        a: "Listen without rushing to fix their problem or minimize what they feel. Simple statements like 'I am here for you, and you do not have to go through this alone' matter more than advice. Gently encourage professional support and offer practical help, such as accompanying them to an appointment.",
      },
      {
        q: "What should I do if I or someone nearby is in an immediate crisis?",
        a: "Please do not rely on any online screening tool during an emergency. Contact local emergency services right away (119 or 112 in Indonesia), reach out to a trusted family member or friend nearby, or go to the nearest hospital emergency unit.",
      },
    ],
  },
  {
    title: "About MindCheck & Your Privacy",
    subtitle: "How the PHQ-8 screening works and how your responses are handled.",
    items: [
      {
        q: "Is MindCheck a medical diagnosis?",
        a: "No. MindCheck provides an automated screening estimate based on the PHQ-8 framework. It is designed to encourage early self-reflection and help you decide whether to seek professional support, not to replace a licensed clinician.",
      },
      {
        q: "Are my answers stored on a server?",
        a: "Not by default. You can complete the screening without saving any text on our server. Anonymous answers are only stored if you explicitly opt in before starting so our clinical psychology and ML teams can validate and improve model quality.",
      },
      {
        q: "What language works best when answering the 8 questions?",
        a: "English is recommended because the underlying model was trained on English clinical interviews (DAIC-WOZ). Indonesian or mixed-language responses are still accepted, with a note indicating that estimates may be slightly less precise.",
      },
      {
        q: "How long does the screening take?",
        a: "Around 3 to 5 minutes. You answer 8 open-ended questions at your own pace and immediately receive your score breakdown and guidance.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <>
      {/* TopNavBar */}
      <nav className="w-full top-0 sticky bg-surface dark:bg-on-background border-b border-outline-variant z-50">
        <div className="flex justify-between items-center h-16 px-gutter max-w-container-max mx-auto">
          <Link href="/" className="flex items-center">
            <MindCheckLogo
              size={34}
              wordmarkClassName="text-xl md:text-hero-lg md:font-hero-lg font-bold text-primary dark:text-inverse-primary tracking-tight"
            />
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="/#about-mindcheck">About</Link>
            <Link className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="/#how-it-works">How it works</Link>
            <Link className="font-body-md text-body-md text-primary font-semibold transition-colors" href="/faq">FAQ</Link>
            <Link className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="/history">History</Link>
            <Link className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors" href="/login">Team Portal</Link>
            <Link href="/chat" className="font-body-md text-body-md bg-primary-container text-on-primary px-5 py-2.5 rounded active:scale-95 duration-150 hover:opacity-90 whitespace-nowrap">
              Start Screening
            </Link>
          </div>

          <div className="flex md:hidden items-center gap-3">
            <Link href="/" className="text-sm text-on-surface-variant hover:text-primary">Home</Link>
            <Link href="/chat" className="text-sm bg-primary-container text-on-primary px-3 py-1.5 rounded">Start</Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-container-max mx-auto px-gutter py-12 md:py-16 space-y-14">
        {/* Header */}
        <section className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
            Psychology & Screening Guide
          </p>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-on-surface leading-tight">
            Frequently Asked Questions
          </h1>
          <p className="text-[15px] text-on-surface-variant leading-relaxed">
            Clear answers on mental health, everyday coping strategies, when to seek professional care, and how MindCheck works.
          </p>
        </section>

        {/* Grouped Accordions */}
        <div className="space-y-12">
          {FAQ_GROUPS.map((group) => (
            <section key={group.title} className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start pt-8 border-t border-outline-variant">
              <div className="lg:col-span-4 space-y-2">
                <h2 className="text-lg font-semibold text-on-surface">{group.title}</h2>
                <p className="text-sm text-on-surface-variant leading-relaxed">{group.subtitle}</p>
              </div>

              <div className="lg:col-span-8 divide-y divide-outline-variant border-y border-outline-variant">
                {group.items.map((item) => (
                  <details key={item.q} className="group py-4">
                    <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-medium text-on-surface text-[15px] hover:text-primary transition-colors">
                      <span>{item.q}</span>
                      <span className="material-symbols-outlined text-secondary text-xl shrink-0 transition-transform duration-200 group-open:rotate-180">
                        expand_more
                      </span>
                    </summary>
                    <p className="mt-3 text-sm text-on-surface-variant leading-relaxed pr-6">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Bottom CTA */}
        <section className="rounded-2xl bg-[#1e174a] text-white p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="text-xl md:text-2xl font-semibold">Still have questions or want to check in?</h2>
            <p className="text-sm text-[#e3dfff]/85">
              Start an anonymous 5-minute PHQ-8 screening or reach out to our team directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/chat"
              className="bg-white text-[#1e174a] px-5 py-2.5 rounded font-medium hover:opacity-90 transition-opacity"
            >
              Start Screening
            </Link>
            <Link
              href="/#contact"
              className="border border-white/30 text-white px-5 py-2.5 rounded font-medium hover:bg-white/10 transition-colors"
            >
              Contact Us
            </Link>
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
          <p className="font-caption-sm text-caption-sm text-on-surface-variant opacity-60">
            © {new Date().getFullYear()} MindCheck. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  );
}
