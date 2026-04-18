"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type CreatePostState = { error?: string; success?: boolean } | null;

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
  if (!user) {
    return { error: "로그인이 필요합니다." };
  }

  // RLS requires email-verified user and author_id = auth.uid()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const verified = Boolean((user as any).email_confirmed_at || (user as any).confirmed_at);
  if (!verified) {
    return { error: "이메일 인증 후 글을 작성할 수 있습니다." };
  }

  const { error } = await supabase
    .from("posts")
    .insert({ title, content, author_id: user.id });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/admin/login");
}
