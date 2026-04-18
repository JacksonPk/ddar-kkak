"use client";

import { createClient } from "@/lib/supabase/client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useActionState, useMemo, useRef, useState } from "react";
import { createPost, type CreatePostState } from "./actions";

export function WriteEditor({ userId }: { userId: string }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [state, formAction, pending] = useActionState<
    CreatePostState,
    FormData
  >(createPost, null);

  const canSubmit = useMemo(
    () => title.trim().length > 0 && content.trim().length > 0,
    [title, content],
  );

  async function uploadImage(file: File) {
    setUploadError(null);
    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.includes(".")
        ? file.name.split(".").pop()!.toLowerCase()
        : "bin";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;

      const { error } = await supabase.storage
        .from("post-images")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
        });
      if (error) throw error;

      const { data } = supabase.storage.from("post-images").getPublicUrl(path);
      const url = data.publicUrl;
      const md = `\n\n![](${url})\n`;

      const el = textareaRef.current;
      if (el) {
        const start = el.selectionStart ?? content.length;
        const end = el.selectionEnd ?? content.length;
        const next =
          content.slice(0, start) + md + content.slice(end, content.length);
        setContent(next);
        requestAnimationFrame(() => {
          el.focus();
          const cursor = start + md.length;
          el.setSelectionRange(cursor, cursor);
        });
      } else {
        setContent((c) => c + md);
      }
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "이미지 업로드 실패");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="grid gap-6">
      <form action={formAction} className="grid gap-4">
        <div className="grid gap-1.5">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            제목
          </label>
          <input
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-50"
            placeholder="제목을 입력하세요"
            disabled={pending}
            required
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            내용 (Markdown)
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={pending || uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void uploadImage(file);
              }}
            />
            {uploading ? "업로드 중…" : "이미지 첨부"}
          </label>
        </div>

        <textarea
          ref={textareaRef}
          name="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={14}
          className="resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-50"
          placeholder="본문을 입력하세요 (Markdown)"
          disabled={pending}
          required
        />

        {uploadError ? (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {uploadError}
          </p>
        ) : null}
        {state?.error ? (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {state.error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending || !canSubmit}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? "등록 중…" : "글 등록"}
        </button>
      </form>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          미리보기
        </h2>
        {content.trim().length ? (
          <div className="prose prose-zinc max-w-none dark:prose-invert">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            내용을 입력하면 미리보기가 표시됩니다.
          </p>
        )}
      </section>
    </div>
  );
}

