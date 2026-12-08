import { get, writable } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ensureTajweedFontSupport, rerunTajweedFontCheck } from './tajweedFontSupport';
import { probeColrV1, probeOtSvg } from '$utils/tajweedFontProbe';
import { updateSettings } from '$utils/updateSettings';
import { showAlert } from '$utils/confirmationAlertHandler';
import { __fontType, __tajweedFontSupport } from '$utils/stores';

vi.mock('$utils/stores', () => ({
	__websiteTheme: writable(1),
	__fontType: writable(3),
	__tajweedFontSupport: writable(null),
	__settingsDrawerHidden: writable(true)
}));
vi.mock('$utils/tajweedFontProbe', () => ({ probeColrV1: vi.fn(), probeOtSvg: vi.fn() }));
vi.mock('$utils/updateSettings', () => ({ updateSettings: vi.fn() }));
vi.mock('$utils/confirmationAlertHandler', () => ({ showAlert: vi.fn() }));

const userAgents = {
	safariIOS27: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1',
	safariIOS26: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1',
	chromeWindows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
};

function mockDevice(userAgent, platform) {
	vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
	vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
}

const probe = (state) => ({ state, canvas: null, foreignObject: null, ratio: null, timings: {} });

beforeEach(() => {
	localStorage.clear();
	vi.spyOn(console, 'log').mockImplementation(() => {});
	mockDevice(userAgents.safariIOS26, 'iPhone');
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
	vi.mocked(probeColrV1).mockReset();
	vi.mocked(probeOtSvg).mockReset();
	vi.mocked(updateSettings).mockReset();
	vi.mocked(showAlert).mockReset();
	__fontType.set(3);
	__tajweedFontSupport.set(null);
});

describe('ensureTajweedFontSupport', () => {
	test('WebKit 27+ uses COLRv1 without running the check', async () => {
		mockDevice(userAgents.safariIOS27, 'iPhone');
		expect(await ensureTajweedFontSupport()).toBe('colrv1');
		expect(probeColrV1).not.toHaveBeenCalled();
	});

	test('a correct COLRv1 rendering keeps COLRv1', async () => {
		vi.mocked(probeColrV1).mockResolvedValue(probe('ok'));
		expect(await ensureTajweedFontSupport()).toBe('colrv1');
		expect(probeOtSvg).not.toHaveBeenCalled();
	});

	test('bleeding or blank COLRv1 switches to OT-SVG when OT-SVG renders', async () => {
		vi.mocked(probeColrV1).mockResolvedValue(probe('bleed'));
		vi.mocked(probeOtSvg).mockResolvedValue(probe('ok'));
		expect(await ensureTajweedFontSupport()).toBe('otsvg');

		__tajweedFontSupport.set(null);
		localStorage.clear();
		vi.mocked(probeColrV1).mockResolvedValue(probe('blank'));
		expect(await ensureTajweedFontSupport()).toBe('otsvg');
	});

	test('when neither format renders, switches to the non-Tajweed font and tells the user', async () => {
		vi.mocked(probeColrV1).mockResolvedValue(probe('bleed'));
		vi.mocked(probeOtSvg).mockResolvedValue(probe('blank'));
		expect(await ensureTajweedFontSupport()).toBe('none');
		expect(updateSettings).toHaveBeenCalledWith({ type: 'fontType', value: 2 });
		expect(showAlert).toHaveBeenCalledTimes(1);
	});

	test('caches the result per user agent and runs the check only once', async () => {
		vi.mocked(probeColrV1).mockResolvedValue(probe('bleed'));
		vi.mocked(probeOtSvg).mockResolvedValue(probe('ok'));
		await Promise.all([ensureTajweedFontSupport(), ensureTajweedFontSupport()]);
		expect(probeColrV1).toHaveBeenCalledTimes(1);

		// new page load: store empty, result read back from localStorage
		__tajweedFontSupport.set(null);
		expect(await ensureTajweedFontSupport()).toBe('otsvg');
		expect(probeColrV1).toHaveBeenCalledTimes(1);

		// browser update: different user agent, the check runs again
		__tajweedFontSupport.set(null);
		mockDevice(userAgents.safariIOS26.replace('Version/26.2', 'Version/26.4'), 'iPhone');
		vi.mocked(probeColrV1).mockResolvedValue(probe('ok'));
		expect(await ensureTajweedFontSupport()).toBe('colrv1');
		expect(probeColrV1).toHaveBeenCalledTimes(2);
	});

	test('a failed check keeps COLRv1 and is not cached', async () => {
		vi.useFakeTimers({ now: 0 });
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		vi.mocked(probeColrV1).mockRejectedValue(new Error('offline'));
		expect(await ensureTajweedFontSupport()).toBe('colrv1');
		expect(localStorage.getItem('tajweedFontSupport')).toBeNull();
	});

	test('non-Apple devices and non-Tajweed fonts are not checked', async () => {
		mockDevice(userAgents.chromeWindows, 'Win32');
		expect(await ensureTajweedFontSupport()).toBeNull();
		mockDevice(userAgents.safariIOS26, 'iPhone');
		__fontType.set(2);
		expect(await ensureTajweedFontSupport()).toBeNull();
		expect(probeColrV1).not.toHaveBeenCalled();
		expect(get(__tajweedFontSupport)).toBeNull();
	});

});

describe('review fixes', () => {
	test('a check that never settles falls back to COLRv1 after the timeout, without caching', async () => {
		vi.useFakeTimers({ now: 0 });
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		vi.mocked(probeColrV1).mockReturnValue(new Promise(() => {}));
		const result = ensureTajweedFontSupport();
		await vi.advanceTimersByTimeAsync(10000);
		expect(await result).toBe('colrv1');
		expect(localStorage.getItem('tajweedFontSupport')).toBeNull();
		// forget this failure (without checking again) so the retry delay does not leak into the next tests
		__fontType.set(2);
		rerunTajweedFontCheck();
		vi.useRealTimers();
	});
});

describe('after a failed check', () => {
	test('COLRv1 is used without storing it, then the check is retried after a minute', async () => {
		vi.useFakeTimers({ now: 0 });
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		vi.mocked(probeColrV1).mockRejectedValueOnce(new Error('offline'));
		expect(await ensureTajweedFontSupport()).toBe('colrv1');
		expect(get(__tajweedFontSupport)).toBeNull();

		// other verses rendered right after: no new check
		expect(await ensureTajweedFontSupport()).toBe('colrv1');
		expect(probeColrV1).toHaveBeenCalledTimes(1);

		// a minute later the check runs again and its result is kept
		vi.advanceTimersByTime(60000);
		vi.mocked(probeColrV1).mockResolvedValueOnce(probe('bleed'));
		vi.mocked(probeOtSvg).mockResolvedValueOnce(probe('ok'));
		expect(await ensureTajweedFontSupport()).toBe('otsvg');
		expect(probeColrV1).toHaveBeenCalledTimes(2);
		expect(get(__tajweedFontSupport)).toBe('otsvg');
		vi.useRealTimers();
	});
});

describe('COLRv1 drawn without colors', () => {
	test('is treated like a broken COLRv1: OT-SVG is used when it renders', async () => {
		vi.mocked(probeColrV1).mockResolvedValue(probe('nocolor'));
		vi.mocked(probeOtSvg).mockResolvedValue(probe('ok'));
		expect(await ensureTajweedFontSupport()).toBe('otsvg');
	});
});
