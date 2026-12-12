import { createVivuClient, type ApiProblem } from "@vivu/api-client";

/** Server-side API client. The website talks to the API from the server, so the API URL is never exposed. */
export const api = createVivuClient(process.env.VIVU_API_URL ?? "http://localhost:8080");

export class ApiError extends Error {
  constructor(public readonly problem: ApiProblem) {
    super(problem.detail);
  }
}

/** Unwraps an openapi-fetch result or throws a typed error carrying the RFC 9457 problem. */
export function unwrap<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (result.data !== undefined) return result.data;
  const problem = (result.error ?? {}) as Partial<ApiProblem>;
  throw new ApiError({
    status: result.response.status,
    code: problem.code ?? "UNKNOWN",
    detail: problem.detail ?? "Đã có lỗi xảy ra, vui lòng thử lại",
  });
}

/** Client that sends the signed-in user's token. */
export const authedApi = (token: string) => createVivuClient(process.env.VIVU_API_URL ?? "http://localhost:8080", () => token);

export const WEB_URL = process.env.VIVU_WEB_URL ?? "http://localhost:3000";
