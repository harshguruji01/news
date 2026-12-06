export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin) {
    // Non-browser API clients or same-origin curl without Origin header
    return true;
  }
  try {
    const originHost = new URL(origin).host;
    return Boolean(host) && originHost === host;
  } catch {
    return false;
  }
}
