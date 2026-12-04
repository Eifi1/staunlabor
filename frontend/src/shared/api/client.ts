import axios from "axios";

/**
 * The one HTTP client: the site's own `/api/v1`, on the origin it is served
 * from (the web service proxies it in production, Vite in development). The
 * exhibits' and the course's routes are public and need nothing more; the
 * accounts client (`accounts.ts`) wraps this same instance, adding the bearer
 * and the session's refresh to a signed-in reader's requests.
 */
export const api = axios.create({ baseURL: "/api/v1", timeout: 30_000 });
