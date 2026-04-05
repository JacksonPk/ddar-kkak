import Link from "next/link";

export default function PostNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        글을 찾을 수 없습니다
      </h1>
      <Link
        href="/"
        className="text-sm text-zinc-600 underline dark:text-zinc-400"
      >
        목록으로 돌아가기
      </Link>
    </div>
  );
}
