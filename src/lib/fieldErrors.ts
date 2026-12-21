import { ApiError } from '../api/errors';

export type FieldErrors = {
  /** Foutmelding onder het naamveld. */
  name: string | null;
  /** Foutmelding onder het telefoonveld. */
  phone: string | null;
  /** Elke andere fout: boven het formulier. */
  form: unknown;
};

/** Verdeelt een mislukte profielwijziging over de velden `name`, `phone_number` en het formulier. */
export function fieldErrors(error: unknown): FieldErrors {
  const api = error instanceof ApiError ? error : null;
  const phone = api?.field === 'phone_number' || api?.code === 'invalid_phone';
  const name = !phone && api?.field === 'name';
  return {
    name: name ? api.detail : null,
    phone: phone && api ? api.detail : null,
    form: error && !phone && !name ? error : null,
  };
}
