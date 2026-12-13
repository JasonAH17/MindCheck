"use client";

import Link from "next/link";
import { Logo } from "@/components/brand";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function TeamLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr) {
        setError("Invalid email or password.");
        setLoading(false);
        return;
      }

      const verifyRes = await fetch("/api/auth/me", { method: "POST" });
      if (!verifyRes.ok) {
        await supabase.auth.signOut();
        setError("Your account is suspended, revoked, or not authorized for the Team Portal.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-background/85 backdrop-blur-md border-b border-outline-variant/70 w-full sticky top-0 z-50">
        <div className="flex justify-between items-center h-[68px] px-4 sm:px-gutter max-w-container-max mx-auto">
          <Logo />
          <Link href="/" className="min-h-11 inline-flex items-center text-[15px] text-on-surface hover:text-primary transition-colors">
            Back to screening
          </Link>
        </div>
      </header>

      <main className="flex-grow flex items-start md:items-center justify-center px-gutter py-12">
        <div className="w-full max-w-md bg-white rounded-[32px] border border-outline-variant shadow-[var(--shadow-soft)] p-6 sm:p-10 flex flex-col gap-6">
          <div>
            <p className="text-[14px] font-semibold text-primary">Team portal</p>
            <h1 className="font-display text-[40px] leading-[1.05] text-ink mt-1">Sign in</h1>
            <p className="text-[15px] text-on-surface-variant mt-1">
              For IT / ComSec, clinical psychology and ML engineering staff.
            </p>
          </div>

          {error && (
            <div id="login-error" role="alert" className="p-3 rounded-xl bg-error-container text-on-error-container text-[14px]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="email" className="block text-[14px] font-semibold text-on-surface mb-1.5">Email</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@mindcheck.app"
                aria-describedby={error ? "login-error" : undefined}
                className="w-full h-12 px-4 rounded-2xl border border-field-border bg-white text-[16px] text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-fixed-dim"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-[14px] font-semibold text-on-surface mb-1.5">Password</label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                aria-describedby={error ? "login-error" : undefined}
                className="w-full h-12 px-4 rounded-2xl border border-field-border bg-white text-[16px] text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-fixed-dim"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[52px] mt-2 cursor-pointer bg-primary text-white rounded-full font-semibold hover:bg-primary-strong disabled:opacity-50 disabled:cursor-wait transition-colors"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="bg-background rounded-2xl p-4 text-[14px] text-on-surface-variant leading-relaxed space-y-1">
            <p>Public users don&apos;t need an account to take a screening.</p>
            <p>Team accounts are created by the IT / ComSec administrator.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
