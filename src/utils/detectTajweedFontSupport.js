import { probeColrV1, probeOtSvg } from '$utils/tajweedFontProbe';
import { readTajweedFontCacheEntry, readTajweedFontCache, writeTajweedFontCache } from '$utils/tajweedFontCache';

const logPrefix = '[tajweed-fonts]';

// Bound each probe so callers can fall back if a font fetch or render hangs.
const probeTimeoutMs = 10000;

// Cancel the timeout when the probe finishes, including when the probe rejects.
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
		logDetection('WebKit 27+ → colrv1 (no check needed)');
		// Keep when and how this shortcut chose the format for the settings drawer.
		if (!readTajweedFontCacheEntry()) writeTajweedFontCache('colrv1', 'webkit-27-or-newer');
		return 'colrv1';
	}

	const cached = readTajweedFontCache();
	if (cached) {
		logDetection('cached result →', cached);
		return cached;
	}

	// Measure both probes together for the browser diagnostic log.
	const start = performance.now();
	const colrV1 = await withTimeout(probeColrV1(colrV1Url), probeTimeoutMs);
	logDetection('COLRv1 check:', colrV1.state, '| canvas', colrV1.canvas, '| foreignObject', colrV1.foreignObject, '| foreignObject÷canvas colored share', colrV1.ratio === null ? 'n/a' : colrV1.ratio.toFixed(2), '| ms', colrV1.timings);

	let support = 'colrv1';
	if (colrV1.state !== 'ok') {
		const otSvg = await withTimeout(probeOtSvg(otSvgUrl), probeTimeoutMs);
		logDetection('OT-SVG check:', otSvg.state, '| foreignObject', otSvg.foreignObject, '| ms', otSvg.timings);
		support = otSvg.state === 'ok' ? 'otsvg' : 'none';
	}

	writeTajweedFontCache(support, 'check');
	logDetection('result →', support, `(total ${Math.round(performance.now() - start)} ms)`);
	return support;
}

// Keeps the format decisions identifiable in the browser console.
function logDetection(...args) {
	console.log(logPrefix, ...args);
}
