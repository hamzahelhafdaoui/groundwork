"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ArticleEditor() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [articleId, setArticleId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({
        placeholder: "Write your essay, guide, or analysis…",
      }),
    ],
    content: "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "article-prose min-h-[320px] focus:outline-none px-1 py-2",
      },
    },
  });

  const save = useCallback(
    async (publish = false) => {
      if (!editor || !title.trim()) return;
      setStatus("saving");
      const contentJson = editor.getJSON();
      const contentHtml = editor.getHTML();
      const res = await fetch("/api/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: articleId ?? undefined,
          title,
          contentJson,
          contentHtml,
          excerpt: editor.getText().slice(0, 220),
          publish,
        }),
      });
      if (!res.ok) {
        setStatus("error");
        setMessage("Save failed");
        return;
      }
      const data = await res.json();
      setArticleId(data.article.id);
      setStatus("saved");
      setMessage(publish ? "Published" : "Draft saved");
      if (publish) {
        router.push(`/articles/${data.article.id}`);
      }
    },
    [articleId, editor, router, title],
  );

  // Autosave every 20s
  useEffect(() => {
    const t = setInterval(() => {
      if (title.trim() && editor?.getText()) void save(false);
    }, 20_000);
    return () => clearInterval(t);
  }, [save, title, editor]);

  return (
    <div className="px-4 py-4">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h1 className="text-[20px] font-bold">Write article</h1>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void save(false)}
            disabled={status === "saving"}
          >
            Save draft
          </Button>
          <Button
            size="sm"
            onClick={() => void save(true)}
            disabled={status === "saving"}
          >
            Publish
          </Button>
        </div>
      </div>
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title"
        className="text-[22px] font-bold h-14 border-0 bg-transparent px-0 focus-visible:ring-0"
      />
      <div className="flex flex-wrap gap-2 mb-3 text-[13px]">
        <button
          type="button"
          className="px-2 h-8 rounded border border-separator"
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          Bold
        </button>
        <button
          type="button"
          className="px-2 h-8 rounded border border-separator"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          Italic
        </button>
        <button
          type="button"
          className="px-2 h-8 rounded border border-separator"
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          H2
        </button>
        <button
          type="button"
          className="px-2 h-8 rounded border border-separator"
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          List
        </button>
        <button
          type="button"
          className="px-2 h-8 rounded border border-separator"
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          Quote
        </button>
      </div>
      <div className="rounded-xl border border-separator px-3 py-2">
        <EditorContent editor={editor} />
      </div>
      <p className="mt-3 text-[12px] text-fg-muted">
        Content is stored as structured JSON and sanitized HTML. Executable
        HTML is not accepted. Drafts stay private until you publish.{" "}
        {status === "saved" && (
          <span className="text-success">{message}</span>
        )}
        {status === "error" && (
          <span className="text-danger">{message}</span>
        )}
        {status === "saving" && <span>Saving…</span>}
      </p>
    </div>
  );
}
