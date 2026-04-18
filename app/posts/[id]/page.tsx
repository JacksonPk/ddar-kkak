import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CommentsSection, type CommentRow } from "./comments";
import { LikeButton } from "./like-button";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: post } = await supabase
    .from("posts")
    .select("title")
    .eq("id", id)
    .maybeSingle();

  if (!post) {
    return { title: "글을 찾을 수 없음" };
  }
  return { title: post.title };
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: post, error } = await supabase
    .from("posts")
    .select("id, title, content, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !post) {
    notFound();
  }

  const { count: likeCount } = await supabase
    .from("post_likes")
    .select("*", { count: "exact", head: true })
    .eq("post_id", id);

  const { data: likedRow } = user
    ? await supabase
        .from("post_likes")
        .select("post_id")
        .eq("post_id", id)
        .eq("user_id", user.id)
        .maybeSingle()
    : { data: null };

  const { data: comments } = await supabase
    .from("comments")
    .select("id, post_id, parent_id, guest_name, content, created_at")
    .eq("post_id", id)
    .order("created_at", { ascending: true });

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10">
      <Link
        href="/"
        className="text-sm text-zinc-500 transition hover:text-zinc-800 dark:hover:text-zinc-300"
      >
        ← 목록으로
      </Link>
      <header className="mt-6 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {post.title}
            </h1>
            <time
              dateTime={post.created_at}
              className="mt-2 block text-sm text-zinc-500 dark:text-zinc-400"
            >
              {new Date(post.created_at).toLocaleString("ko-KR")}
            </time>
          </div>
          <LikeButton
            postId={post.id}
            initialCount={likeCount ?? 0}
            initialLiked={Boolean(likedRow)}
            isAuthed={Boolean(user)}
          />
        </div>
      </header>
      <div className="prose prose-zinc mt-8 max-w-none dark:prose-invert">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content}</ReactMarkdown>
      </div>

      <CommentsSection
        postId={post.id}
        comments={(comments ?? []) as CommentRow[]}
      />
    </article>
  );
}
