import { probeColrV1, probeOtSvg } from '$utils/tajweedFontProbe';
import { readTajweedFontCacheEntry, readTajweedFontCache, writeTajweedFontCache } from '$utils/tajweedFontCache';

// Bound each probe so callers can fall back if a font fetch or render hangs.
const probeTimeoutMs = 10000;

// Clear the timer as soon as the probe or the timeout settles the race.
function withTimeout(promise, ms) {
	let timer;
	const timeout = new Promise((_, reject) => {
		timer = setTimeout(() => reject(new Error(`Tajweed font check timed out after ${ms} ms`)), ms);
	});
	return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// Chooses an Apple-device format using the cached result, then the pixel probes if needed.
// A result of 'none' means both color formats failed. Request errors are handled by the caller.
export async function detectTajweedFontSupport({ webKitMajorVersion, colrV1Url, otSvgUrl }) {
	// WebKit 27 and newer use COLRv1 because OT-SVG can load but draw nothing on the page.
	if ((webKitMajorVersion ?? 0) >= 27) {
		// Keep when and how this shortcut chose the format for the settings drawer.
		if (!readTajweedFontCacheEntry()) writeTajweedFontCache('colrv1', 'webkit-27-or-newer');
		return 'colrv1';
	}

	const cached = readTajweedFontCache();
	if (cached) return cached;

	const colrV1State = await withTimeout(probeColrV1(colrV1Url), probeTimeoutMs);
	let support = 'colrv1';
	if (colrV1State !== 'ok') {
		const otSvgState = await withTimeout(probeOtSvg(otSvgUrl), probeTimeoutMs);
		support = otSvgState === 'ok' ? 'otsvg' : 'none';
	}

	writeTajweedFontCache(support, 'check');
	return support;
}
