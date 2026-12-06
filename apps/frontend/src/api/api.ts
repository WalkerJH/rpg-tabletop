const makeRequest = async <TResponse>(
  uri: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  body?: object,
): Promise<TResponse> => {
  const res = await fetch(`/api${uri}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    throw new Error(`Request to ${uri} failed with status ${res.status}`);
  }
  return res.json() satisfies Promise<TResponse>;
};

/** Functions for calling the backend API endpoints. */
export const api = {
  auth: {
    create: (body: { email: string; username: string; password: string }) =>
      makeRequest<{ success: boolean }>("/auth/create", "POST", body),
    login: (body: { email: string; password: string }) =>
      makeRequest<{ success: boolean }>("/auth/login", "POST", body),
  },
  sessions: {
    create: () =>
      makeRequest<{ sessionId: string }>("/sessions/create", "POST"),
  },
};
