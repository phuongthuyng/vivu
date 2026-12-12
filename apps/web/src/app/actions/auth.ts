"use server";

import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { clearSession, getSession, safeNext, setSession } from "@/lib/session";

export type FormState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = await api.POST("/api/v1/auth/login", {
    body: { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") },
  });
  if (!data) return problem(error);
  await setSession(data);
  redirect(safeNext(String(form.get("next") ?? "/")));
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const phone = String(form.get("phone") ?? "").trim();
  const { data, error } = await api.POST("/api/v1/auth/register", {
    body: {
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      fullName: String(form.get("fullName") ?? ""),
      ...(phone ? { phone } : {}),
    },
  });
  if (!data) return problem(error);
  await setSession(data);
  redirect(safeNext(String(form.get("next") ?? "/")));
}

export async function logout() {
  const { refreshToken } = await getSession();
  if (refreshToken) await api.POST("/api/v1/auth/logout", { body: { refreshToken } }).catch(() => undefined);
  await clearSession();
  redirect("/");
}

function problem(error: unknown): FormState {
  const p = (error ?? {}) as { detail?: string; errors?: Record<string, string> };
  return { error: p.detail ?? "Không kết nối được máy chủ, vui lòng thử lại", fieldErrors: p.errors };
}
