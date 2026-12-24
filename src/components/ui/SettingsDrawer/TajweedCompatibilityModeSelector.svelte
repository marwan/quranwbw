<script>
	import { onMount } from 'svelte';
	import Radio from '$ui/FlowbiteSvelte/forms/Radio.svelte';
	import { __tajweedCompatibilityMode, __tajweedFontSupport } from '$utils/stores';
	import { selectableTajweedCompatibilityModes } from '$data/options';
	import { updateSettings } from '$utils/updateSettings';
	import { isUserOnline } from '$utils/offlineModeHandler';
	import { getAppleWebKitMajorVersion, getMushafFontVariantLink, isIOS } from '$utils/getMushafWordFontLink';

	// The update notice is relevant to iPhones and iPads running iOS 16 or earlier.
	const iosVersion = isIOS() ? getAppleWebKitMajorVersion() : null;
	import { rerunTajweedFontCheck } from '$utils/tajweedFontSupport';
	import { selectedRadioOrCheckboxClasses, individualRadioClasses } from '$data/commonClasses';

	// Keep choices disabled while the network and cache are being checked.
	let online = false;
	let checking = true;
	let downloadedFormats = [];
	// Discard results from earlier checks when the connection changes during a read.
	let availabilityCheck = 0;

	// Auto uses the last detected format, with COLRv1 as the default.
	$: autoFormat = $__tajweedFontSupport === 'otsvg' ? 'otsvg' : 'colrv1';

	// Re-evaluate the choices when the drawer opens or connectivity changes.
	async function refreshAvailability() {
		const check = ++availabilityCheck;
		checking = true;
		const connected = await isUserOnline();
		const formats = connected ? [] : await readDownloadedFormats();
		if (check !== availabilityCheck) return;
		online = connected;
		downloadedFormats = formats;
		checking = false;
	}

	// Only enable an offline format after all page fonts are present for both themes.
	async function readDownloadedFormats() {
		try {
			const cache = await caches.open('quranwbw-mushaf-data');
			const downloadedUrls = new Set((await cache.keys()).map(({ url }) => url));
			const pages = Array.from({ length: 604 }, (_, index) => index + 1);
			const hasVariant = (variant) => pages.every((page) => downloadedUrls.has(getMushafFontVariantLink(variant, page)));
			return [hasVariant('colrv1') && 'colrv1', hasVariant('otsvgLight') && hasVariant('otsvgDark') && 'otsvg'].filter(Boolean);
		} catch {
			return [];
		}
	}

	onMount(refreshAvailability);

	// Auto can start a fresh check online. Offline it uses the result already on the device.
	function selectMode(mode) {
		updateSettings({ type: 'tajweedCompatibilityMode', value: mode });
		if (mode === 'auto' && online) rerunTajweedFontCheck();
	}
</script>

<svelte:window on:online={refreshAvailability} on:offline={refreshAvailability} />

<div class="grid gap-3 w-full">
	{#if iosVersion !== null && iosVersion < 17}
		<p class="rounded-md bg-theme-accent/5 p-3 text-sm">Please update iOS. This version of iOS may have trouble displaying Tajweed fonts.</p>
	{/if}
	{#each Object.entries(selectableTajweedCompatibilityModes) as [_, options]}
		{@const format = options.id === 'auto' ? autoFormat : options.id}
		{@const unavailable = !checking && !online && !downloadedFormats.includes(format)}
		{@const formatName = selectableTajweedCompatibilityModes[format].name}
		<Radio name="tajweedCompatibilityMode" group={$__tajweedCompatibilityMode} value={options.id} disabled={checking || unavailable} aria-describedby={unavailable ? `tajweed-${options.id}-offline` : undefined} on:change={(event) => selectMode(event.target.value)} custom>
			<div class="{individualRadioClasses} {$__tajweedCompatibilityMode === options.id ? selectedRadioOrCheckboxClasses : ''}" class:opacity-50={checking || unavailable} class:cursor-not-allowed={checking || unavailable}>
				<div class="w-full">
					{options.name}
					{#if unavailable}
						<p id="tajweed-{options.id}-offline" class="mt-1 text-xs">{formatName} fonts haven’t been downloaded. Go online, select {options.name}, and download Mushaf Data in Offline Mode.</p>
					{/if}
				</div>
			</div>
		</Radio>
	{/each}
</div>
