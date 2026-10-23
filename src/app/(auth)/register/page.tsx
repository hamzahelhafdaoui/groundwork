"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const normalized = handle.toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (normalized.length < 3) {
      setError("Handle must be at least 3 characters (letters, numbers, _).");
      setPending(false);
      return;
    }
    const { error: err } = await authClient.signUp.email({
      email,
      password,
      name,
      handle: normalized,
    } as Parameters<typeof authClient.signUp.email>[0] & { handle: string });
    setPending(false);
    if (err) {
      setError(err.message ?? "Registration failed");
      return;
    }
    router.push("/home");
    router.refresh();
  }

  const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "Groundwork";

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 bg-black">
      <div className="w-full max-w-md">
        <h1 className="text-[28px] font-bold mb-1">Join {appName}</h1>
        <p className="text-fg-secondary text-[15px] mb-8">
          One account for posts, articles, campaigns, training, and the library.
          Legal name and public location are not required.
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="text-[13px] text-fg-secondary" htmlFor="name">
              Display name
            </label>
            <Input
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-[13px] text-fg-secondary" htmlFor="handle">
              Handle
            </label>
            <Input
              id="handle"
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              className="mt-1"
              placeholder="your_handle"
            />
          </div>
          <div>
            <label className="text-[13px] text-fg-secondary" htmlFor="email">
              Email
            </label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-[13px] text-fg-secondary" htmlFor="password">
              Password (min 10)
            </label>
            <Input
              id="password"
              type="password"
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
            {pending ? "Creating…" : "Create account"}
          </Button>
        </form>
        <p className="mt-6 text-[14px] text-fg-secondary">
          Already have an account?{" "}
          <Link href="/login" className="text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
