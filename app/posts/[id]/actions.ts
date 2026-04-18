"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type CreateCommentState = { error?: string; success?: boolean } | null;
export type ToggleLikeState =
  | { error?: string; liked?: boolean }
  | null;

export async function createComment(
  _prev: CreateCommentState,
  formData: FormData,
): Promise<CreateCommentState> {
  const postId = String(formData.get("postId") ?? "").trim();
  const parentIdRaw = String(formData.get("parentId") ?? "").trim();
  const parentId = parentIdRaw.length ? parentIdRaw : null;
  const guestName = String(formData.get("guestName") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();

  if (!postId) return { error: "대상 글을 찾을 수 없습니다." };
  if (!guestName || !content) return { error: "닉네임과 댓글을 입력해 주세요." };

  const supabase = await createClient();
  const { error } = await supabase.from("comments").insert({
    post_id: postId,
    parent_id: parentId,
    guest_name: guestName,
    content,
  });

  if (error) return { error: error.message };

  revalidatePath(`/posts/${postId}`);
  return { success: true };
}

export async function toggleLike(
  _prev: ToggleLikeState,
  formData: FormData,
): Promise<ToggleLikeState> {
  const postId = String(formData.get("postId") ?? "").trim();
  if (!postId) return { error: "대상 글을 찾을 수 없습니다." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "로그인이 필요합니다." };

  const { data: existing, error: selectError } = await supabase
    .from("post_likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (selectError) return { error: selectError.message };

  if (existing) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
    revalidatePath(`/posts/${postId}`);
    return { liked: false };
  }

  const { error } = await supabase
    .from("post_likes")
    .insert({ post_id: postId, user_id: user.id });
  if (error) return { error: error.message };

  revalidatePath(`/posts/${postId}`);
  return { liked: true };
}

