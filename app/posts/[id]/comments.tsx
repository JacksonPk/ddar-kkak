"use client";

import { useMemo, useRef, useState } from "react";
import { createComment } from "./actions";

export type CommentRow = {
  id: string;
  post_id: string;
  parent_id: string | null;
  guest_name: string;
  content: string;
  created_at: string;
};

type CommentNode = CommentRow & { replies: CommentNode[] };

function buildTree(comments: CommentRow[]): CommentNode[] {
  const map = new Map<string, CommentNode>();
  for (const c of comments) map.set(c.id, { ...c, replies: [] });
  const roots: CommentNode[] = [];
  for (const c of map.values()) {
    if (c.parent_id && map.has(c.parent_id)) {
      map.get(c.parent_id)!.replies.push(c);
    } else {
      roots.push(c);
    }
  }
  const sortByTime = (a: CommentNode, b: CommentNode) =>
    a.created_at.localeCompare(b.created_at);
  const sortRec = (nodes: CommentNode[]) => {
    nodes.sort(sortByTime);
    nodes.forEach((n) => sortRec(n.replies));
  };
  sortRec(roots);
  return roots;
}

function CommentItem({
  node,
  onReply,
  depth,
}: {
  node: CommentNode;
  onReply: (id: string) => void;
  depth: number;
}) {
  return (
    <li
      className={
        depth ? "pl-4 border-l border-zinc-200 dark:border-zinc-800" : ""
      }
    >
      <div className="rounded-lg bg-white px-3 py-2 dark:bg-zinc-950">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
            {node.guest_name}
          </div>
          <time className="text-xs text-zinc-500 dark:text-zinc-400">
            {new Date(node.created_at).toLocaleString("ko-KR")}
          </time>
        </div>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-800 dark:text-zinc-200">
          {node.content}
        </p>
        <button
          type="button"
          onClick={() => onReply(node.id)}
          className="mt-2 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
        >
          답글 달기
        </button>
      </div>

      {node.replies.length ? (
        <ul className="mt-3 grid gap-3">
          {node.replies.map((r) => (
            <CommentItem
              key={r.id}
              node={r}
              onReply={onReply}
              depth={depth + 1}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function CommentsSection({
  postId,
  comments,
}: {
  postId: string;
  comments: CommentRow[];
}) {
  const [parentId, setParentId] = useState<string | null>(null);
  const [guestName, setGuestName] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const tree = useMemo(() => buildTree(comments), [comments]);

  function onReply(id: string) {
    setParentId(id);
    requestAnimationFrame(() => contentRef.current?.focus());
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const formData = new FormData(e.currentTarget);
      const state = await createComment(null, formData);
      if (state?.error) {
        setError(state.error);
        return;
      }
      setContent("");
      setParentId(null);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mt-10">
      <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-50">
        댓글
      </h2>

      <form
        onSubmit={onSubmit}
        className="mt-4 grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
      >
        <input type="hidden" name="postId" value={postId} />
        <input type="hidden" name="parentId" value={parentId ?? ""} />

        <div className="grid gap-1.5">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            닉네임
          </label>
          <input
            name="guestName"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-50"
            placeholder="익명"
            required
            disabled={pending}
          />
        </div>

        <div className="grid gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              댓글
            </label>
            {parentId ? (
              <button
                type="button"
                onClick={() => setParentId(null)}
                className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
              >
                답글 취소
              </button>
            ) : null}
          </div>
          <textarea
            ref={contentRef}
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            className="resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-50"
            placeholder={parentId ? "답글을 입력하세요" : "댓글을 입력하세요"}
            required
            disabled={pending}
          />
        </div>

        {error ? (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? "등록 중…" : parentId ? "답글 등록" : "댓글 등록"}
        </button>
      </form>

      {tree.length ? (
        <ul className="mt-6 grid gap-4">
          {tree.map((c) => (
            <CommentItem key={c.id} node={c} onReply={onReply} depth={0} />
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          아직 댓글이 없습니다.
        </p>
      )}
    </section>
  );
}
