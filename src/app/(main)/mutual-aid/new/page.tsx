"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

const CATEGORIES = [
  "emergency",
  "recurring",
  "food",
  "housing",
  "medical",
  "education",
  "disaster",
  "infrastructure",
  "other",
] as const;

export default function NewCampaignPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    description: "",
    beneficiaryDescription: "",
    category: "emergency",
    locationLabel: "",
    donationUrl: "",
    goalAmount: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        description: form.description,
        beneficiaryDescription: form.beneficiaryDescription || undefined,
        category: form.category,
        locationLabel: form.locationLabel || undefined,
        donationUrl: form.donationUrl || null,
        goalAmountCents: form.goalAmount
          ? Math.round(Number(form.goalAmount) * 100)
          : null,
      }),
    });
    setPending(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed");
      return;
    }
    const data = await res.json();
    router.push(`/mutual-aid/${data.campaign.id}`);
  }

  return (
    <form onSubmit={submit} className="px-4 py-4 space-y-3">
      <h1 className="text-[20px] font-bold">Create campaign</h1>
      <p className="text-[13px] text-fg-muted leading-relaxed">
        Pseudonymous organizers are supported. Do not upload identity documents,
        home addresses, or medical records as public content. Review documents
        stay separate with restricted access.
      </p>
      <Input
        required
        placeholder="Title"
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
      />
      <Textarea
        required
        placeholder="Description"
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />
      <Textarea
        placeholder="Beneficiary description (optional, can be redacted)"
        value={form.beneficiaryDescription}
        onChange={(e) =>
          setForm({ ...form, beneficiaryDescription: e.target.value })
        }
      />
      <select
        className="h-11 w-full rounded-lg border border-separator bg-black px-3"
        value={form.category}
        onChange={(e) => setForm({ ...form, category: e.target.value })}
      >
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <Input
        placeholder="Broad location (optional)"
        value={form.locationLabel}
        onChange={(e) => setForm({ ...form, locationLabel: e.target.value })}
      />
      <Input
        type="url"
        placeholder="External donation URL"
        value={form.donationUrl}
        onChange={(e) => setForm({ ...form, donationUrl: e.target.value })}
      />
      <Input
        type="number"
        min={0}
        step="1"
        placeholder="Optional goal amount"
        value={form.goalAmount}
        onChange={(e) => setForm({ ...form, goalAmount: e.target.value })}
      />
      {error && <p className="text-danger text-[13px]">{error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create campaign"}
      </Button>
    </form>
  );
}
