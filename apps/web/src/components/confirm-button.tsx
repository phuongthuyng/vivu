"use client";

import { useFormStatus } from "react-dom";

/** Submit button that asks for confirmation before an irreversible action. */
export function ConfirmButton({ message, children }: { message: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className="w-full rounded-control border border-ink-danger py-3 font-semibold text-ink-danger hover:bg-danger-subtle disabled:opacity-60"
    >
      {pending ? "Đang huỷ…" : children}
    </button>
  );
}
