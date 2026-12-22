export class LedgerError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "LedgerError";
    this.status = status;
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isValidUuid = (value: string): boolean => UUID_REGEX.test(value);

export function handleLedgerError(
  error: unknown,
  fallbackMessage: string,
): Response {
  if (error instanceof LedgerError) {
    return Response.json({ message: error.message }, { status: error.status });
  }
  return Response.json({ message: fallbackMessage }, { status: 500 });
}
