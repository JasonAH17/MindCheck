"use client";

import { useState } from "react";

const TEAM_EMAILS = [
  "jason.alexander@binus.ac.id",
  "muhammad.alghifari011@binus.ac.id",
];

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const to = TEAM_EMAILS.join(",");
    const finalSubject = subject.trim() || `MindCheck Inquiry from ${name.trim()}`;
    const bodyLines = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      "",
      message.trim(),
    ];
    const mailtoUrl = `mailto:${to}?subject=${encodeURIComponent(finalSubject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
    window.location.href = mailtoUrl;
    setStatus("Your email client has been opened with both MindCheck team addresses pre-filled.");
  };

  const handleCopyEmails = async () => {
    try {
      await navigator.clipboard.writeText(TEAM_EMAILS.join(", "));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {/* Left: Contact Info */}
      <div className="lg:col-span-5 space-y-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
            Contact Us
          </p>
          <h2 className="text-2xl md:text-[30px] font-semibold tracking-tight text-on-surface leading-tight">
            Get in touch with the MindCheck team
          </h2>
          <p className="text-[15px] text-on-surface-variant leading-relaxed">
            Have feedback, academic collaboration inquiries, or questions about the platform? Send us a message directly via email.
          </p>
        </div>

        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Direct Team Emails
          </p>
          <ul className="space-y-2 text-sm">
            {TEAM_EMAILS.map((addr) => (
              <li key={addr} className="flex items-center gap-2 text-on-surface">
                <span className="material-symbols-outlined text-primary text-[18px]">mail</span>
                <a href={`mailto:${addr}`} className="hover:text-primary hover:underline break-all">
                  {addr}
                </a>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={handleCopyEmails}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <span className="material-symbols-outlined text-[16px]">content_copy</span>
            {copied ? "Copied both email addresses" : "Copy both email addresses"}
          </button>
        </div>
      </div>

      {/* Right: Email Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-6 md:p-8 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-on-surface mb-1.5">Your Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full h-11 px-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-base sm:text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-on-surface mb-1.5">Your Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-base sm:text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-on-surface mb-1.5">Subject</label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Feedback, collaboration, or question"
            className="w-full h-11 px-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-base sm:text-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-on-surface mb-1.5">Message</label>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message to the MindCheck team..."
            className="w-full p-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-base sm:text-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        {status && (
          <div className="bg-surface-container-low border-l-2 border-primary rounded-r px-3.5 py-2.5 text-xs text-on-surface-variant">
            {status}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <span className="text-xs text-on-surface-variant">
            Sends to both team addresses above.
          </span>
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 sm:py-2.5 bg-primary-container text-on-primary rounded-lg text-sm font-medium hover:opacity-90 active:scale-95 transition-all"
          >
            Send Email
          </button>
        </div>
      </form>
    </div>
  );
}
