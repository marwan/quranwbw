// localStorage cache of the Tajweed color font check (see tajweedFontSupport.js), kept free of imports so stores.js can read it
// at startup without an import cycle.
// Entry: { version, userAgent, support: 'colrv1' | 'otsvg' | 'none', detectedAt (ms timestamp), method: 'check' | 'webkit-27-or-newer' }
// It is only valid for the exact user agent that produced it: a browser or OS update runs the check again.

const storageKey = 'tajweedFontSupport';
// Increment this when the stored format or detection policy makes old results stale.
const cacheVersion = 1;

// Cached entry for this exact user agent, or null
export function readTajweedFontCacheEntry() {
	try {
		const cached = JSON.parse(localStorage.getItem(storageKey));
		if (cached && cached.version === cacheVersion && cached.userAgent === navigator.userAgent) return cached;
	} catch {
		// unreadable cache: run the check again
	}
	return null;
}

// Cached format for this exact user agent, or null
export function readTajweedFontCache() {
	const cached = readTajweedFontCacheEntry();
	return cached ? cached.support : null;
}

// Persists a successful check with the time and method used to select the format.
export function writeTajweedFontCache(support, method) {
	try {
		localStorage.setItem(storageKey, JSON.stringify({ version: cacheVersion, userAgent: navigator.userAgent, support, detectedAt: Date.now(), method }));
	} catch {
		// storage full or unavailable: the check simply runs again next time
	}
}

// Allows the settings drawer to request a fresh check when switching back to Auto.
export function clearTajweedFontCache() {
	try {
		localStorage.removeItem(storageKey);
	} catch {
		// storage unavailable: nothing cached anyway
	}
}
