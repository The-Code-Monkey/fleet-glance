export function firstCall<T>(mock: { mock: { calls: T[] } }): T {
  const call = mock.mock.calls[0];

  if (call === undefined) {
    throw new Error("Expected the mocked function to have been called at least once.");
  }

  return call;
}

export function parseJson<T>(text: string): T {
  return JSON.parse(text) as T;
}

export async function parseResponseJson<T>(response: Response): Promise<T> {
  const value: unknown = await response.json();

  return value as T;
}

export type EmailPayload = {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
};

export function parseEmailPayload(body: unknown): EmailPayload {
  return parseJson<EmailPayload>(String(body));
}