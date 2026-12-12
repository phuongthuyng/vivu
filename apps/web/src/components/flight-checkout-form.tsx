"use client";

import { useActionState } from "react";
import { bookFlight, type TicketFormState } from "@/app/actions/tickets";

const vnd = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)}đ`;

/** Figma 14 · Hành khách. Handles 409 FARE_CHANGED: shows the new price and lets the customer accept it. */
export function FlightCheckoutForm({ adults, price, hidden, user }: {
  adults: number;
  price: number;
  hidden: Record<string, string>;
  user: { name: string; email: string };
}) {
  const [state, action, pending] = useActionState<TicketFormState, FormData>(bookFlight, undefined);
  const current = state?.newPricePerAdult ?? price;
  const input = "w-full rounded-control border border-line px-3 py-2.5 outline-none focus:border-brand";
  return (
    <form action={action} className="flex flex-col gap-3">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <input type="hidden" name="expectedPricePerAdult" value={current} />
      {Array.from({ length: adults }, (_, i) => (
        <label key={i} className="flex flex-col gap-1 text-sm font-medium">
          Hành khách {i + 1} (họ tên như trên CCCD, không dấu)
          <input name="passenger" required defaultValue={i === 0 ? user.name.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "D").toUpperCase() : ""} className={input} />
        </label>
      ))}
      <input name="contactEmail" type="email" required defaultValue={user.email} placeholder="Email nhận vé" className={input} />
      <input name="contactPhone" required inputMode="tel" placeholder="Số điện thoại (0912345678)" className={input} />
      {state?.newPricePerAdult ? (
        <p role="alert" className="rounded-control bg-accent-subtle p-3 text-sm text-ink-accent">
          Hãng vừa đổi giá: {vnd(price)} → <b>{vnd(state.newPricePerAdult)}</b>/khách. Bấm tiếp để đồng ý giá mới.
        </p>
      ) : state?.error ? (
        <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-ink-danger">{state.error}</p>
      ) : null}
      <div className="flex items-baseline justify-between border-t border-line pt-3">
        <span className="font-semibold">Tổng ({adults} khách)</span>
        <span className="text-2xl font-extrabold text-ink-brand">{vnd(current * adults)}</span>
      </div>
      <button disabled={pending} className="rounded-control bg-accent py-3 font-semibold text-white disabled:opacity-50">
        {pending ? "Đang giữ chỗ với hãng…" : state?.newPricePerAdult ? "Đồng ý giá mới & thanh toán" : "Giữ chỗ & thanh toán"}
      </button>
    </form>
  );
}
