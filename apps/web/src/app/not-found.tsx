import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-3 px-6 py-24 text-center">
      <p className="text-8xl font-extrabold text-brand">404</p>
      <h1 className="text-2xl font-bold">Ối, trang này đã “đi vi vu” mất rồi</h1>
      <p className="text-ink-secondary">Đường dẫn có thể đã thay đổi hoặc ưu đãi đã kết thúc.</p>
      <Link href="/" className="mt-3 rounded-control bg-brand px-6 py-3 font-semibold text-white">
        Về trang chủ
      </Link>
    </div>
  );
}
