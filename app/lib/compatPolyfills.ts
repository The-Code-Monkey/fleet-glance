// Compatibility helpers for environments that lack certain web APIs

export class SafeSearchParameters extends URLSearchParams {}

export async function polyfilledFetch(
  // eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
  input: RequestInfo,
  // eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
  init?: RequestInit
): Promise<Response> {
  if (typeof fetch === "function") {
    return await (init === undefined ? fetch(input) : fetch(input, init));
  }

  throw new Error("fetch is not available in this environment");
}
