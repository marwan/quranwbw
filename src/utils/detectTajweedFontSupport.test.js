import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { detectTajweedFontSupport } from './detectTajweedFontSupport';
import { probeColrV1, probeOtSvg } from '$utils/tajweedFontProbe';
import { readTajweedFontCacheEntry } from '$utils/tajweedFontCache';

vi.mock('$utils/tajweedFontProbe', () => ({ probeColrV1: vi.fn(), probeOtSvg: vi.fn() }));

const probeOptions = { webKitMajorVersion: 26, colrV1Url: '/colrv1.woff2', otSvgUrl: '/otsvg.woff2' };

// Supply the same measurements the real probe returns so the decision can be tested without a canvas.
function probeResult(state) {
	return { state, canvas: null, foreignObject: null, ratio: null, timings: {} };
}

beforeEach(() => {
	localStorage.clear();
	vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.mocked(probeColrV1).mockReset();
	vi.mocked(probeOtSvg).mockReset();
});

describe('detectTajweedFontSupport', () => {
	test('records the WebKit 27 shortcut without rendering either font', async () => {
		expect(await detectTajweedFontSupport({ ...probeOptions, webKitMajorVersion: 27 })).toBe('colrv1');
		expect(probeColrV1).not.toHaveBeenCalled();
		expect(probeOtSvg).not.toHaveBeenCalled();
		expect(readTajweedFontCacheEntry()).toMatchObject({ support: 'colrv1', method: 'webkit-27-or-newer' });
	});

	test('reuses the successful COLRv1 probe result', async () => {
		vi.mocked(probeColrV1).mockResolvedValue(probeResult('ok'));
		expect(await detectTajweedFontSupport(probeOptions)).toBe('colrv1');
		expect(await detectTajweedFontSupport(probeOptions)).toBe('colrv1');
		expect(probeColrV1).toHaveBeenCalledTimes(1);
		expect(probeOtSvg).not.toHaveBeenCalled();
	});

	test.each(['blank', 'nocolor', 'bleed'])('checks OT-SVG when COLRv1 is %s', async (state) => {
		vi.mocked(probeColrV1).mockResolvedValue(probeResult(state));
		vi.mocked(probeOtSvg).mockResolvedValue(probeResult('ok'));
		expect(await detectTajweedFontSupport(probeOptions)).toBe('otsvg');
		expect(probeOtSvg).toHaveBeenCalledWith(probeOptions.otSvgUrl);
	});
});
