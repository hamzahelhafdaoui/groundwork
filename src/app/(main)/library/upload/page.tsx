"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

export default function UploadPdfPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [authorName, setAuthorName] = useState("unknown");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("en");
  const [subjects, setSubjects] = useState("");
  const [rightsInfo, setRightsInfo] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem("file") as HTMLInputElement;
    const file = fileInput.files?.[0];
    if (!file) {
      setError("Choose a PDF");
      return;
    }
    setStatus("uploading");
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("title", title);
    fd.append("authorName", authorName || "unknown");
    fd.append("description", description);
    fd.append("language", language);
    fd.append("subjects", subjects);
    fd.append("rightsInfo", rightsInfo);
    const res = await fetch("/api/pdfs", { method: "POST", body: fd });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Upload failed");
      setStatus("failed");
      return;
    }
    const data = await res.json();
    const id = data.document?.id ?? data.duplicateOf;
    router.push(`/library/${id}`);
  }

  return (
    <form onSubmit={onSubmit} className="px-4 py-4 space-y-3">
      <h1 className="text-[20px] font-bold">Submit a document</h1>
      <p className="text-[13px] text-fg-muted leading-relaxed">
        Files are type-checked by magic bytes, quarantined, scanned locally, and
        processed in workers. Original author may be &quot;unknown&quot;. Not
        every document online is authorized for redistribution — include rights
        information when known.
      </p>
      <Input
        required
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Input
        placeholder='Author / organization (or "unknown")'
        value={authorName}
        onChange={(e) => setAuthorName(e.target.value)}
      />
      <Textarea
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <Input
        placeholder="Language code (en, ar, …)"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
      />
      <Input
        placeholder="Subjects (comma-separated)"
        value={subjects}
        onChange={(e) => setSubjects(e.target.value)}
      />
      <Input
        placeholder="Rights / license information"
        value={rightsInfo}
        onChange={(e) => setRightsInfo(e.target.value)}
      />
      <input
        name="file"
        type="file"
        accept="application/pdf"
        required
        className="block w-full text-[14px]"
      />
      {error && <p className="text-danger text-[13px]">{error}</p>}
      <Button type="submit" disabled={status === "uploading"}>
        {status === "uploading" ? "Uploading…" : "Submit for processing"}
      </Button>
    </form>
  );
}
