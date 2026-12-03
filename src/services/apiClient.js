export const connected = Boolean(import.meta.env.VITE_API_BASE_URL);
const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
let accessToken = null;
let refreshPromise = null;
export const setAccessToken = (token) => {
  accessToken = token;
};
const encodeBody = (body) => {
  if (body === undefined) return undefined;
  return body instanceof Blob ? body : JSON.stringify(body);
};
const requestHeaders = ({ body, headers }) => ({
  'Content-Type': body instanceof Blob ? body.type : 'application/json',
  ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  ...headers,
});
// Concurrent 401s share one refresh: refresh tokens are single-use.
function refreshAccessToken() {
  refreshPromise ??= api('/auth/refresh', { method: 'POST', retry: false })
    .then((data) => {
      setAccessToken(data.accessToken);
      return data;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}
export async function api(path, { signal, retry = true, ...options } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) controller.abort();
  try {
    const response = await fetch(`${base}${path}`, {
      ...options,
      credentials: 'include',
      signal: controller.signal,
      headers: requestHeaders(options),
      body: encodeBody(options.body),
    });
    if (response.status === 401 && retry && !path.startsWith('/auth/')) {
      await refreshAccessToken();
      return api(path, { ...options, signal, retry: false });
    }
    if (response.status === 204) return null;
    const result = await response.json();
    if (!response.ok)
      throw Object.assign(new Error(result.error || 'Request failed. Please try again.'), {
        status: response.status,
        retryAfter: response.headers.get('Retry-After'),
      });
    return result.data;
  } catch (error) {
    if (error.name === 'AbortError')
      throw new Error(
        signal?.aborted ? 'Request cancelled.' : 'The request timed out. Please try again.',
        { cause: error },
      );
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}
