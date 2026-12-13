"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authedApi } from "@/lib/api";
import { getSession } from "@/lib/session";

/** Saves or un-saves a property. Anonymous users are sent to sign in and come back. */
export async function toggleFavorite(propertyId: string, saved: boolean, returnTo: string) {
  const { accessToken } = await getSession();
  if (!accessToken) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  const client = authedApi(accessToken);
  if (saved) await client.DELETE("/api/v1/favorites/{propertyId}", { params: { path: { propertyId } } });
  else await client.PUT("/api/v1/favorites/{propertyId}", { params: { path: { propertyId } } });
  revalidatePath(returnTo.split("?")[0]);
  revalidatePath("/favorites");
}
