---
name: Supabase 커뮤니티 블로그
overview: 현재 공개 읽기+관리자 작성 블로그를, 익명 댓글/대댓글 + 로그인 사용자 좋아요 + 이메일 인증된 사용자 글 작성 + Markdown 에디터+이미지 업로드로 확장합니다.
todos:
  - id: db-schema
    content: "`supabase/schema.sql`에 comments/likes/storage/RLS(이메일 인증 포함) 추가 + posts에 author_id 마이그레이션"
    status: completed
  - id: auth-guards
    content: "`proxy.ts`/세션 로직을 `/write` 보호 + email 인증 체크로 확장"
    status: completed
  - id: write-editor
    content: "`app/write/page.tsx` Markdown 에디터 + 이미지 업로드(Storage) + 글 등록 서버 액션"
    status: completed
  - id: comments
    content: "`app/posts/[id]/*`에 댓글/대댓글 조회+작성 UI 및 서버 액션"
    status: completed
  - id: likes
    content: post 상세에 좋아요 토글 + 카운트 표시 + RLS에 맞춘 서버 액션
    status: completed
isProject: false
---

## 목표 기능
- 공개: 글 목록/상세, 댓글/대댓글 작성(익명), 댓글 트리 렌더링
- 로그인 사용자: 글 좋아요(1인 1좋아요), 글 작성(이메일 인증된 계정만)
- 글 작성: Markdown 에디터 + 이미지 업로드(Supabase Storage) + 본문에 이미지 링크 삽입

## 핵심 결정(확정)
- 댓글/대댓글: **익명 허용(닉네임 입력)**
- 좋아요: **로그인 필수**
- 에디터: **Markdown + Storage 이미지 업로드**

## 데이터 모델(Supabase)
- `public.posts`
  - 추가: `author_id uuid not null references auth.users(id)`
  - 추가: `updated_at timestamptz not null default now()` (선택)
- `public.comments`
  - `id uuid pk default gen_random_uuid()`
  - `post_id uuid not null references public.posts(id) on delete cascade`
  - `parent_id uuid null references public.comments(id) on delete cascade` (대댓글)
  - `content text not null`
  - `guest_name text not null` (익명 표시명)
  - `created_at timestamptz not null default now()`
- `public.post_likes`
  - `post_id uuid not null references public.posts(id) on delete cascade`
  - `user_id uuid not null references auth.users(id) on delete cascade`
  - `created_at timestamptz not null default now()`
  - unique(`post_id`,`user_id`)

## RLS/정책 설계
- `posts`
  - select: public
  - insert/update/delete: authenticated 중 **email 인증 완료** 사용자만
    - 체크 예: `exists(select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null)`
- `comments`
  - select: public
  - insert: anon 포함 public 허용(guest_name/content 필수)
  - update/delete: (초기엔 비활성) 필요 시 “비밀번호형 익명 댓글” 또는 로그인 댓글로 확장
- `post_likes`
  - select: public(카운트 표시)
  - insert/delete: authenticated만 + 본인 row만

## Storage(이미지)
- bucket: `post-images` (public 권장)
- 업로드 경로: `${userId}/${postId}/${uuid}.${ext}` 또는 `${userId}/${uuid}.${ext}`
- 정책: authenticated + email 인증 완료 사용자만 upload 가능, public read

## Next.js(코드) 변경 범위
- Supabase 접근 레이어
  - 기존 `lib/supabase/*` 유지, 추가로 Storage 업로드 helper 추가
- 라우팅
  - 새 글 작성 페이지: `app/write/page.tsx` (로그인+이메일 인증 필요)
  - 기존 `app/admin/*`는 “관리자 전용”에서 “작성/관리”로 개편하거나 제거(선택) — 본 플랜에서는 `write`로 이동 권장
- 댓글 UI
  - `app/posts/[id]/page.tsx`에 댓글 목록+작성 폼 추가
  - 서버 컴포넌트에서 comments select, 클라이언트 컴포넌트로 submit(서버 액션) 및 optimistic UI(선택)
- 좋아요 UI
  - post 상세에 like 버튼 + count 표시
  - 좋아요 토글 서버 액션(로그인 필요)
- Markdown 에디터
  - 클라이언트 컴포넌트: textarea 기반(최소) 또는 `@uiw/react-md-editor` 같은 경량 에디터
  - 렌더링: `react-markdown` + `remark-gfm`
  - 이미지 업로드: 파일 선택 → Storage 업로드 → markdown에 `![](url)` 자동 삽입

## 인증/가드(Proxy)
- 현재 `proxy.ts`가 `/admin` 보호 중
- 글 작성 페이지(`/write`)를 동일 방식으로 보호하고, 추가로 “email 인증 여부” 체크 후 미인증이면 안내 페이지로 리다이렉트

## 마이그레이션 순서
1. Supabase SQL: 테이블/정책/인덱스/버킷 생성용 `supabase/schema.sql` 확장(기존 posts 수정 포함)
2. 코드: posts insert에 `author_id` 저장(현재 `app/admin/actions.ts`가 insert)
3. `/write` 페이지(에디터+이미지 업로드) 추가
4. 댓글/대댓글 테이블 연동 + UI
5. 좋아요 테이블 연동 + UI
6. Proxy 가드(`/write`) 및 email 인증 체크
7. Vercel 환경변수는 그대로 사용 (URL+공개키)

## 간단 플로우(요청-응답)
```mermaid
flowchart TD
  visitor[Visitor] --> postDetail[PostDetailPage]
  postDetail -->|select| postsTable[(posts)]
  postDetail -->|select| commentsTable[(comments)]
  visitor -->|insert(anon)| commentAction[CreateCommentAction]
  commentAction --> commentsTable

  user[AuthedUser(emailVerified)] --> writePage[WritePage]
  writePage -->|upload| storage[(post-images bucket)]
  writePage -->|insert| createPostAction[CreatePostAction]
  createPostAction --> postsTable

  user -->|toggle| likeAction[ToggleLikeAction]
  likeAction --> likesTable[(post_likes)]
```
