/**
 * Reference-data types — JWT-guarded `/reference/*` endpoints used by the
 * onboarding flow (country / state / LGA / bank). Backend keeps these
 * canonical so multiple screens stay in sync.
 */

export interface RefCountry {
  /** ISO 3166-1 alpha-2 code (e.g. "NG"). */
  code: string;
  name: string;
  /** Phone dialling prefix without the leading "+". */
  dialCode?: string;
}

export interface RefCountriesResponse {
  data: RefCountry[];
  meta?: { total?: number };
}

export interface RefNigerianState {
  name: string;
  /** NIPOST code (e.g. "LA"). */
  code: string;
  /** Geopolitical region — "South West", "North Central", etc. */
  region?: string;
  capital?: string;
}

export interface RefNigerianStatesResponse {
  data: RefNigerianState[];
  meta?: { total?: number };
}

/**
 * Provenance the backend stamps on LGA responses so the UI can decide
 * whether to trust the list or render a "Not yet hydrated" message.
 */
export interface RefProvenance {
  source: string;
  verifiedAt?: string;
  note?: string;
}

export interface RefLgaResponse {
  state: string;
  data: string[];
  provenance?: RefProvenance;
}

export interface RefBank {
  name: string;
  slug?: string;
  code?: string;
  type?: string;
}

export interface RefBanksMeta {
  total?: number;
  /** "paystack" when live, "fallback" when the cached/static list was served. */
  source?: "paystack" | "fallback" | string;
  cachedAt?: string;
  ttlSeconds?: number;
}

export interface RefBanksResponse {
  data: RefBank[];
  meta?: RefBanksMeta;
}
