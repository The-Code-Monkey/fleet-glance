// Helper to build URLs without native URL constructor
export function readonlyUrl(
  base: string,
  pathname: string,
  parameters?: Readonly<{ [key: string]: string }>
): string {
  // Ensure base ends without trailing slash
  const trimLastChar = -1;
  const normalizedBase = base.endsWith("/") ? base.slice(0, trimLastChar) : base;
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;

  let url = `${normalizedBase}${normalizedPath}`;

  if (parameters && Object.keys(parameters).length > 0) {
    const search = new URLSearchParams(parameters).toString();

    url += `?${search}`;
  }

  return url;
}
