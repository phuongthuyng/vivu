import { authedApi } from "./api";
import { getSession } from "./session";

/** Ids of the signed-in user's saved properties (empty for guests). */
export async function favoriteIds(): Promise<Set<string>> {
  const { accessToken } = await getSession();
  if (!accessToken) return new Set();
  const { data } = await authedApi(accessToken).GET("/api/v1/favorites/ids");
  return new Set(data ?? []);
}
