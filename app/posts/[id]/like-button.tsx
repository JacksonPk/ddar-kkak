"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toggleLike } from "./actions";

export function LikeButton({
  postId,
  initialCount,
  initialLiked,
  isAuthed,
}: {
  postId: string;
  initialCount: number;
  initialLiked: boolean;
  isAuthed: boolean;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setError(null);
    if (!isAuthed) {
      window.location.href = `/admin/login?next=/posts/${postId}`;
      return;
    }

    if (pending) return;
    setPending(true);
    const prevLiked = liked;
    const prevCount = count;
    const optimisticLiked = !liked;
    setLiked(optimisticLiked);
    setCount((c) => c + (optimisticLiked ? 1 : -1));

    try {
      const formData = new FormData();
      formData.set("postId", postId);
      const res = await toggleLike(null, formData);
      if (res?.error) throw new Error(res.error);
      if (typeof res?.liked === "boolean") {
        setLiked(res.liked);
      }
      router.refresh();
    } catch (e) {
      // rollback
      setLiked(prevLiked);
      setCount(prevCount);
      setError(e instanceof Error ? e.message : "좋아요 처리 실패");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={pending}
        className="inline-flex h-9 items-center justify-center rounded-lg border border-zinc-300 px-3 text-sm text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
        aria-pressed={liked}
      >
        {liked ? "좋아요 취소" : "좋아요"} · {count}
      </button>
      {error ? (
        <span className="text-xs text-red-600 dark:text-red-400">{error}</span>
      ) : null}
    </div>
  );
}

