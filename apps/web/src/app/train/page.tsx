import type { Metadata } from "next";
import { TransportSearchPage } from "@/components/transport-search";

export const metadata: Metadata = { title: "Vé tàu hoả" };

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <TransportSearchPage kind="TRAIN" searchParams={searchParams} />;
}
