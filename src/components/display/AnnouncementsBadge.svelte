<script>
	import { __announcementsBadgeCount } from '$utils/announcements';
</script>

<!-- Position the count on the button edge so it stays clear of the four-dot icon. -->
{#if $__announcementsBadgeCount}
	<span class="pointer-events-none absolute -top-0.5 right-0.5 grid size-3.5 place-items-center rounded-full bg-theme-accent text-[9px] font-bold leading-none text-theme-bg ring-2 ring-theme-bg" aria-hidden="true">
		{$__announcementsBadgeCount}
	</span>
{/if}
