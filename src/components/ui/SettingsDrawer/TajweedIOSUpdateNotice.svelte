<script>
	import { getAppleWebKitMajorVersion, isIOS } from '$utils/getMushafWordFontLink';

	const iosVersion = isIOS() ? getAppleWebKitMajorVersion() : null;
</script>

{#if iosVersion !== null && iosVersion < 17}
	<p class="rounded-md bg-theme-accent/5 p-3 text-sm">Please update iOS. This version of iOS may have trouble displaying Tajweed fonts.</p>
{/if}
