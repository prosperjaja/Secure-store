/**
 * The support reference of the most recent failed API call (the backend's
 * `requestId`, also sent as `X-Request-Id`), so a screen that breaks right
 * after one can show it and support can find the server's log line.
 */
let last: { id: string; at: number } | null = null;

export const rememberErrorReference = (id: unknown) => {
  if (typeof id === "string" && id) last = { id, at: Date.now() };
};

/** The last reference, if it's recent enough to be related. */
export const recentErrorReference = (withinMs = 60_000): string | null =>
  last && Date.now() - last.at <= withinMs ? last.id : null;
