/**
 * Voegt de handgeschreven overlay samen met de basis-OpenAPI.
 * Bij een dubbel pad of schema wint de basis; wat de basis overschrijft staat in `shadowed`.
 */
function mergeOpenApi(base, overlay) {
  const doc = structuredClone(base);
  const shadowed = [];

  doc.paths = doc.paths ?? {};
  for (const [path, item] of Object.entries(overlay.paths ?? {})) {
    if (path in doc.paths) shadowed.push(path);
    else doc.paths[path] = structuredClone(item);
  }

  for (const [section, entries] of Object.entries(overlay.components ?? {})) {
    doc.components = doc.components ?? {};
    doc.components[section] = doc.components[section] ?? {};
    for (const [name, value] of Object.entries(entries)) {
      if (name in doc.components[section]) shadowed.push(`components.${section}.${name}`);
      else doc.components[section][name] = structuredClone(value);
    }
  }

  return { doc, shadowed };
}

module.exports = { mergeOpenApi };
