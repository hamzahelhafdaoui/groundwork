import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getPostById } from "@/lib/modules/posts";
import { PostCard } from "@/components/posts/post-card";
import { Composer } from "@/components/compose/composer";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Post" };

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const post = await getPostById(id, session?.user?.id ?? null);
  if (!post) notFound();

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator">
        <Link href="/home" className="text-[14px] text-accent hover:underline">
          ← Back
        </Link>
      </div>
      <PostCard
        post={{
          ...post,
          createdAt: post.createdAt,
        }}
      />
      {session?.user && (
        <div className="border-t border-separator">
          <p className="px-4 pt-3 text-[13px] text-fg-muted">Reply</p>
          <Composer replyToId={post.id} />
        </div>
      )}
    </div>
  );
}
