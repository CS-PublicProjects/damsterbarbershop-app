export const NETWORK_DETAIL = 'Geen verbinding. Controleer je internet en probeer het opnieuw.';
export const GENERIC_DETAIL = 'Er ging iets mis. Probeer het later opnieuw.';

export class ApiError extends Error {
  status: number;
  code: string | null;
  detail: string;
  field: string | null;

  constructor(status: number, code: string | null, detail: string, field: string | null = null) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.field = field;
  }
}

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null);

/** Zet een mislukt antwoord om in een ApiError. `res` is null bij een netwerkfout. */
export function toApiError(res: Response | null, body: unknown): ApiError {
  if (!res) return new ApiError(0, 'network', NETWORK_DETAIL);
  const b = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  return new ApiError(res.status, text(b.code), text(b.detail) ?? GENERIC_DETAIL, text(b.field));
}
