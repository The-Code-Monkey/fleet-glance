export function firstCall<T>(mock: { mock: { calls: T[] } }): T {
  const call = mock.mock.calls[0];

  if (call === undefined) {
    throw new Error("Expected the mocked function to have been called at least once.");
  }

  return call;
}