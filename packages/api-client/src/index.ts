import createClient, { type Middleware } from "openapi-fetch";
import type { components, paths } from "./schema";

export type Schemas = components["schemas"];
export type PropertyCard = Schemas["PropertyCard"];
export type PropertyDetail = Schemas["PropertyDetail"];
export type RoomOffer = Schemas["RoomOffer"];
export type CityResponse = Schemas["CityResponse"];
export type BookingResponse = Schemas["BookingResponse"];

/** RFC 9457 problem detail returned by the API for every error. */
export interface ApiProblem {
  status: number;
  code: string;
  detail: string;
  errors?: Record<string, string>;
}

/**
 * Creates a typed client. `getToken` is called per request so refreshed tokens are picked up automatically.
 * Every path, parameter and response is type-checked against the backend's OpenAPI spec.
 */
export function createVivuClient(baseUrl: string, getToken?: () => string | undefined | Promise<string | undefined>) {
  const client = createClient<paths>({ baseUrl });
  if (getToken) {
    const auth: Middleware = {
      async onRequest({ request }) {
        const token = await getToken();
        if (token) request.headers.set("Authorization", `Bearer ${token}`);
        return request;
      },
    };
    client.use(auth);
  }
  return client;
}

export type VivuClient = ReturnType<typeof createVivuClient>;
