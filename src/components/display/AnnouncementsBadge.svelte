<script>
	import { __announcementsBadgeCount } from '$utils/announcements';
</script>

<!-- Unseen feature count, pinned to the bottom-right of the parent icon (parent must be relative) -->
{#if $__announcementsBadgeCount}
	<span class="absolute -bottom-1.5 -right-1.5 size-3 rounded-full bg-theme-accent text-theme-bg text-[8px] font-semibold leading-3 text-center ring-1 ring-theme-bg pointer-events-none" aria-hidden="true">{$__announcementsBadgeCount}</span>
{/if}
