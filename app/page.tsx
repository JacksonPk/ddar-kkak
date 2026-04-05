import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data: posts, error } = await supabase
    .from("posts")
    .select("id, title, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          글 목록
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          등록된 글을 선택해 읽을 수 있습니다.
        </p>
      </div>

      {error ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          글을 불러오지 못했습니다.{" "}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900">
            .env.local
          </code>
          에 Supabase 환경 변수와{" "}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900">
            supabase/schema.sql
          </code>
          실행 여부를 확인하세요.
        </p>
      ) : null}

      {posts && posts.length > 0 ? (
        <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
          {posts.map((post) => (
            <li key={post.id}>
              <Link
                href={`/posts/${post.id}`}
                className="flex flex-col gap-1 px-4 py-4 transition hover:bg-zinc-50 dark:hover:bg-zinc-900"
              >
                <span className="text-lg font-medium text-zinc-900 dark:text-zinc-50">
                  {post.title}
                </span>
                <time
                  dateTime={post.created_at}
                  className="text-xs text-zinc-500 dark:text-zinc-400"
                >
                  {new Date(post.created_at).toLocaleString("ko-KR")}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      ) : !error ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          아직 게시된 글이 없습니다.
        </p>
      ) : null}
    </div>
  );
}
