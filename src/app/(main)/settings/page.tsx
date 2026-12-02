"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SettingsPage() {
  const router = useRouter();
  const [mutualAidShare, setMutualAidShare] = useState(20);
  const [locale, setLocale] = useState("en");
  const [saved, setSaved] = useState(false);
  const [keywords, setKeywords] = useState<Array<{ id: string; keyword: string }>>(
    [],
  );
  const [newKeyword, setNewKeyword] = useState("");

  useEffect(() => {
    const m = document.cookie.match(/(?:^|; )gw_locale=([^;]+)/);
    if (m) setLocale(decodeURIComponent(m[1]!));
    fetch("/api/mutes")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.keywords) setKeywords(d.keywords);
      })
      .catch(() => {});
  }, []);

  async function saveDiscover() {
    await fetch("/api/discover/feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mutualAidShare }),
    });
    setSaved(true);
  }

  async function resetDiscover() {
    await fetch("/api/discover/feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reset: true }),
    });
    setMutualAidShare(20);
    setSaved(true);
  }

  function setLang(next: string) {
    document.cookie = `gw_locale=${next};path=/;max-age=31536000;samesite=lax`;
    setLocale(next);
    router.refresh();
  }

  async function logout() {
    await authClient.signOut();
    router.push("/explore");
    router.refresh();
  }

  return (
    <div className="px-4 py-4 space-y-8">
      <div>
        <h1 className="text-[20px] font-bold">Settings</h1>
        <p className="text-[14px] text-fg-secondary mt-1">
          Privacy, recommendations, language, and account security.
        </p>
      </div>

      <section id="privacy">
        <h2 className="text-[16px] font-semibold">Privacy overview</h2>
        <ul className="mt-2 space-y-2 text-[14px] text-fg-secondary leading-relaxed">
          <li>
            <strong className="text-fg">Public:</strong> posts, articles,
            videos, campaigns, and PDFs marked public; public training rooms.
          </li>
          <li>
            <strong className="text-fg">Access-controlled:</strong> protected
            account content, follower-only posts, private training membership,
            campaign review documents.
          </li>
          <li>
            <strong className="text-fg">End-to-end encrypted:</strong> direct
            messages and DM attachments (Matrix). Not copied to app DB/logs.
          </li>
          <li>
            <strong className="text-fg">Metadata retained:</strong> account
            identifiers, timestamps, follow graphs, ranking audit summaries,
            moderation action histories — see docs/DATA_FLOWS.md.
          </li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-3 text-[14px]">
          <Link href="/legal/privacy" className="text-accent hover:underline">
            Privacy policy draft
          </Link>
          <Link href="/legal/guidelines" className="text-accent hover:underline">
            Community guidelines
          </Link>
          <Link href="/legal/ranking" className="text-accent hover:underline">
            Ranking policy
          </Link>
        </div>
      </section>

      <section id="discover">
        <h2 className="text-[16px] font-semibold">Discover controls</h2>
        <p className="text-[13px] text-fg-muted mt-1">
          Mutual aid share of Discover slots (default 20%). Following remains
          chronological regardless.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <Input
            type="number"
            min={0}
            max={100}
            value={mutualAidShare}
            onChange={(e) => setMutualAidShare(Number(e.target.value))}
            className="w-24"
            aria-label="Mutual aid share percent"
          />
          <span className="text-[14px] text-fg-secondary">%</span>
          <Button size="sm" onClick={saveDiscover}>
            Save
          </Button>
          <Button size="sm" variant="secondary" onClick={resetDiscover}>
            Reset
          </Button>
        </div>
        {saved && (
          <p className="text-[13px] text-success mt-2">Preferences saved.</p>
        )}
      </section>

      <section id="mutes">
        <h2 className="text-[16px] font-semibold">Keyword mutes</h2>
        <p className="text-[13px] text-fg-muted mt-1">
          Hide posts containing these words from your Following feed. Matching
          is case-insensitive substring.
        </p>
        <div className="mt-3 flex gap-2">
          <Input
            value={newKeyword}
            onChange={(e) => setNewKeyword(e.target.value)}
            placeholder="Add keyword"
            className="max-w-xs"
          />
          <Button
            size="sm"
            onClick={async () => {
              const res = await fetch("/api/mutes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ keyword: newKeyword }),
              });
              if (!res.ok) return;
              const data = await res.json();
              setKeywords((k) => [...k, { id: data.id, keyword: data.keyword }]);
              setNewKeyword("");
            }}
          >
            Add
          </Button>
        </div>
        <ul className="mt-3 space-y-2">
          {keywords.length === 0 && (
            <li className="text-[13px] text-fg-muted">No keyword mutes yet.</li>
          )}
          {keywords.map((k) => (
            <li
              key={k.id}
              className="flex items-center justify-between text-[14px] border-b border-separator py-2"
            >
              <span>{k.keyword}</span>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await fetch("/api/mutes", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: k.id }),
                  });
                  setKeywords((list) => list.filter((x) => x.id !== k.id));
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-[16px] font-semibold">Language</h2>
        <div className="mt-2 flex gap-2">
          {[
            { id: "en", label: "English" },
            { id: "ar", label: "العربية" },
          ].map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLang(l.id)}
              className={`h-10 px-4 rounded-full border text-[14px] ${
                locale === l.id
                  ? "border-accent text-accent"
                  : "border-separator text-fg-secondary"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-[16px] font-semibold">Security</h2>
        <ul className="mt-2 text-[14px] text-fg-secondary space-y-1 list-disc ps-5">
          <li>Passwords hashed with Argon2id (not bcrypt-only).</li>
          <li>Passkeys available where the browser supports WebAuthn.</li>
          <li>Sessions: Secure/HttpOnly cookies, SameSite=Lax, revocable.</li>
          <li>
            Account password recovery does not restore lost message keys.
          </li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/settings/export">
            <Button size="sm" variant="secondary">
              Data export
            </Button>
          </Link>
          <Link href="/settings/delete">
            <Button size="sm" variant="secondary">
              Delete account
            </Button>
          </Link>
          <Button size="sm" variant="danger" onClick={logout}>
            Sign out
          </Button>
        </div>
      </section>
    </div>
  );
}
