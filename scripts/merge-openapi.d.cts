export interface OpenApiDoc {
  paths?: Record<string, unknown>;
  components?: Record<string, Record<string, unknown>>;
  [key: string]: unknown;
}
export function mergeOpenApi(
  base: OpenApiDoc,
  overlay: OpenApiDoc,
): { doc: OpenApiDoc; shadowed: string[] };
