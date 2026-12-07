const CATALOG_CACHE_KEY = 'stepora_catalog_v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

let memoryCatalog = null;

export function readCatalogCache() {
  const now = Date.now();
  if (memoryCatalog && now - memoryCatalog.ts < CACHE_TTL_MS) {
    return memoryCatalog;
  }
  try {
    const raw = sessionStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.products) &&
      Array.isArray(parsed.categories) &&
      typeof parsed.ts === 'number' &&
      now - parsed.ts < CACHE_TTL_MS
    ) {
      memoryCatalog = parsed;
      return parsed;
    }
  } catch {
    // Ignore storage quota or JSON errors cleanly
  }
  return null;
}

export function writeCatalogCache(categories, products) {
  const payload = {
    categories: Array.isArray(categories) ? categories : [],
    products: Array.isArray(products) ? products : [],
    ts: Date.now(),
  };
  memoryCatalog = payload;
  try {
    sessionStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearCatalogCache() {
  memoryCatalog = null;
  try {
    sessionStorage.removeItem(CATALOG_CACHE_KEY);
  } catch {}
}
