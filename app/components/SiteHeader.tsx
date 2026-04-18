import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <Link
          href="/"
          className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
        >
          블로그
        </Link>
        <nav className="flex gap-4 text-sm text-zinc-600 dark:text-zinc-400">
          <Link href="/" className="hover:text-zinc-900 dark:hover:text-zinc-50">
            글 목록
          </Link>
          <Link
            href="/write"
            className="hover:text-zinc-900 dark:hover:text-zinc-50"
          >
            글 작성
          </Link>
          <Link
            href="/signup"
            className="hover:text-zinc-900 dark:hover:text-zinc-50"
          >
            회원가입
          </Link>
          <Link
            href="/admin/login"
            className="hover:text-zinc-900 dark:hover:text-zinc-50"
          >
            로그인
          </Link>
        </nav>
      </div>
    </header>
  );
}
