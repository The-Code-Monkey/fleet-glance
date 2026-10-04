// Strict helper utilities

function assertString(value: unknown): asserts value is string {
  if (typeof value !== "string") {
    throw new TypeError(`Expected string, got ${typeof value}`);
  }
}

function isDefined<Value>(value: Value | null | undefined): value is Value {
  return value !== null && value !== undefined;
}


export { assertString, isDefined };
