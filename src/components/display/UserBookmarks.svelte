<script>
	export let cardGridClasses;
	export let cardInnerClasses;

	import Portal from 'svelte-portal';
	import Bookmark from '$svgs/Bookmark.svelte';
	import DotsHorizontal from '$svgs/DotsHorizontal.svelte';
	import Trash from '$svgs/Trash.svelte';
	import Dropdown from '$ui/FlowbiteSvelte/dropdown/Dropdown.svelte';
	import DropdownItem from '$ui/FlowbiteSvelte/dropdown/DropdownItem.svelte';
	import ScrollableFadeContainer from '$display/ScrollableFadeContainer.svelte';
	import { __userBookmarks } from '$utils/stores';
	import { cdnStaticDataUrls } from '$data/websiteSettings';
	import { fetchAndCacheJson } from '$utils/fetchData';
	import { term } from '$utils/terminologies';
	import { quranMetaData } from '$data/quranMeta';
	import { updateSettings } from '$utils/updateSettings';
	import { showConfirm } from '$utils/confirmationAlertHandler';
	import { dropdownItemClasses } from '$data/commonClasses';

	// Max width for the truncated text inside each card
	const maxTextLength = 'max-w-[28vw] md:max-w-[115px]';

	let fullQuranTextData = null;

	// Per-bookmark dropdown state, keyed by bookmark (e.g. { '2:255': true })
	let dropdownStates = {};

	// Per-bookmark menu button elements, keyed by bookmark (needed so the dropdown only mounts after its trigger exists)
	let buttonElements = {};

	$: hasBookmarks = $__userBookmarks.length > 0;

	// Load Quran data when bookmarks become available
	$: if (hasBookmarks && !fullQuranTextData) {
		loadQuranData();
	}

	// Load and cache the full Quran text data
	async function loadQuranData() {
		try {
			fullQuranTextData = await fetchAndCacheJson(cdnStaticDataUrls.fullQuranUthmani, 'other');
		} catch (error) {
			console.warn(error);
			window.rybbit?.error(error);
		}
	}

	// Close all open dropdowns when the container scrolls
	function handleScroll() {
		dropdownStates = {};
	}

	// Toggles the dropdown for a single bookmark
	function toggleDropdown(bookmark) {
		dropdownStates[bookmark] = !dropdownStates[bookmark];
	}

	// Asks for confirmation, then deletes the bookmark
	function handleDeleteBookmark(event, bookmark) {
		event.stopPropagation();

		showConfirm(`Are you sure you want to delete this bookmark (${bookmark})?`, null, () => {
			updateSettings({ type: 'userBookmarks', key: bookmark });
			window.rybbit?.event('Delete Bookmark Menu');
		});
	}
</script>

<ScrollableFadeContainer containerId="bookmark-cards" onScrollAction={handleScroll}>
	{#if !hasBookmarks}
		<div class="flex flex-row justify-start text-xs md:text-sm opacity-70 px-2">
			<span class="leading-relaxed">
				You haven't bookmarked any {term('verse')} yet! Start by clicking on the
				<Bookmark classes="inline mt-[-4px] mx-1" /> icon for a {term('verse')}. It's a perfect way to return to the {term('verses')} that resonate with you.
			</span>
		</div>
	{:else}
		<div>
			<div class="{cardGridClasses} grid-cols-2 md:!grid-cols-4">
				{#each $__userBookmarks as bookmark (bookmark)}
					<!-- Parse the bookmark key (chapter:verse) and get the chapter metadata -->
					{@const bookmarkParts = bookmark.split(':').map(Number)}
					{@const bookmarkChapter = bookmarkParts[0]}
					{@const bookmarkVerse = bookmarkParts[1]}
					{@const chapterMeta = quranMetaData[bookmarkChapter]}
					{@const menuButtonId = `bookmark-menu-${bookmark.replace(':', '-')}`}

					<div class="relative bookmark-menu-container {cardInnerClasses} !p-0 overflow-visible {dropdownStates[bookmark] ? '!border-transparent' : ''}" role="article" aria-label="Bookmark for {chapterMeta.transliteration} verse {bookmarkVerse}">
						<a href="{bookmarkChapter}?startVerse={bookmarkVerse}" class="!justify-start flex flex-col w-full p-5 {dropdownStates[bookmark] ? 'pointer-events-none' : ''}" aria-label="Go to {chapterMeta.transliteration} verse {bookmarkVerse}">
							<div class="text-sm truncate {maxTextLength}">
								{chapterMeta.transliteration} ({bookmark})
							</div>

							{#if fullQuranTextData}
								<div class="text-sm truncate text-right direction-rtl arabic-font-1 opacity-70 mt-2">
									{#await fullQuranTextData then data}
										{#if data}
											{@const verseText = data.data[`${bookmarkChapter}:${bookmarkVerse}`]}
											<div class="truncate {maxTextLength}" lang="ar">
												{verseText}
											</div>
										{/if}
									{/await}
								</div>
							{/if}
						</a>

						<!-- Options menu button -->
						<button
							id={menuButtonId}
							bind:this={buttonElements[bookmark]}
							on:click|stopPropagation={() => toggleDropdown(bookmark)}
							on:touchend|preventDefault|stopPropagation={() => toggleDropdown(bookmark)}
							class="absolute top-2 right-2 p-1 rounded-full hover:bg-theme-accent/5 opacity-70 hover:opacity-100 transition-opacity z-10 focus:outline-none"
							aria-label={dropdownStates[bookmark] ? 'Close menu' : 'Open options menu'}
							aria-expanded={!!dropdownStates[bookmark]}
							aria-haspopup="true"
						>
							<DotsHorizontal size={5} />
						</button>
					</div>

					<!-- Dropdown is only mounted once its trigger button exists -->
					{#if buttonElements[bookmark]}
						<Portal target="body">
							<Dropdown bind:open={dropdownStates[bookmark]} triggeredBy="#{menuButtonId}" strategy="fixed" containerClass={`divide-y z-[1000] shadow-md border border-theme-accent/20`} class="px-2 my-2 w-max text-left font-sans direction-ltr">
								<DropdownItem class={dropdownItemClasses} on:click={(event) => handleDeleteBookmark(event, bookmark)}>
									<Trash size={4} aria-hidden="true" />
									<span>Delete</span>
								</DropdownItem>
							</Dropdown>
						</Portal>
					{/if}
				{/each}
			</div>
		</div>
	{/if}
</ScrollableFadeContainer>
