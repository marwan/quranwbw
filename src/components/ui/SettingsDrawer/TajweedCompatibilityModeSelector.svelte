<script>
	import { onMount } from 'svelte';
	import Radio from '$ui/FlowbiteSvelte/forms/Radio.svelte';
	import TajweedIOSUpdateNotice from './TajweedIOSUpdateNotice.svelte';
	import { __tajweedCompatibilityMode, __tajweedFontSupport } from '$utils/stores';
	import { selectableTajweedCompatibilityModes } from '$data/options';
	import { updateSettings } from '$utils/updateSettings';
	import { isUserOnline } from '$utils/offlineModeHandler';
	import { getMushafFontVariantLink } from '$utils/getMushafWordFontLink';
	import { rerunTajweedFontCheck } from '$utils/tajweedFontSupport';
	import { selectedRadioOrCheckboxClasses, individualRadioClasses } from '$data/commonClasses';

	let online = false;
	let checking = true;
	let downloadedFormats = [];
	let availabilityCheck = 0;

	$: autoFormat = $__tajweedFontSupport === 'otsvg' ? 'otsvg' : 'colrv1';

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

	function selectMode(mode) {
		updateSettings({ type: 'tajweedCompatibilityMode', value: mode });
		if (mode === 'auto' && online) rerunTajweedFontCheck();
	}
</script>

<svelte:window on:online={refreshAvailability} on:offline={refreshAvailability} />

<div class="grid gap-3 w-full">
	<TajweedIOSUpdateNotice />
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
