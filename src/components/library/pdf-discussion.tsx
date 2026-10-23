"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

type Item = {
  id: string;
  text: string;
  pageReference?: number | null;
  createdAt: string;
  authorId: string;
};

export function PdfDiscussion({
  pdfId,
  initial,
  signedIn,
}: {
  pdfId: string;
  initial: Item[];
  signedIn: boolean;
}) {
  const [items, setItems] = useState(initial);
  const [text, setText] = useState("");
  const [pageReference, setPageReference] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/pdfs/${pdfId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        pageReference: pageReference ? Number(pageReference) : null,
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setItems((prev) => [
      {
        id: data.id,
        text,
        pageReference: pageReference ? Number(pageReference) : null,
        createdAt: new Date().toISOString(),
        authorId: "you",
      },
      ...prev,
    ]);
    setText("");
    setPageReference("");
  }

  return (
    <section className="mt-8 border-t border-separator pt-4">
      <h2 className="text-[17px] font-semibold">Discussion</h2>
      <p className="text-[13px] text-fg-muted mt-1">
        Questions, summaries, critiques, reading groups, and page references.
      </p>
      {signedIn ? (
        <form onSubmit={submit} className="mt-3 space-y-2">
          <Textarea
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add to the discussion"
          />
          <input
            type="number"
            min={1}
            placeholder="Page reference (optional)"
            value={pageReference}
            onChange={(e) => setPageReference(e.target.value)}
            className="h-10 w-full rounded-lg border border-separator bg-black px-3 text-[14px]"
          />
          <Button type="submit" size="sm">
            Post
          </Button>
        </form>
      ) : (
        <p className="mt-3 text-[14px] text-fg-muted">Sign in to discuss.</p>
      )}
      <ul className="mt-4 space-y-3">
        {items.map((d) => (
          <li key={d.id} className="rounded-xl border border-separator p-3">
            <p className="text-[15px] whitespace-pre-wrap">{d.text}</p>
            <p className="text-[12px] text-fg-muted mt-2">
              {d.pageReference ? `p.${d.pageReference} · ` : ""}
              {new Date(d.createdAt).toLocaleString()}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
