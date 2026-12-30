export const HOME_PATH = '/map';
export const LOGIN_PATH = '/login';

export const loginUrl = (returnTo: string): string =>
  `${LOGIN_PATH}?next=${encodeURIComponent(returnTo)}`;

/** Accepts only a path inside this app, so a crafted link cannot send the user elsewhere. */
export function safeReturnTo(next: string | null, origin = window.location.origin): string {
  if (!next?.startsWith('/')) return HOME_PATH;
  let url: URL;
  try {
    url = new URL(next, origin);
  } catch {
    return HOME_PATH;
  }
  // `/../` may resolve to `//host`, which a browser reads as another site.
  if (url.pathname.startsWith('//')) return HOME_PATH;
  if (url.origin !== origin || url.pathname === LOGIN_PATH || url.pathname === '/') {
    return HOME_PATH;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
