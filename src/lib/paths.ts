const rawBase = import.meta.env.BASE_URL || '/';
const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

/**
 * Prefix an internal route or public asset path with the configured Astro base URL.
 */
export function withBase(path: string): string {
  if (!path || path === '/') {
    return normalizedBase;
  }
  if (/^(https?:|mailto:|tel:|#)/i.test(path)) {
    return path;
  }
  const cleanPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}

/**
 * Compare current Astro pathname against a route path, accounting for base URL.
 */
export function isActivePath(currentPathname: string, targetPath: string): boolean {
  const cleanCurrent = currentPathname.replace(/\/+$/, '') || '/';
  const cleanTarget = withBase(targetPath).replace(/\/+$/, '') || '/';
  if (targetPath === '/') {
    return cleanCurrent === cleanTarget;
  }
  return cleanCurrent === cleanTarget || cleanCurrent.startsWith(`${cleanTarget}/`);
}
