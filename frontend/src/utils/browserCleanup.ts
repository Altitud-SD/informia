const INFORMIA_STORAGE_PREFIX = "informia:";
const PRESERVED_SHARED_KEYS = new Set<string>(["informia:saved_clinics"]);

function purgePrefixedKeys(storage: Storage | undefined): void {
  if (!storage) return;
  const keysToRemove: string[] = [];
  for (let idx = 0; idx < storage.length; idx += 1) {
    const key = storage.key(idx);
    if (key && key.startsWith(INFORMIA_STORAGE_PREFIX) && !PRESERVED_SHARED_KEYS.has(key)) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach((key) => storage.removeItem(key));
}

export function clearInformiaBrowserCache(): void {
  if (typeof window === "undefined") return;
  purgePrefixedKeys(window.localStorage);
  purgePrefixedKeys(window.sessionStorage);
}
