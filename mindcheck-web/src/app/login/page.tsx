"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MindCheckLogo } from "@/components/MindCheckLogo";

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
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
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
        <div className="flex justify-between items-center h-16 px-4 sm:px-gutter max-w-container-max mx-auto">
          <Link href="/" className="flex items-center">
            <MindCheckLogo size={30} wordmarkClassName="text-lg sm:text-xl font-bold text-primary" />
          </Link>
          <Link href="/" className="text-xs sm:text-sm text-on-surface-variant hover:text-primary">
            <span className="sm:hidden">Back</span>
            <span className="hidden sm:inline">Back to Public Screening</span>
          </Link>
        </div>
      </header>

      <main className="flex-grow flex items-center justify-center px-4 sm:px-gutter py-8 sm:py-12">
        <div className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <MindCheckLogo size={42} showWordmark={false} />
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

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Email</label>
              <input
                type="email"
                name="portal_email"
                autoComplete="off"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@mindcheck.app"
                className="w-full h-11 px-3 rounded border border-outline-variant bg-surface-container-lowest text-base sm:text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Password</label>
              <input
                type="password"
                name="portal_password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 px-3 rounded border border-outline-variant bg-surface-container-lowest text-base sm:text-sm text-on-surface focus:outline-none focus:border-primary"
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
