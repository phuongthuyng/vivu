import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { first } from "@/lib/format";
import { redirect } from "next/navigation";
import { getSession, safeNext } from "@/lib/session";

export const metadata: Metadata = { title: "Đăng nhập" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-md px-6 py-12">
      <div className="rounded-card border border-line bg-surface p-8 shadow-card">
        <h1 className="mb-1 text-2xl font-bold">Đăng nhập</h1>
        <p className="mb-6 text-sm text-ink-secondary">Tài khoản demo: customer@vivu.test · mật khẩu Vivu@2026</p>
        <Suspense fallback={<div className="skeleton h-64 rounded-control" />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: SearchParams }) {
  const next = safeNext(first((await searchParams).next));
  if ((await getSession()).user) redirect(next);
  return <AuthForm mode="login" next={next} />;
}
