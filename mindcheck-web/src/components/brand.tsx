import Link from "next/link";

/* Logo mark: two soft overlapping shapes (teal + mint), a quiet nod to "talking it through". */
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden focusable="false">
      <rect x="2" y="4" width="20" height="18" rx="9" fill="#1c736b" />
      <rect x="11" y="11" width="19" height="17" rx="8.5" fill="#a9d3c9" fillOpacity="0.95" />
      <path d="M11 13.5a8.5 8.5 0 0 1 8.5-2.5H22v2a9 9 0 0 1-9 9h-2z" fill="#145750" fillOpacity="0.5" />
    </svg>
  );
}

export function Logo({ asLink = true }: { asLink?: boolean }) {
  const inner = (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-[22px] font-medium text-ink leading-none">MindCheck</span>
    </span>
  );
  if (!asLink) return inner;
  return (
    <Link href="/" className="inline-flex items-center min-h-11 rounded-lg" aria-label="MindCheck home">
      {inner}
    </Link>
  );
}

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-outline-variant bg-background">
      <div className="max-w-container-max mx-auto px-gutter py-10 flex flex-col md:flex-row justify-between gap-6 text-[14px] text-on-surface-variant">
        <div className="flex flex-col gap-3 max-w-md">
          <Logo />
          <p className="text-pretty">
            MindCheck is an academic screening prototype and not a replacement for a professional diagnosis. If you are in
            danger right now, call <a href="tel:112" className="underline underline-offset-4">112</a>.
          </p>
        </div>
        <p className="md:self-end">© {new Date().getFullYear()} MindCheck</p>
      </div>
    </footer>
  );
}
