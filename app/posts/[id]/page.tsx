import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
  const { data: post, error } = await supabase
    .from("posts")
    .select("id, title, content, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !post) {
    notFound();
  }

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10">
      <Link
        href="/"
        className="text-sm text-zinc-500 transition hover:text-zinc-800 dark:hover:text-zinc-300"
      >
        ← 목록으로
      </Link>
      <header className="mt-6 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {post.title}
        </h1>
        <time
          dateTime={post.created_at}
          className="mt-2 block text-sm text-zinc-500 dark:text-zinc-400"
        >
          {new Date(post.created_at).toLocaleString("ko-KR")}
        </time>
      </header>
      <div className="prose prose-zinc mt-8 max-w-none dark:prose-invert">
        <p className="whitespace-pre-wrap text-base leading-relaxed text-zinc-800 dark:text-zinc-200">
          {post.content}
        </p>
      </div>
    </article>
  );
}
