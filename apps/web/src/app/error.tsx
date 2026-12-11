"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-3 px-6 py-24 text-center">
      <h1 className="text-2xl font-bold">Đã có lỗi xảy ra</h1>
      <p className="text-ink-secondary">Máy chủ đang bận hoặc mất kết nối. Vui lòng thử lại.</p>
      <button onClick={reset} className="mt-3 rounded-control bg-brand px-6 py-3 font-semibold text-white">
        Thử lại
      </button>
    </div>
  );
}
