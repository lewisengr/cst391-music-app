type Method = "GET" | "POST" | "PUT" | "DELETE";

// Thrown for any non-2xx response. `message` is the API's own error text
// (e.g. "Track is already in this playlist") when it sent one.
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  method: Method,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    cache: "no-store",
    ...(body === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(
      typeof data?.error === "string"
        ? data.error
        : `Request failed (HTTP ${response.status}).`,
      response.status,
    );
  }

  // 204 No Content (e.g. playlist deletes) has no body to parse.
  if (response.status === 204) return undefined as T;
  return response.json();
}

export function get<T>(path: string, signal?: AbortSignal) {
  return request<T>(path, "GET", undefined, signal);
}

export function post<T>(path: string, body: unknown) {
  return request<T>(path, "POST", body);
}

export function put<T>(path: string, body: unknown) {
  return request<T>(path, "PUT", body);
}

export function del<T>(path: string) {
  return request<T>(path, "DELETE");
}
