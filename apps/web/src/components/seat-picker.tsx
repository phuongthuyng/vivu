"use client";

import { useActionState, useMemo, useState } from "react";
import type { Schemas } from "@vivu/api-client";
import { bookSeats, type TicketFormState } from "@/app/actions/tickets";

type Seat = Schemas["Seat"];
const MAX = 6;
const vnd = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)}đ`;

/**
 * Figma 21 · Chọn giường / 27 · Chọn chỗ tàu. Seats are grouped by deck or carriage; taken seats are disabled.
 * The server re-checks every seat atomically, so a seat taken in the meantime yields a clear error, never a double sale.
 */
export function SeatPicker({ seats, hidden, user }: { seats: Seat[]; hidden: Record<string, string>; user: { name: string; email: string } }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [state, action, pending] = useActionState<TicketFormState, FormData>(bookSeats, undefined);
  const sections = useMemo(() => {
    const map = new Map<string, Seat[]>();
    seats.forEach((s) => map.set(s.section!, [...(map.get(s.section!) ?? []), s]));
    return [...map.entries()];
  }, [seats]);
  const total = seats.filter((s) => picked.includes(s.seatNo!)).reduce((sum, s) => sum + (s.price ?? 0), 0);

  const toggle = (no: string) =>
    setPicked((p) => (p.includes(no) ? p.filter((x) => x !== no) : p.length >= MAX ? p : [...p, no]));

  const input = "w-full rounded-control border border-line px-3 py-2.5 outline-none focus:border-brand";
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="flex flex-col gap-4">
        {sections.map(([section, list]) => (
          <section key={section} className="rounded-card border border-line bg-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">{section}</h2>
              <span className="text-xs text-ink-secondary">{list[0].seatClass} · {vnd(list[0].price ?? 0)}</span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
              {list.map((s) => {
                const on = picked.includes(s.seatNo!);
                return (
                  <button
                    key={s.seatNo}
                    type="button"
                    disabled={!s.available}
                    aria-pressed={on}
                    onClick={() => toggle(s.seatNo!)}
                    title={`${s.seatNo} · ${vnd(s.price ?? 0)}`}
                    className={`rounded-lg border py-2.5 text-xs font-bold transition ${
                      !s.available ? "cursor-not-allowed border-line bg-surface-alt text-ink-tertiary line-through"
                        : on ? "border-brand bg-brand text-white" : "border-line-strong bg-surface hover:border-brand"
                    }`}
                  >
                    {s.seatNo}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        <div className="flex gap-4 text-xs text-ink-secondary">
          <span><i className="mr-1 inline-block size-3 rounded border border-line-strong" />Còn trống</span>
          <span><i className="mr-1 inline-block size-3 rounded bg-brand" />Đang chọn</span>
          <span><i className="mr-1 inline-block size-3 rounded bg-surface-alt" />Đã bán</span>
        </div>
      </div>
      <form action={action} className="flex h-fit flex-col gap-3 rounded-card border border-line bg-surface p-5 shadow-card lg:sticky lg:top-20">
        {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <input type="hidden" name="seats" value={picked.join(",")} />
        <h2 className="text-lg font-bold">Thông tin hành khách</h2>
        <p className="text-sm text-ink-secondary">Ghế: <b className="text-ink">{picked.length ? picked.join(", ") : "chưa chọn"}</b> (tối đa {MAX})</p>
        <input name="passengerName" required defaultValue={user.name} placeholder="Họ và tên" className={input} />
        <input name="passengerPhone" required inputMode="tel" placeholder="Số điện thoại (0912345678)" className={input} />
        <input name="passengerEmail" type="email" required defaultValue={user.email} placeholder="Email nhận vé" className={input} />
        {state?.fieldErrors && <p className="text-xs text-ink-danger">{Object.values(state.fieldErrors).join(" · ")}</p>}
        {state?.error && <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-ink-danger">{state.error}</p>}
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <span className="font-semibold">Tổng cộng</span>
          <span className="text-2xl font-extrabold text-ink-brand">{vnd(total)}</span>
        </div>
        <button disabled={pending || picked.length === 0} className="rounded-control bg-accent py-3 font-semibold text-white disabled:opacity-50">
          {pending ? "Đang giữ ghế…" : "Giữ ghế & thanh toán"}
        </button>
        <p className="text-xs text-ink-tertiary">Ghế được giữ 10 phút. Huỷ trước giờ khởi hành 24 tiếng: hoàn 90%.</p>
      </form>
    </div>
  );
}
