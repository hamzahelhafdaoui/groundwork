"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

export default function NewVideoPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState("public");
  const [progress, setProgress] = useState(0);
  const [state, setState] = useState<string>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onUpload(file: File) {
    setError(null);
    setState("creating");
    const create = await fetch("/api/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, audience }),
    });
    if (!create.ok) {
      setError("Could not create video");
      setState("failed");
      return;
    }
    const { id } = await create.json();
    setState("uploading");
    setProgress(10);

    // Resumable-style single PUT with progress header (chunked uploads can extend this)
    const buf = await file.arrayBuffer();
    setProgress(60);
    const put = await fetch(`/api/videos/${id}/upload`, {
      method: "PUT",
      headers: {
        "Content-Type": file.type || "video/mp4",
        "x-upload-progress": "100",
        "x-upload-final": "true",
      },
      body: buf,
    });
    if (!put.ok) {
      setError("Upload failed — you can retry without losing the record");
      setState("failed");
      return;
    }
    setProgress(100);
    setState("processing");
    router.push(`/videos/${id}`);
  }

  return (
    <div className="px-4 py-4 space-y-3">
      <h1 className="text-[20px] font-bold">Upload video</h1>
      <p className="text-[14px] text-fg-secondary">
        Public, protected, and unlisted are distinct. An unlisted link is not
        access-controlled private content.
      </p>
      <Input
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Textarea
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <select
        value={audience}
        onChange={(e) => setAudience(e.target.value)}
        className="h-11 w-full rounded-lg border border-separator bg-black px-3"
      >
        <option value="public">Public</option>
        <option value="protected">Protected (followers)</option>
        <option value="unlisted">Unlisted (link only)</option>
      </select>
      <label className="block">
        <span className="text-[13px] text-fg-secondary">Video file</span>
        <input
          type="file"
          accept="video/*"
          className="mt-1 block w-full text-[14px]"
          disabled={!title.trim() || state === "uploading"}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onUpload(f);
          }}
        />
      </label>
      {(state === "uploading" || state === "processing") && (
        <div className="h-2 rounded-full bg-[#1c1c1e] overflow-hidden">
          <div
            className="h-full bg-accent transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      <p className="text-[13px] text-fg-muted">
        Status: {state}
        {error ? ` — ${error}` : ""}
      </p>
      <Button
        variant="secondary"
        onClick={() => router.push("/videos")}
        type="button"
      >
        Cancel
      </Button>
    </div>
  );
}
