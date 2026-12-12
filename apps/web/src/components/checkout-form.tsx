"use client";

import { useActionState } from "react";
import { bookAndPay, type BookingFormState } from "@/app/actions/booking";

const input = "w-full rounded-control border border-line bg-surface px-4 py-3 outline-none focus:border-brand";

type Props = {
  hidden: Record<string, string>;
  guest: { fullName: string; email: string };
  total: string;
};

export function CheckoutForm({ hidden, guest, total }: Props) {
  const [state, action, pending] = useActionState<BookingFormState, FormData>(bookAndPay, undefined);
  const err = (f: string) => state?.fieldErrors?.[`guest.${f}`] ?? state?.fieldErrors?.[f];
  return (
    <form action={action} className="flex flex-col gap-4">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Họ và tên người nhận phòng" error={err("fullName")}>
          <input name="fullName" required defaultValue={guest.fullName} className={input} />
        </Field>
        <Field label="Số điện thoại" error={err("phone")}>
          <input name="phone" required inputMode="tel" placeholder="0912345678" className={input} />
        </Field>
      </div>
      <Field label="Email nhận xác nhận" error={err("email")}>
        <input name="email" type="email" required defaultValue={guest.email} className={input} />
      </Field>
      <Field label="Yêu cầu đặc biệt (không bắt buộc)">
        <textarea name="specialRequests" rows={2} maxLength={500} placeholder="Tầng cao, giường đôi…" className={input} />
      </Field>
      <div className="rounded-control border border-brand bg-brand-subtle p-4 text-sm">
        <p className="font-semibold text-ink-brand">Thanh toán qua Vivu Pay (sandbox)</p>
        <p className="text-ink-secondary">Phòng được giữ 15 phút. Bạn sẽ chuyển sang trang thanh toán giả lập, không trừ tiền thật.</p>
      </div>
      {state?.error && (
        <p role="alert" className="rounded-control bg-danger-subtle px-4 py-3 text-sm text-ink-danger">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="rounded-control bg-accent py-3.5 text-lg font-semibold text-white hover:brightness-95 disabled:opacity-60">
        {pending ? "Đang giữ phòng…" : `Thanh toán ${total}`}
      </button>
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
