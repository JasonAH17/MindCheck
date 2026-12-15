"use client";

import Link from "next/link";
import { useState } from "react";

type MobileNavProps = {
  isFaqPage?: boolean;
};

export function MobileNav({ isFaqPage = false }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="flex lg:hidden items-center gap-2">
      <Link
        href="/chat"
        className="text-xs font-medium bg-primary-container text-on-primary px-3.5 py-2 rounded active:scale-95 transition-transform whitespace-nowrap"
      >
        Start
      </Link>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        className="w-10 h-10 flex items-center justify-center rounded-lg text-on-surface hover:bg-surface-container transition-colors"
      >
        <span className="material-symbols-outlined text-[24px]">
          {open ? "close" : "menu"}
        </span>
      </button>

      {open && (
        <div className="fixed inset-x-0 top-16 bg-surface border-b border-outline-variant shadow-lg z-50 px-5 py-4 flex flex-col gap-1">
          <Link
            href={isFaqPage ? "/#about-mindcheck" : "#about-mindcheck"}
            onClick={close}
            className="min-h-[44px] flex items-center text-sm font-medium text-on-surface hover:text-primary px-2 rounded-lg hover:bg-surface-container-low"
          >
            About MindCheck
          </Link>
          <Link
            href={isFaqPage ? "/#how-it-works" : "#how-it-works"}
            onClick={close}
            className="min-h-[44px] flex items-center text-sm font-medium text-on-surface hover:text-primary px-2 rounded-lg hover:bg-surface-container-low"
          >
            How it works
          </Link>
          <Link
            href="/faq"
            onClick={close}
            className={`min-h-[44px] flex items-center text-sm font-medium px-2 rounded-lg hover:bg-surface-container-low ${
              isFaqPage ? "text-primary font-semibold" : "text-on-surface hover:text-primary"
            }`}
          >
            FAQ &amp; Psychology Guide
          </Link>
          <Link
            href={isFaqPage ? "/#contact" : "#contact"}
            onClick={close}
            className="min-h-[44px] flex items-center text-sm font-medium text-on-surface hover:text-primary px-2 rounded-lg hover:bg-surface-container-low"
          >
            Contact Us
          </Link>
          <div className="my-1.5 border-t border-outline-variant" />
          <Link
            href="/history"
            onClick={close}
            className="min-h-[44px] flex items-center gap-2.5 text-sm font-medium text-on-surface hover:text-primary px-2 rounded-lg hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">history</span>
            Screening History
          </Link>
          <Link
            href="/login"
            onClick={close}
            className="min-h-[44px] flex items-center gap-2.5 text-sm font-medium text-on-surface hover:text-primary px-2 rounded-lg hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">admin_panel_settings</span>
            Team Portal
          </Link>
        </div>
      )}
    </div>
  );
}
