const makeRequest = (uri: string, method: string, body: object) => 
  fetch(uri, {method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)})


/** Sends credentials to the backend auth endpoints. */
export const api = {
  auth: {
  createAccount: async (body: {
    email: string;
    username: string;
    password: string;
  }) =>
  makeRequest('/api/auth/create', 'POST', body),
  login: async (body: { email: string; password: string }) =>
    makeRequest('/api/auth/login', 'POST', body)
  }
}

