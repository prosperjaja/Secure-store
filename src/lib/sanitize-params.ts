export const sanitizeParams = <T extends object>(
  params?: T | null
): Record<string, string | number | boolean | string[]> => {
  if (!params) return {};

  const clean: Record<string, string | number | boolean | string[]> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined) continue;
    if (typeof value === "string" && value.trim() === "") continue;

    if (Array.isArray(value)) {
      const filtered = value
        .filter((v) => v !== null && v !== undefined && v !== "")
        .map((v) => String(v));
      if (filtered.length) clean[key] = filtered;
      continue;
    }

    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      clean[key] = value;
    }
  }

  return clean;
};
