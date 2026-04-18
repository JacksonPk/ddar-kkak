"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type CreatePostState =
  | {
      error?: string;
      postId?: string;
    }
  | null;

function isEmailVerified(user: unknown): boolean {
  if (!user || typeof user !== "object") return false;
  const u = user as Record<string, unknown>;
  return Boolean(u.email_confirmed_at || u.confirmed_at);
}

export async function createPost(
  _prev: CreatePostState,
  formData: FormData,
): Promise<CreatePostState> {
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  if (!title || !content) {
    return { error: "제목과 내용을 모두 입력해 주세요." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "로그인이 필요합니다." };
  if (!isEmailVerified(user)) {
    return { error: "이메일 인증 후 글을 작성할 수 있습니다." };
  }

  const { data, error } = await supabase
    .from("posts")
    .insert({ title, content, author_id: user.id })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "글 등록에 실패했습니다." };
  }

  revalidatePath("/");
  redirect(`/posts/${data.id}`);
}

