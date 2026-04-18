"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function VerifyEmailPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
    });
  }, []);

  async function resend() {
    setMessage(null);
    setPending(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const target = data.user?.email;
      if (!target) {
        setMessage("로그인이 필요합니다.");
        return;
      }
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: target,
      });
      if (error) throw error;
      setMessage("인증 메일을 다시 보냈습니다. 메일함을 확인해 주세요.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "재발송에 실패했습니다.");
    } finally {
      setPending(false);
    }
  }

  async function signOut() {
    setPending(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-16 text-center">
      <div>
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
          이메일 인증이 필요합니다
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          {email ? (
            <>
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                {email}
              </span>
              로 보낸 인증 메일을 확인한 뒤 다시 시도해 주세요.
            </>
          ) : (
            "인증 메일을 확인한 뒤 다시 시도해 주세요."
          )}
        </p>
      </div>

      <div className="grid gap-3">
        <button
          type="button"
          onClick={() => void resend()}
          disabled={pending}
          className="h-10 rounded-lg bg-zinc-900 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? "처리 중…" : "인증 메일 재발송"}
        </button>
        <button
          type="button"
          onClick={() => void signOut()}
          disabled={pending}
          className="h-10 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          로그아웃
        </button>
        <Link
          href="/"
          className="text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
        >
          홈으로
        </Link>
      </div>

      {message ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-300">{message}</p>
      ) : null}
    </div>
  );
}

