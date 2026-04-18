import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { WriteEditor } from "./editor";

export const metadata = {
  title: "글 작성",
};

export default async function WritePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login?next=/write");
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            글 작성
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Markdown으로 작성하고 이미지를 첨부할 수 있어요.
          </p>
        </div>
        <Link
          href="/"
          className="text-sm text-zinc-600 underline-offset-4 hover:underline dark:text-zinc-400"
        >
          글 목록으로
        </Link>
      </div>

      <WriteEditor userId={user.id} />
    </div>
  );
}

