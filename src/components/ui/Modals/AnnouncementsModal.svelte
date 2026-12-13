<script>
	import Modal from '$ui/FlowbiteSvelte/modal/Modal.svelte';
	import { linkClasses } from '$data/commonClasses';
	import { getModalTransition } from '$utils/getModalTransition';
	import { __currentPage } from '$utils/stores';
	import {
		__announcementsModalVisible,
		__unseenAnnouncements,
		listedAnnouncements,
		markAllAnnouncementsSeen,
		runAnnouncementAction,
		formatAnnouncementDate
	} from '$utils/announcements';

	const actionClasses = 'font-semibold text-theme-accent hover:underline';

	// Keep the highlights visible until the modal closes, even after clearing the badge.
	let newIds = [];
	let listHeight;

	function onOpen() {
		newIds = $__unseenAnnouncements.map((item) => item.id);
		if (newIds.length) markAllAnnouncementsSeen();
	}

	function observeList(node) {
		// Remeasure the first three entries when the viewport or text wrapping changes.
		const observer = new ResizeObserver(() => {
			const thirdItem = node.children[2];
			listHeight = thirdItem ? thirdItem.offsetTop + thirdItem.offsetHeight : undefined;
		});
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}

	$: if ($__currentPage) __announcementsModalVisible.set(false);

	function onAction(item) {
		__announcementsModalVisible.set(false);
		runAnnouncementAction(item);
	}
</script>

<Modal id="announcementsModal" bind:open={$__announcementsModalVisible} on:open={onOpen} position="bottom" transitionParams={getModalTransition('bottom')} size="xs" class="!rounded-b-none md:!rounded-3xl max-h-[85vh] flex flex-col" bodyClass="p-6 flex flex-col min-h-0 overflow-hidden" center outsideclose>
	<h3 id="modal-title" class="mb-4 text-md font-semibold flex-shrink-0">What's New</h3>

	<div class="min-h-0 overflow-y-auto overscroll-contain -mx-2" style:max-height={listHeight ? `${listHeight}px` : undefined}>
		<ul class="relative flex flex-col gap-1" use:observeList>
			{#each listedAnnouncements as item (item.id)}
				<li class="px-3 py-3 rounded-xl {newIds.includes(item.id) ? 'bg-theme-accent/5' : ''}">
					<div class="flex flex-col min-w-0 gap-0.5 text-sm">
						<div class="flex flex-row items-baseline gap-2">
							<span class="font-medium">{item.title}</span>
							{#if newIds.includes(item.id)}
								<span class="w-1.5 h-1.5 rounded-full bg-theme-accent self-center shrink-0" aria-label="New"></span>
							{/if}
						</div>
						<span class="text-xs opacity-70">{item.text}</span>
						<div class="flex flex-row items-center gap-3 text-xs mt-1">
							<span class="opacity-50">{formatAnnouncementDate(item.date)}</span>
							{#if item.action?.href}
								<a href={item.action.href} class={actionClasses} on:click={() => onAction(item)}>{item.action.label} →</a>
							{:else if item.action}
								<button type="button" class={actionClasses} on:click={() => onAction(item)}>{item.action.label} →</button>
							{/if}
						</div>
					</div>
				</li>
			{/each}
		</ul>
	</div>

	<p class="flex-shrink-0 mt-4 pt-4 border-t border-theme-accent/10 text-xs text-center opacity-70">
		For the full history, please read the <a href="/changelog" class={linkClasses}>Changelog</a>.
	</p>
</Modal>
