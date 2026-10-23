"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/home";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const { error: err } = await authClient.signIn.email({
      email,
      password,
    });
    setPending(false);
    if (err) {
      setError(err.message ?? "Sign in failed");
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function passkey() {
    setError(null);
    try {
      await authClient.signIn.passkey();
      router.push(next);
      router.refresh();
    } catch {
      setError("Passkey sign-in failed or is unavailable on this device.");
    }
  }

  const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "Groundwork";

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 bg-black">
      <div className="w-full max-w-md">
        <h1 className="text-[28px] font-bold mb-1">{appName}</h1>
        <p className="text-fg-secondary text-[15px] mb-8">
          Sign in to publish, organize, and learn together.
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="text-[13px] text-fg-secondary" htmlFor="email">
              Email
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-[13px] text-fg-secondary" htmlFor="password">
              Password
            </label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1"
            />
          </div>
          {error && (
            <p className="text-danger text-[13px]" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        <Button
          type="button"
          variant="secondary"
          className="w-full mt-3"
          onClick={passkey}
        >
          Sign in with passkey
        </Button>
        <p className="mt-6 text-[14px] text-fg-secondary">
          No account?{" "}
          <Link href="/register" className="text-accent hover:underline">
            Create one
          </Link>
        </p>
        <p className="mt-4 text-[12px] text-fg-muted leading-relaxed">
          Pseudonymous participation is supported. Phone numbers and contact
          books are not required. Password recovery does not restore lost
          message encryption keys.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
