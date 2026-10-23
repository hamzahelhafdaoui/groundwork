"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

export default function NewTrainingPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subjects, setSubjects] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [startNow, setStartNow] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/training", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        subjects: subjects
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        visibility,
        startNow,
      }),
    });
    if (!res.ok) {
      setError("Could not create room");
      return;
    }
    const data = await res.json();
    router.push(`/training/${data.room.id}`);
  }

  return (
    <form onSubmit={submit} className="px-4 py-4 space-y-3">
      <h1 className="text-[20px] font-bold">Host a training room</h1>
      <p className="text-[13px] text-fg-muted leading-relaxed">
        Public rooms are not confidential merely because transport is encrypted.
        Private rooms require E2EE key material; connections refuse rather than
        silently downgrade. Recording is off by default.
      </p>
      <Input
        required
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Textarea
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <Input
        placeholder="Subjects (comma-separated)"
        value={subjects}
        onChange={(e) => setSubjects(e.target.value)}
      />
      <select
        className="h-11 w-full rounded-lg border border-separator bg-black px-3"
        value={visibility}
        onChange={(e) =>
          setVisibility(e.target.value as "public" | "private")
        }
      >
        <option value="public">Public</option>
        <option value="private">Private (E2EE required)</option>
      </select>
      <label className="flex items-center gap-2 text-[14px]">
        <input
          type="checkbox"
          checked={startNow}
          onChange={(e) => setStartNow(e.target.checked)}
        />
        Start immediately
      </label>
      {error && <p className="text-danger text-[13px]">{error}</p>}
      <Button type="submit">Create room</Button>
    </form>
  );
}
