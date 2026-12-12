"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register, type FormState } from "@/app/actions/auth";

const input = "w-full rounded-control border border-line bg-surface px-4 py-3 outline-none focus:border-brand";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(mode === "login" ? login : register, undefined);
  const err = (f: string) => state?.fieldErrors?.[f];
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {mode === "register" && (
        <Field label="Họ và tên" error={err("fullName")}>
          <input name="fullName" required autoComplete="name" className={input} />
        </Field>
      )}
      <Field label="Email" error={err("email")}>
        <input name="email" type="email" required autoComplete="email" className={input} defaultValue={mode === "login" ? "customer@vivu.test" : ""} />
      </Field>
      {mode === "register" && (
        <Field label="Số điện thoại (không bắt buộc)" error={err("phone")}>
          <input name="phone" inputMode="tel" placeholder="0912345678" className={input} />
        </Field>
      )}
      <Field label="Mật khẩu" error={err("password")}>
        <input name="password" type="password" required autoComplete={mode === "login" ? "current-password" : "new-password"} className={input} />
      </Field>
      {state?.error && (
        <p role="alert" className="rounded-control bg-danger-subtle px-4 py-3 text-sm text-ink-danger">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="rounded-control bg-brand py-3 font-semibold text-white hover:bg-brand-strong disabled:opacity-60">
        {pending ? "Đang xử lý…" : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
      </button>
      <p className="text-center text-sm text-ink-secondary">
        {mode === "login" ? "Chưa có tài khoản? " : "Đã có tài khoản? "}
        <Link href={`/${mode === "login" ? "register" : "login"}?next=${encodeURIComponent(next)}`} className="font-semibold text-ink-brand">
          {mode === "login" ? "Đăng ký" : "Đăng nhập"}
        </Link>
      </p>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      {children}
      {error && <span className="text-xs text-ink-danger">{error}</span>}
    </label>
  );
}
