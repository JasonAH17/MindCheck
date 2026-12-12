"use client";

import Link from "next/link";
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
    <div className="min-h-screen flex flex-col bg-surface-container-lowest">
      <header className="bg-surface border-b border-outline-variant w-full sticky top-0 z-50">
        <div className="flex justify-between items-center h-16 px-gutter max-w-container-max mx-auto">
          <Link href="/" className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-2xl">psychology</span>
            <span className="text-xl font-bold text-primary">MindCheck</span>
          </Link>
          <Link href="/" className="text-sm text-on-surface-variant hover:text-primary">
            Back to Public Screening
          </Link>
        </div>
      </header>

      <main className="flex-grow flex items-center justify-center px-gutter py-12">
        <div className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-on-primary text-[20px]">shield_person</span>
            </div>
            <div>
              <h1 className="font-section-heading text-section-heading font-semibold text-on-surface">
                Team Portal Login
              </h1>
              <p className="font-caption-sm text-caption-sm text-on-surface-variant">
                IT / ComSec, Clinical Psychology, and ML Engineering
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded border border-red-200 bg-red-50 text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@mindcheck.app"
                className="w-full h-11 px-3 rounded border border-outline-variant bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 px-3 rounded border border-outline-variant bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-primary-container text-on-primary rounded font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-outline-variant text-xs text-on-surface-variant space-y-1">
            <p>Public users do not need an account to take a screening.</p>
            <p>Team accounts are provisioned exclusively by the IT / ComSec administrator.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
