/* Same-device privacy partition (owner order 30 Dec 2026:
   "ek hi phone par doosra account pehle account ki device-saved
   file items na dekh sakay — sab theek karo").

   Every personal value kept in this browser's localStorage belongs
   to exactly one owner partition:
     "guest"        — saved before login, on this device only
     "local:<id>"   — a device-local account (static/GitHub copy)
     "server:<id>"  — a signed-in server account (Muse/live copy)

   The current owner's key is cached here once login state is known
   (privacy.tsx useLoginState / App handleLoggedIn) and cleared on
   sign-out, so personal reads/writes always land in the right
   partition. Pre-login guest values move into the account partition
   at login (claimGuestScopedKeys) and are removed from the guest
   partition, so the next person on this phone — guest or another
   account — never sees them. Values saved by older versions under
   the bare (unscoped) key are treated as guest values: the guest
   still sees their own pre-login data, an account never does, and
   they are claimed into the account at the next login. Nothing is
   deleted by claiming; it only changes which partition owns it. */

export const GUEST_OWNER = "guest";
const OWNER_CACHE_KEY = "viyora-device-owner-v1";

/** Personal localStorage bases that are partitioned per owner. */
export const PERSONAL_SCOPED_KEYS = [
  "gvas-eligibility-v1",
  "global-context-v1",
  "viyora-recently-viewed-v1",
  "gvas-cv-v2",
  "hajj-prep-checklist",
  "viyora-pending-guide-v1",
  "viyora-selected-fields-v1",
  "viyora-supervisor-followup-v1",
  "learned-synonyms-v1",
  "visa-alert-local",
  "visa-alert-unsubscribe-token",
  "nationality",
  "residence",
  "currency",
] as const;

export function isStaticDeviceHost(): boolean {
  try {
    const host = window.location.hostname.toLowerCase();
    return host.endsWith(".github.io") || window.location.protocol === "file:";
  } catch {
    return false;
  }
}

/** Owner key for a signed-in account id on this host. Ids from the
 *  device-local store and the server database are different
 *  namespaces, so the host decides the prefix. */
export function ownerKeyForAccountId(accountId: number): string {
  return `${isStaticDeviceHost() ? "local" : "server"}:${accountId}`;
}

export function isValidOwnerKey(v: unknown): v is string {
  return typeof v === "string"
    && (v === GUEST_OWNER || /^(local|server):\d+$/.test(v));
}

export function getDeviceOwnerKey(): string {
  try {
    const cached = localStorage.getItem(OWNER_CACHE_KEY);
    if (isValidOwnerKey(cached) && cached !== GUEST_OWNER) return cached;
  } catch { /* private mode */ }
  return GUEST_OWNER;
}

export function setDeviceOwnerKey(ownerKey: string): void {
  try {
    if (isValidOwnerKey(ownerKey) && ownerKey !== GUEST_OWNER) {
      localStorage.setItem(OWNER_CACHE_KEY, ownerKey);
    } else {
      localStorage.removeItem(OWNER_CACHE_KEY);
    }
  } catch { /* private mode */ }
}

export function clearDeviceOwnerKey(): void {
  try { localStorage.removeItem(OWNER_CACHE_KEY); } catch { /* private mode */ }
}

const scopedKey = (base: string, ownerKey: string) => `${base}::${ownerKey}`;

/** Read a personal value for the current owner. Guests also fall
 *  back to the legacy unscoped key (their own pre-fix data); a
 *  signed-in account NEVER falls back to guest/legacy values. */
export function scopedGet(base: string, ownerKey: string = getDeviceOwnerKey()): string | null {
  try {
    const own = localStorage.getItem(scopedKey(base, ownerKey));
    if (own !== null) return own;
    if (ownerKey === GUEST_OWNER) return localStorage.getItem(base);
    return null;
  } catch {
    return null;
  }
}

export function scopedSet(base: string, value: string, ownerKey: string = getDeviceOwnerKey()): void {
  try { localStorage.setItem(scopedKey(base, ownerKey), value); } catch { /* private mode */ }
}

export function scopedRemove(base: string, ownerKey: string = getDeviceOwnerKey()): void {
  try {
    localStorage.removeItem(scopedKey(base, ownerKey));
    /* A guest clearing their own value also clears the legacy copy,
       otherwise it would reappear through the guest fallback. */
    if (ownerKey === GUEST_OWNER) localStorage.removeItem(base);
  } catch { /* private mode */ }
}

/** At login: move every pre-login guest value (scoped guest key or
 *  legacy unscoped key) into the account's partition and remove it
 *  from the guest partition, so a later guest or second account on
 *  this device cannot see it. The guest's latest value wins over an
 *  older account value, mirroring the server merge of device data. */
export function claimGuestScopedKeys(ownerKey: string): void {
  if (!isValidOwnerKey(ownerKey) || ownerKey === GUEST_OWNER) return;
  /* Dynamic per-route tracking keys (certainty.tsx) claim too. */
  try {
    const dynamic: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("viyora-track:")) dynamic.push(k);
    }
    for (const k of dynamic) {
      const guestSuffix = `::${GUEST_OWNER}`;
      const base = k.endsWith(guestSuffix) ? k.slice(0, -guestSuffix.length)
        : k.includes("::") ? null : k;
      if (!base) continue; /* another account's partition — untouched */
      const value = localStorage.getItem(k);
      if (value !== null) localStorage.setItem(scopedKey(base, ownerKey), value);
      localStorage.removeItem(k);
    }
  } catch { /* private mode */ }
  for (const base of PERSONAL_SCOPED_KEYS) {
    try {
      const guestValue = localStorage.getItem(scopedKey(base, GUEST_OWNER))
        ?? localStorage.getItem(base);
      if (guestValue !== null) {
        localStorage.setItem(scopedKey(base, ownerKey), guestValue);
      }
      localStorage.removeItem(scopedKey(base, GUEST_OWNER));
      localStorage.removeItem(base);
    } catch { /* private mode — value simply stays where it was */ }
  }
}

/** Delete only the current owner's scoped personal values (used by
 *  delete-all-my-data). Other accounts' partitions are untouched. */
export function deleteScopedKeysForOwner(ownerKey: string): void {
  for (const base of PERSONAL_SCOPED_KEYS) scopedRemove(base, ownerKey);
  try {
    const suffix = `::${ownerKey}`;
    const mine: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("viyora-track:") && k.endsWith(suffix)) mine.push(k);
    }
    for (const k of mine) localStorage.removeItem(k);
    if (ownerKey === GUEST_OWNER) {
      const legacy: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("viyora-track:") && !k.includes("::")) legacy.push(k);
      }
      for (const k of legacy) localStorage.removeItem(k);
    }
  } catch { /* private mode */ }
}
