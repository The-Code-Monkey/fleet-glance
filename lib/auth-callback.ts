export function safeDestination(next: string | null): string {
  if (next === null || next === "") {
    return "/auth/login";
  }

  return next.startsWith("/") && !next.startsWith("//") ? next : "/auth/login";
}

export function validatedExchangeCode(code: string | null): string | null {
  if (code === null || code === "") {
    return null;
  }

  return code;
}