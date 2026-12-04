<script>
	import PageHead from '$misc/PageHead.svelte';
	import Quran from '$svgs/Quran.svelte';
	import SortAscending from '$svgs/SortAscending.svelte';
	import SortDescending from '$svgs/SortDescending.svelte';
	import Eye from '$svgs/Eye.svelte';
	import EyeCrossed from '$svgs/EyeCrossed.svelte';
	import StarFilled from '$svgs/StarFilled.svelte';
	import Star from '$svgs/Star.svelte';
	import Menu from '$svgs/Menu.svelte';
	import SupplicationBold from '$svgs/SupplicationBold.svelte';
	import MorphologyBold from '$svgs/MorphologyBold.svelte';
	import TopicsBold from '$svgs/TopicsBold.svelte';
	import BookFilled from '$svgs/BookFilled.svelte';
	import Search2Bold from '$svgs/Search2Bold.svelte';
	import Edit2 from '$svgs/Edit2.svelte';
	import Clock from '$svgs/Clock.svelte';
	import Bookmark from '$svgs/Bookmark.svelte';
	import Notes from '$svgs/Notes.svelte';
	import DotsHorizontal from '$svgs/DotsHorizontal.svelte';
	import Trash from '$svgs/Trash.svelte';
	import Mecca from '$svgs/Mecca.svelte';
	import Madinah from '$svgs/Madinah.svelte';
	import EditIcon from '$svgs/Edit.svelte';
	import Portal from 'svelte-portal';
	import ScrollableFadeContainer from '$display/ScrollableFadeContainer.svelte';
	import Tooltip from '$ui/FlowbiteSvelte/tooltip/Tooltip.svelte';
	import Dropdown from '$ui/FlowbiteSvelte/dropdown/Dropdown.svelte';
	import DropdownItem from '$ui/FlowbiteSvelte/dropdown/DropdownItem.svelte';
	import { websiteTagline, cdnStaticDataUrls } from '$data/websiteSettings';
	import { __currentPage, __lastRead, __readingHistory, __siteNavigationModalVisible, __quranNavigationModalVisible, __userBookmarks, __userNotes, __wideWebsiteLayoutEnabled, __homepageLayoutPreferences, __userFavoriteChapters, __favoriteChaptersModalVisible, __readingHistoryModalVisible, __verseKey, __notesModalVisible } from '$utils/stores';
	import { updateSettings } from '$utils/updateSettings';
	import { quranMetaData, juzMeta, hizbMeta, mostRead } from '$data/quranMeta';
	import { term } from '$utils/terminologies';
	import { disabledClasses, dropdownItemClasses } from '$data/commonClasses';
	import { fetchChapterData, fetchVerseTranslationData, fetchAndCacheJson } from '$utils/fetchData';
	import { resumeLatestReadingSession } from '$utils/readingHistoryHandler';
	import { showConfirm } from '$utils/confirmationAlertHandler';
	import { onMount } from 'svelte';

	const topButtonClasses = 'inline-flex items-center rounded-full px-4 py-2 space-x-2 justify-center border border-transparent hover:border-theme-accent bg-theme-accent/5';
	const continueReadingButtonClasses = 'inline-flex items-center rounded-full px-4 py-2 space-x-2 justify-center text-sm border border-transparent hover:border-theme-accent bg-theme-accent/5';
	const cardGridClasses = 'grid md:grid-cols-2 lg:grid-cols-3 gap-3';
	const cardInnerClasses = 'flex justify-between md:text-left transition text-sm rounded-xl p-5 hover:cursor-pointer border border-transparent hover:border-theme-accent bg-theme-accent/5 hover:bg-theme-accent/5';
	const commontabClasses = 'px-2 md:px-3 py-2 text-xs border-b-4 cursor-pointer';
	const tabDefaultBorder = `${commontabClasses} border-transparent`;
	const tabActiveBorder = `${commontabClasses} border-theme-accent/20`;
	const siteDescriptionText = ['Your companion for reading, listening to, and learning the Holy Quran, word by word.', 'With features like word audios, Tajweed colors, and transliteration, delve into the Quran with ease. Additionally, explore multi-language translations, tafsir, and detailed word morphology.'];
	const currentHour = new Date().getHours();

	// Max width for the truncated text inside each bookmark / note card
	const bookmarkMaxTextLength = 'max-w-[28vw] md:max-w-[115px]';
	const noteMaxTextLength = 'max-w-[30vw] md:max-w-[115px]';

	// Background shape for the number star shown on every division card
	const numberStarSvgPath =
		'<path class="opacity-15" d="M21.77,8.948a1.238,1.238,0,0,1-.7-1.7,3.239,3.239,0,0,0-4.315-4.316,1.239,1.239,0,0,1-1.7-.7,3.239,3.239,0,0,0-6.1,0,1.238,1.238,0,0,1-1.7.7A3.239,3.239,0,0,0,2.934,7.249a1.237,1.237,0,0,1-.7,1.7,3.24,3.24,0,0,0,0,6.1,1.238,1.238,0,0,1,.705,1.7A3.238,3.238,0,0,0,7.25,21.066a1.238,1.238,0,0,1,1.7.7,3.239,3.239,0,0,0,6.1,0,1.238,1.238,0,0,1,1.7-.7,3.239,3.239,0,0,0,4.316-4.315,1.239,1.239,0,0,1,.7-1.7,3.239,3.239,0,0,0,0-6.1Z" />';

	// Continue reading links resume the latest history entry instead of creating a duplicate one
	function continueReading(event, analyticsEvent = null) {
		resumeLatestReadingSession({ history: $__readingHistory, lastRead: $__lastRead, targetUrl: event.currentTarget.getAttribute('href') });
		if (analyticsEvent) window.rybbit?.event(analyticsEvent);
	}

	// Tab Indexes
	const bookmarksTab = 1;
	const notesTab = 2;
	const suggestionsTab = 3;
	const chaptersTab = 1;
	const juzTab = 2;
	const favoriteChaptersTab = 3;
	const hizbTab = 4;

	// Tabpanel id and the id of the tab button that labels it, for each division tab
	const divisionPanels = {
		[chaptersTab]: { id: 'chapters-tab-panel', labelledBy: 'chapters-tab' },
		[juzTab]: { id: 'juz-tab-panel', labelledBy: 'juz-tab' },
		[favoriteChaptersTab]: { id: 'favorites-tab-panel', labelledBy: 'favorite-chapters-tab' },
		[hizbTab]: { id: 'hizb-tab-panel', labelledBy: 'hizb-tab' }
	};

	// Display order of the chapter, juz and hizb lists (reversed when sorted descending)
	let chapterListOrder = [];
	let juzListOrder = [];
	let hizbListOrder = [];

	// Saved homepage layout (active tabs, panel visibility, sort directions), replaced as a new object on every change so it stays reactive
	let homepageLayoutPreferences = $__homepageLayoutPreferences;

	// Full Quran text, loaded once bookmarks exist (used to show the Arabic text in bookmark cards)
	let fullQuranTextData = null;

	// Per-bookmark dropdown state, keyed by bookmark (e.g. { '2:255': true })
	let bookmarkDropdownStates = {};

	// Per-bookmark menu button elements, keyed by bookmark (needed so the dropdown only mounts after its trigger exists)
	let bookmarkButtonElements = {};

	// Per-note dropdown state, keyed by verse (e.g. { '2:255': true })
	let noteDropdownStates = {};

	// Per-note menu button elements, keyed by verse (needed so the dropdown only mounts after its trigger exists)
	let noteButtonElements = {};

	// Whether the chapter and translation data has been prefetched yet (done once, on first scroll)
	let chapterDataLoaded = false;

	// Cards currently shown in the divisions panel, kept up to date by the reactive block below
	// Every card is normalized to { key, type, ...data } so one card template can render all four tabs
	// - key: unique id for the {#each} loop
	// - type: 'chapter' | 'juz' | 'hizb' (decides which card layout is used)
	let divisionItems = [];

	$: divisionsActiveTab = homepageLayoutPreferences?.divisionsActiveTab ?? 1;
	$: extrasActiveTab = homepageLayoutPreferences?.extrasActiveTab ?? 1;
	$: showDivisionSort = [chaptersTab, juzTab, favoriteChaptersTab, hizbTab].includes(divisionsActiveTab);
	$: isFriday = new Date().getDay() === 5 && currentHour < 18;
	$: isNight = currentHour < 4 || currentHour > 18;
	$: lastReadExists = Boolean($__lastRead?.chapter);
	$: totalBookmarks = $__userBookmarks.length;
	$: totalNotes = Object.keys($__userNotes).length;
	$: noteEntries = Object.entries($__userNotes);
	$: hasFavorites = $__userFavoriteChapters.length > 0;
	$: favoritesSortIsAscending = homepageLayoutPreferences.favoritesSortIsAscending ?? true;
	$: sortedFavoriteChapters = favoritesSortIsAscending ? [...$__userFavoriteChapters].sort((a, b) => a - b) : [...$__userFavoriteChapters].sort((a, b) => b - a);

	// Rebuilds the card list whenever the active tab, a sort order or the favorites change
	$: {
		// chapters tab: skip index 0 (placeholder entry in quranMetaData)
		if (divisionsActiveTab === chaptersTab) {
			divisionItems = chapterListOrder.filter(({ id }) => id > 0).map(({ id }) => ({ key: `chapter-${id}`, type: 'chapter', id }));
		}

		// juz tab: pass the whole juz object through
		else if (divisionsActiveTab === juzTab) {
			divisionItems = juzListOrder.map((juz) => ({ key: `juz-${juz.juz}`, type: 'juz', juz }));
		}

		// favorites tab: the user's favorite chapter numbers, shown as chapter cards
		else if (divisionsActiveTab === favoriteChaptersTab) {
			divisionItems = sortedFavoriteChapters.map((id) => ({ key: `chapter-${id}`, type: 'chapter', id }));
		}

		// hizb tab (the only remaining tab): pass the whole hizb object through
		else {
			divisionItems = hizbListOrder.map((hizb) => ({ key: `hizb-${hizb.hizb}`, type: 'hizb', hizb }));
		}
	}

	// Hizb cards are smaller, so they use a denser grid than the other division cards
	$: divisionGridClasses = divisionsActiveTab === hizbTab ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3' : `${cardGridClasses} grid-cols-1`;

	// Id and aria label of the active division tabpanel
	$: divisionPanel = divisionPanels[divisionsActiveTab];

	// Load Quran data when bookmarks become available
	$: if (totalBookmarks > 0 && !fullQuranTextData) {
		loadQuranData();
	}

	// Derives the sort state for whichever division tab is currently active
	$: currentSortIsAscending =
		divisionsActiveTab === chaptersTab // chapters
			? homepageLayoutPreferences.chaptersSortIsAscending
			: divisionsActiveTab === juzTab // juz
				? homepageLayoutPreferences.juzSortIsAscending
				: divisionsActiveTab === favoriteChaptersTab // favorites
					? homepageLayoutPreferences.favoritesSortIsAscending
					: homepageLayoutPreferences.hizbSortIsAscending; // hizb

	// Persist homepage layout preferences whenever they change
	$: if (homepageLayoutPreferences) updateSettings({ type: 'homepageLayoutPreferences', value: homepageLayoutPreferences });

	// Initialize chapter, juz, and hizb list order based on saved sort preference
	$: {
		const chaptersAscending = homepageLayoutPreferences?.chaptersSortIsAscending ?? true;
		const juzAscending = homepageLayoutPreferences?.juzSortIsAscending ?? true;
		const hizbAscending = homepageLayoutPreferences?.hizbSortIsAscending ?? true;

		chapterListOrder = chaptersAscending ? [...quranMetaData] : [...quranMetaData].reverse();
		juzListOrder = juzAscending ? [...juzMeta] : [...juzMeta].reverse();
		hizbListOrder = hizbAscending ? [...hizbMeta] : [...hizbMeta].reverse();
	}

	// Toggles sort order for the active division tab
	function sortDivisions() {
		const divisionConfig = {
			1: {
				key: 'chaptersSortIsAscending',
				data: quranMetaData,
				set: (sorted) => (chapterListOrder = sorted)
			},
			2: {
				key: 'juzSortIsAscending',
				data: juzMeta,
				set: (sorted) => (juzListOrder = sorted)
			},
			3: {
				key: 'favoritesSortIsAscending',
				set: () => {}
			},
			4: {
				key: 'hizbSortIsAscending',
				data: hizbMeta,
				set: (sorted) => (hizbListOrder = sorted)
			}
		};
		const { key, data, set } = divisionConfig[divisionsActiveTab];
		const newValue = !homepageLayoutPreferences[key];
		homepageLayoutPreferences = { ...homepageLayoutPreferences, [key]: newValue };
		if (data) set(newValue ? [...data] : [...data].reverse());
	}

	// Updates the active tab and triggers reactivity by replacing the preferences object
	function changeTabs(tabName, tabNumber) {
		homepageLayoutPreferences = {
			...homepageLayoutPreferences,
			[tabName]: tabNumber
		};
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

	// Close all open bookmark dropdowns when the bookmarks container scrolls
	function handleBookmarksScroll() {
		bookmarkDropdownStates = {};
	}

	// Toggles the dropdown for a single bookmark
	function toggleBookmarkDropdown(bookmark) {
		bookmarkDropdownStates[bookmark] = !bookmarkDropdownStates[bookmark];
	}

	// Asks for confirmation, then deletes the bookmark
	function handleDeleteBookmark(event, bookmark) {
		event.stopPropagation();

		showConfirm(`Are you sure you want to delete this bookmark (${bookmark})?`, null, () => {
			updateSettings({ type: 'userBookmarks', key: bookmark });
			window.rybbit?.event('Delete Bookmark Menu');
		});
	}

	// Close all open note dropdowns when the notes container scrolls
	function handleNotesScroll() {
		noteDropdownStates = {};
	}

	// Toggles the dropdown for a single note
	function toggleNoteDropdown(verse) {
		noteDropdownStates[verse] = !noteDropdownStates[verse];
	}

	// Opens the notes modal to edit this verse's note
	function handleEditNote(event, verse) {
		event.preventDefault();
		event.stopPropagation();

		__verseKey.set(verse);
		__notesModalVisible.set(true);
		window.rybbit?.event('Edit Note Menu');
	}

	// Asks for confirmation, then clears the note
	function handleDeleteNote(event, verse) {
		event.preventDefault();
		event.stopPropagation();

		showConfirm(`Are you sure you want to delete this note (${verse})?`, null, () => {
			updateSettings({
				type: 'userNotes',
				key: verse,
				value: ''
			});
			window.rybbit?.event('Delete Note Menu');
		});
	}

	// Prevents the note card link from being followed while its dropdown is open
	function handleNoteCardClick(event, verse) {
		if (noteDropdownStates[verse]) {
			event.preventDefault();
		}
	}

	// On first scroll (after 50px), fetch chapter and translation data without updating the store
	onMount(() => {
		function onScroll() {
			if (chapterDataLoaded || window.scrollY <= 50) return;

			chapterDataLoaded = true;
			fetchChapterData({ chapter: 1, preventStoreUpdate: true });
			fetchVerseTranslationData({ preventStoreUpdate: true });
			window.removeEventListener('scroll', onScroll);
		}

		window.addEventListener('scroll', onScroll, { passive: true });

		// Remove the listener if the user leaves the page before scrolling
		return () => window.removeEventListener('scroll', onScroll);
	});

	__currentPage.set('home');
</script>

<PageHead title={`Quran ${websiteTagline}`} />

<div class={`${!$__wideWebsiteLayoutEnabled && 'max-w-5xl'} mx-auto flex flex-col space-y-4 md:px-4`}>
	<!-- top menu -->
	<div class="flex flex-col mt-2">
		<div class="w-full flex flex-row justify-between text-sm">
			<div>
				<button
					class="{topButtonClasses} !py-4 md:bg-transparent"
					on:click={() => {
						window.rybbit?.event('Homepage Search Button');
						__quranNavigationModalVisible.set(true);
					}}
				>
					<Search2Bold size={4} />
					<span class="hidden md:block">Search</span>
				</button>
				<a href="/topics" class="{topButtonClasses} !py-4 md:bg-transparent"><TopicsBold size={4} /><span class="hidden md:block">Topics</span></a>
				<a href={`/${term('supplications').toLowerCase()}`} class="{topButtonClasses} !py-4 md:bg-transparent"><SupplicationBold size={4} /><span class="hidden md:block">{term('supplications')}</span></a>
				<a href="/page?id={$__lastRead?.page ?? 1}" class="{topButtonClasses} !py-4 md:bg-transparent" on:click={continueReading}><BookFilled size={4} /><span class="hidden md:block">Mushaf</span></a>
				<a href="/morphology?word=1:1" class="{topButtonClasses} !py-4 md:bg-transparent"><MorphologyBold size={4} /><span class="hidden md:block">Morphology</span></a>
			</div>
			<button class="{topButtonClasses} !py-4 md:bg-transparent" on:click={() => __siteNavigationModalVisible.set(true)}><Menu size={4} /><span class="hidden md:block">Menu</span></button>
		</div>
	</div>

	<!-- mid section -->
	<div class="flex flex-col mb-4 py-8 px-6 md:px-8 rounded-xl !mt-2 bg-theme-accent/5 homepage-background-image">
		<a href="/" class="flex flex-row space-x-4 px-2 items-center justify-left" aria-label="Home">
			<div><Quran /></div>

			<div class="flex flex-col">
				<div id="site-title" class="text-2xl md:text-3xl font-bold pb-2 text-theme-accent">
					<span class="block md:hidden">QuranWBW</span>
					<span class="hidden md:block">Quran Word By Word</span>
				</div>

				<div id="site-description" class="text-sm opacity-70">
					<div class="block md:hidden">{siteDescriptionText[0]}</div>
					<div class="hidden md:block">{siteDescriptionText[0]} {siteDescriptionText[1]}</div>
				</div>
			</div>
		</a>
	</div>

	<!-- extras: continue reading, time specific chapters -->
	{#if isFriday || isNight}
		<div class="flex flex-col mt-4 text-sm">
			<div class="w-full flex flex-row space-x-4 items-center">
				<div class="flex flex-row space-x-2 w-full">
					{#if isFriday}
						<a href="/18" class="{topButtonClasses} truncate w-full" on:click={() => window.rybbit?.event('Al-Kahf Reminder Button')}>
							<span class="chapter-icons mb-1 text-2xl md:text-3xl text-theme-accent">{@html `&#xE9${quranMetaData[18].icon};`}</span>
							<div class="flex flex-row truncate">
								<span class="hidden md:block mr-1">Friday Reminder:</span>
								<span>Al Kahf</span>
							</div>
						</a>
					{/if}

					{#if isNight}
						<a href="/56" class="{topButtonClasses} truncate w-full" on:click={() => window.rybbit?.event('Al-Waaqia Reminder Button')}>
							<span class="chapter-icons mb-1 text-2xl md:text-3xl text-theme-accent">{@html `&#xE9${quranMetaData[56].icon};`}</span>
							<div class="flex flex-row truncate">
								<span class="hidden md:block mr-1">Evening Reminder:</span>
								<span>Al Waaqia</span>
							</div>
						</a>

						<a href="/67" class="{topButtonClasses} truncate w-full" on:click={() => window.rybbit?.event('Al-Mulk Reminder Button')}>
							<span class="chapter-icons mb-1 text-2xl md:text-3xl text-theme-accent">{@html `&#xE9${quranMetaData[67].icon};`}</span>
							<div class="flex flex-row truncate">
								<span class="hidden md:block mr-1">Night Reminder:</span>
								<span>Al Mulk</span>
							</div>
						</a>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	<!-- chapter and most read tabs -->
	<div id="homepage-tabs" style="margin-top: 0px;">
		<div class="border-b border-theme-accent/20 mt-4"></div>

		<div id="extras-tabs" class="flex items-center justify-between">
			<div class="flex flex-row justify-center">
				<div class="flex text-sm font-medium text-center justify-center space-x-1 md:space-x-4 rounded-full py-2 {!homepageLayoutPreferences.extrasPanelVisible && disabledClasses}">
					<button on:click={() => changeTabs('extrasActiveTab', bookmarksTab)} class="{extrasActiveTab === bookmarksTab ? tabActiveBorder : tabDefaultBorder} flex flex-row space-x-1 items-center truncate" data-rybbit-event="Bookmarks Tab Button">
						<span>Bookmarks</span>
						<span>{totalBookmarks > 0 ? `(${totalBookmarks})` : ''}</span>
					</button>
					<button on:click={() => changeTabs('extrasActiveTab', notesTab)} class="{extrasActiveTab === notesTab ? tabActiveBorder : tabDefaultBorder} flex flex-row space-x-1 items-center truncate" data-rybbit-event="Notes Tab Button">
						<span>Notes</span>
						<span>{totalNotes > 0 ? `(${totalNotes})` : ''}</span>
					</button>
					<button on:click={() => changeTabs('extrasActiveTab', suggestionsTab)} class={extrasActiveTab === suggestionsTab ? tabActiveBorder : tabDefaultBorder} data-rybbit-event="Suggestions Tab Button">Suggestions</button>
				</div>
			</div>

			<button class="inline-flex p-2 rounded-full items-center border border-transparent hover:border-theme-accent bg-theme-accent/5" on:click={() => (homepageLayoutPreferences.extrasPanelVisible = !homepageLayoutPreferences.extrasPanelVisible)} data-rybbit-event="Toggle Panel Button">
				<svelte:component this={homepageLayoutPreferences.extrasPanelVisible ? EyeCrossed : Eye} size={4} />
			</button>
			<Tooltip arrow={false} type="light" placement="top" class="z-30 w-max hidden md:block font-normal">{homepageLayoutPreferences.extrasPanelVisible ? 'Hide Panel' : 'Show Panel'}</Tooltip>
		</div>

		<div id="extras-panel" class="mb-4 pt-2 {homepageLayoutPreferences.extrasPanelVisible ? 'block' : 'hidden'}">
			<!-- bookmarks tab -->
			<div class="bookmarks-tab-panels space-y-12 {extrasActiveTab === bookmarksTab ? 'block' : 'hidden'}" id="bookmarks-tab-panel" role="tabpanel" aria-labelledby="bookmarks-tab">
				<ScrollableFadeContainer containerId="bookmark-cards" onScrollAction={handleBookmarksScroll}>
					<!-- empty state -->
					{#if totalBookmarks === 0}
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
									<!-- parse the bookmark key (chapter:verse) and get the chapter metadata -->
									{@const bookmarkParts = bookmark.split(':').map(Number)}
									{@const bookmarkChapter = bookmarkParts[0]}
									{@const bookmarkVerse = bookmarkParts[1]}
									{@const bookmarkChapterMeta = quranMetaData[bookmarkChapter]}
									{@const bookmarkMenuButtonId = `bookmark-menu-${bookmark.replace(':', '-')}`}

									<div class="relative bookmark-menu-container {cardInnerClasses} !p-0 overflow-visible {bookmarkDropdownStates[bookmark] ? '!border-transparent' : ''}" role="article" aria-label="Bookmark for {bookmarkChapterMeta.transliteration} verse {bookmarkVerse}">
										<a href="{bookmarkChapter}?startVerse={bookmarkVerse}" class="!justify-start flex flex-col w-full p-5 {bookmarkDropdownStates[bookmark] ? 'pointer-events-none' : ''}" aria-label="Go to {bookmarkChapterMeta.transliteration} verse {bookmarkVerse}">
											<div class="text-sm truncate {bookmarkMaxTextLength}">
												{bookmarkChapterMeta.transliteration} ({bookmark})
											</div>

											<!-- arabic text of the verse, shown once the full Quran text is loaded -->
											{#if fullQuranTextData}
												<div class="text-sm truncate text-right direction-rtl arabic-font-1 opacity-70 mt-2">
													{#await fullQuranTextData then data}
														{#if data}
															{@const verseText = data.data[`${bookmarkChapter}:${bookmarkVerse}`]}
															<div class="truncate {bookmarkMaxTextLength}" lang="ar">
																{verseText}
															</div>
														{/if}
													{/await}
												</div>
											{/if}
										</a>

										<!-- options menu button -->
										<button
											id={bookmarkMenuButtonId}
											bind:this={bookmarkButtonElements[bookmark]}
											on:click|stopPropagation={() => toggleBookmarkDropdown(bookmark)}
											on:touchend|preventDefault|stopPropagation={() => toggleBookmarkDropdown(bookmark)}
											class="absolute top-2 right-2 p-1 rounded-full hover:bg-theme-accent/5 opacity-70 hover:opacity-100 transition-opacity z-10 focus:outline-none"
											aria-label={bookmarkDropdownStates[bookmark] ? 'Close menu' : 'Open options menu'}
											aria-expanded={!!bookmarkDropdownStates[bookmark]}
											aria-haspopup="true"
										>
											<DotsHorizontal size={5} />
										</button>
									</div>

									<!-- dropdown is only mounted once its trigger button exists -->
									{#if bookmarkButtonElements[bookmark]}
										<Portal target="body">
											<Dropdown bind:open={bookmarkDropdownStates[bookmark]} triggeredBy="#{bookmarkMenuButtonId}" strategy="fixed" containerClass={`divide-y z-[1000] shadow-md border border-theme-accent/20`} class="px-2 my-2 w-max text-left font-sans direction-ltr">
												<DropdownItem class={dropdownItemClasses} on:click={(event) => handleDeleteBookmark(event, bookmark)}>
													<Trash size={4} />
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
			</div>

			<!-- notes tab -->
			<div class="notes-tab-panels space-y-12 {extrasActiveTab === notesTab ? 'block' : 'hidden'}" id="notes-tab-panel" role="tabpanel" aria-labelledby="notes-tab">
				<ScrollableFadeContainer containerId="note-cards" onScrollAction={handleNotesScroll}>
					<!-- empty state -->
					{#if totalNotes === 0}
						<div class="flex flex-row justify-start text-xs md:text-sm opacity-70 px-2">
							<span class="leading-relaxed">
								You haven't saved any notes yet! Start jotting down your thoughts by clicking the
								<Notes classes="inline mt-[-4px] mx-1" /> icon. It's like creating your own personal treasure chest of wisdom.
							</span>
						</div>
					{:else}
						<div>
							<div class="{cardGridClasses} grid-cols-2 md:!grid-cols-4">
								{#each noteEntries as [verse, note] (verse)}
									<!-- parse the verse reference (chapter:verse) and get the chapter metadata -->
									{@const verseParts = verse.split(':').map(Number)}
									{@const noteChapter = verseParts[0]}
									{@const noteVerse = verseParts[1]}
									{@const noteChapterMeta = quranMetaData[noteChapter]}
									{@const noteMenuButtonId = `note-menu-${verse.replace(':', '-')}`}

									<div class="relative note-menu-container {cardInnerClasses} !p-0 overflow-visible {noteDropdownStates[verse] ? '!border-transparent' : ''}" role="article" aria-label="Note for {noteChapterMeta.transliteration} verse {noteVerse}">
										<a href="{noteChapter}?startVerse={noteVerse}" class="!justify-start flex flex-col w-full p-5 {noteDropdownStates[verse] ? 'pointer-events-none' : ''}" aria-label="Go to {noteChapterMeta.transliteration} verse {noteVerse}" on:click={(event) => handleNoteCardClick(event, verse)}>
											<div class="text-sm truncate {noteMaxTextLength}">
												{noteChapterMeta.transliteration} ({verse})
											</div>

											<span class="text-xs truncate opacity-70 mt-2 {noteMaxTextLength}">
												{note.note}
											</span>
										</a>

										<!-- options menu button -->
										<button
											id={noteMenuButtonId}
											bind:this={noteButtonElements[verse]}
											on:click|stopPropagation={() => toggleNoteDropdown(verse)}
											class="absolute top-2 right-2 p-1 rounded-full hover:bg-theme-accent/5 opacity-70 hover:opacity-100 transition-opacity z-10"
											aria-label={noteDropdownStates[verse] ? 'Close menu' : 'Open options menu'}
											aria-expanded={!!noteDropdownStates[verse]}
											aria-haspopup="true"
										>
											<DotsHorizontal size={5} />
										</button>
									</div>

									<!-- dropdown is only mounted once its trigger button exists -->
									{#if noteButtonElements[verse]}
										<Portal target="body">
											<Dropdown bind:open={noteDropdownStates[verse]} triggeredBy="#{noteMenuButtonId}" strategy="fixed" containerClass={`divide-y z-[1000] shadow-md border border-theme-accent/20`} class="px-2 my-2 w-max text-left font-sans direction-ltr">
												<DropdownItem class={dropdownItemClasses} on:click={(event) => handleEditNote(event, verse)}>
													<EditIcon size={4} />
													<span>Edit</span>
												</DropdownItem>

												<DropdownItem class={dropdownItemClasses} on:click={(event) => handleDeleteNote(event, verse)}>
													<Trash size={4} />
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
			</div>

			<!-- suggestions tab -->
			<div class="space-y-12 {extrasActiveTab === suggestionsTab ? 'block' : 'hidden'}" id="suggestions-tab-panel" role="tabpanel" aria-labelledby="suggestions-tab">
				<div id="suggestions-chapters" class="flex flex-col space-y-4">
					<div class="{cardGridClasses} grid-cols-1">
						{#each Object.entries(mostRead) as [_, item]}
							<a href={item.url} class="!justify-start {cardInnerClasses} flex-col">
								<span class="text-sm">{quranMetaData[item.chapter].transliteration} ({item.verses})</span>
								<div class="block text-xs opacity-70">{item.title}</div>
							</a>
						{/each}
					</div>

					<div class="px-2 text-xs opacity-70">Suggestions listed here are based on the most frequently read chapters and verses by muslim audience, as well as virtues derived from Hadiths. While some Hadiths highlighting these virtues may be considered weak by some scholars, using them for beneficial knowledge is also a widely accepted opinion.</div>
				</div>
			</div>
		</div>

		<div class="border-b border-theme-accent/20"></div>

		<div id="quran-division-tabs" class="mt-4">
			<div class="flex flex-row items-center justify-between">
				<div class="flex text-sm font-medium text-center justify-center space-x-1 md:space-x-4 rounded-full py-2">
					<button id="favorite-chapters-tab" on:click={() => changeTabs('divisionsActiveTab', favoriteChaptersTab)} class="{divisionsActiveTab === favoriteChaptersTab ? tabActiveBorder : tabDefaultBorder} flex flex-row space-x-1 items-center" data-rybbit-event="Favorite Chapters Tab Button" aria-label={`Favorite ${term('chapters')}`} title={`Favorite ${term('chapters')}`}>
						<svelte:component this={divisionsActiveTab === favoriteChaptersTab ? StarFilled : Star} size={4} />
					</button>
					<button on:click={() => changeTabs('divisionsActiveTab', chaptersTab)} class="{divisionsActiveTab === chaptersTab ? tabActiveBorder : tabDefaultBorder} flex flex-row space-x-2 items-center" data-rybbit-event="Chapters Tab Button">
						<span>{term('chapters')}</span>
					</button>
					<button on:click={() => changeTabs('divisionsActiveTab', juzTab)} class="{divisionsActiveTab === juzTab ? tabActiveBorder : tabDefaultBorder} flex flex-row space-x-2 items-center" data-rybbit-event="Juz Tab Button">
						<span>{term('juzs')}</span>
					</button>
					<button on:click={() => changeTabs('divisionsActiveTab', hizbTab)} class="{divisionsActiveTab === hizbTab ? tabActiveBorder : tabDefaultBorder} flex flex-row space-x-2 items-center" data-rybbit-event="Hizb Tab Button">
						<span>{term('hizbs')}</span>
					</button>
				</div>

				{#if showDivisionSort}
					<button class="inline-flex p-2 rounded-full items-center border border-transparent hover:border-theme-accent bg-theme-accent/5" on:click={() => sortDivisions()} data-rybbit-event="Homepage Divisions Sort Button">
						<svelte:component this={currentSortIsAscending ? SortDescending : SortAscending} size={4} />
					</button>
					<Tooltip arrow={false} type="light" placement="top" class="z-30 w-max hidden md:block font-normal">
						{currentSortIsAscending ? 'Sort Descending' : 'Sort Ascending'}
					</Tooltip>
				{/if}
			</div>
		</div>

		<div id="quran-divisions-panel" class="mb-6 pt-2">
			<div id={divisionPanel.id} role="tabpanel" aria-labelledby={divisionPanel.labelledBy}>
				<!-- tab specific buttons shown above the cards -->
				{#if divisionsActiveTab === chaptersTab}
					<!-- chapters: continue reading + reading history buttons -->
					{#if lastReadExists}
						{@const lastReadChapter = $__lastRead.chapter}
						{@const lastReadVerse = Math.max(1, $__lastRead.verse - 1)}
						<div class="flex flex-row space-x-2 mb-2">
							<a href="/{lastReadChapter}?startVerse={lastReadVerse}" class="{continueReadingButtonClasses} truncate w-full" on:click={(event) => continueReading(event, 'Continue Chapter Button')}>
								<span class="chapter-icons mb-1 text-2xl md:text-3xl text-theme-accent">{@html `&#xE9${quranMetaData[lastReadChapter].icon};`}</span>
								<span class="truncate">
									<span class="md:hidden">Continue: {lastReadChapter}:{lastReadVerse}</span>
									<span class="hidden md:inline-block">Continue Reading: {quranMetaData[lastReadChapter].transliteration}, {lastReadChapter}:{lastReadVerse}</span>
								</span>
							</a>

							{#if $__readingHistory.length > 1}
								<button class="{continueReadingButtonClasses} w-full" on:click={() => __readingHistoryModalVisible.set(true)} data-rybbit-event="Reading History Button">
									<Clock size={5} />
									<span class="md:hidden">History</span>
									<span class="hidden md:inline-block">Reading History</span>
								</button>
							{/if}
						</div>
					{/if}
				{:else if divisionsActiveTab === juzTab}
					<!-- juz: continue reading button -->
					{#if lastReadExists}
						{@const lastReadChapter = $__lastRead.chapter}
						{@const lastReadVerse = Math.max(1, $__lastRead.verse - 1)}
						{@const lastReadJuz = $__lastRead.juz}
						<a href="/juz?id={lastReadJuz}&startKey={lastReadChapter}:{lastReadVerse}" class="{continueReadingButtonClasses} mb-2 truncate w-full" on:click={(event) => continueReading(event, 'Continue Juz Button')}>
							<span class="chapter-icons mb-1 text-2xl md:text-3xl text-theme-accent">{@html `&#xE9${quranMetaData[lastReadChapter].icon};`}</span>
							<span>
								Continue Reading: {term('juz')}
								{lastReadJuz}, {lastReadChapter}:{lastReadVerse}
							</span>
						</a>
					{/if}
				{:else if divisionsActiveTab === favoriteChaptersTab}
					<!-- favorites: edit favorites button -->
					<div class="flex flex-row space-x-2 text-sm mb-2">
						<button class="{topButtonClasses} truncate w-full min-h-[54px] md:min-h-[58px]" on:click={() => __favoriteChaptersModalVisible.set(true)}>
							<Edit2 size={4} />
							<span>{hasFavorites ? 'Manage' : 'Add Your'} Favorite {term('chapters')}</span>
						</button>
					</div>
				{:else if divisionsActiveTab === hizbTab}
					<!-- hizb: continue reading button -->
					{#if lastReadExists && $__lastRead.hizb}
						{@const lastReadChapter = $__lastRead.chapter}
						{@const lastReadVerse = Math.max(1, $__lastRead.verse - 1)}
						{@const lastReadHizb = $__lastRead.hizb}
						<a href="/hizb?id={lastReadHizb}&startKey={lastReadChapter}:{lastReadVerse}" class="{continueReadingButtonClasses} mb-2 truncate w-full" on:click={(event) => continueReading(event, 'Continue Hizb Button')}>
							<span class="chapter-icons mb-1 text-2xl md:text-3xl text-theme-accent">{@html `&#xE9${quranMetaData[lastReadChapter].icon};`}</span>
							<span>
								Continue Reading: {term('hizb')}
								{lastReadHizb}, {lastReadChapter}:{lastReadVerse}
							</span>
						</a>
					{/if}
				{/if}

				<!-- division cards (chapter, juz or hizb), all rendered from one template -->
				<div class={divisionGridClasses}>
					{#each divisionItems as item (item.key)}
						{@const isJuz = item.type === 'juz'}
						{@const isHizb = item.type === 'hizb'}
						{@const isChapter = item.type === 'chapter'}
						{@const chapterMeta = isChapter ? quranMetaData[item.id] : null}
						{@const starValue = isJuz ? item.juz.juz : isHizb ? item.hizb.hizb : item.id}
						{@const href = isJuz ? `/juz?id=${item.juz.juz}` : isHizb ? `/hizb?id=${item.hizb.hizb}` : `/${item.id}`}

						<a {href}>
							<div class="{cardInnerClasses} flex-row text-center items-center">
								<div class="flex flex-row space-x-2">
									<!-- number star -->
									<div class="flex items-center">
										<svg class="w-10 h-10 rounded-full flex items-center justify-center fill-theme-accent" viewBox="0 0 24 24">
											{@html numberStarSvgPath}
											<text x="50%" y="53%" text-anchor="middle" stroke-width="0.5px" dy=".3em" class="text stroke-theme-accent" style="font-size: 7px;">{starValue}</text>
										</svg>
									</div>

									<div class="text-left">
										{#if isJuz}
											<!-- juz name -->
											<div class="flex flex-row items-center space-x-1 justify-start truncate">
												<div>{item.juz.name}</div>
											</div>
											<!-- juz range -->
											<div class="block text-xs truncate opacity-70">{item.juz.from} - {item.juz.to}</div>
										{:else if isHizb}
											<!-- hizb number -->
											<div class="flex flex-row items-center space-x-1 justify-start truncate">
												<div>{term('hizb')} {item.hizb.hizb}</div>
											</div>
											<!-- hizb range -->
											<div class="block text-xs truncate opacity-70">{item.hizb.from} - {item.hizb.to}</div>
										{:else}
											<!-- chapter name and revelation icon -->
											<div class="flex flex-row items-center space-x-1 justify-start truncate">
												<div>{chapterMeta.transliteration}</div>
												<div><svelte:component this={chapterMeta.revelation === 1 ? Mecca : Madinah} /></div>
												<Tooltip arrow={false} type="light" placement="top" class="z-30 hidden md:block font-normal">
													{chapterMeta.revelation === 1 ? term('meccan') : term('medinan')} revelation
												</Tooltip>
											</div>
											<!-- chapter translation -->
											<div class="block text-xs truncate opacity-70">{chapterMeta.translation}</div>
											<!-- chapter verse count -->
											<div class="block text-xs opacity-70">{chapterMeta.verses} {term('verses')}</div>
										{/if}
									</div>
								</div>

								<!-- right side icon (hizb has no icon) -->
								{#if isJuz}
									<div class="juz-icons justify-items-end text-xl md:text-2xl text-theme-accent">{item.juz.icon}</div>
								{:else if isChapter}
									<div class="chapter-icons justify-items-end text-5xl text-theme-accent">{@html `&#xE9${chapterMeta.icon};`}</div>
								{/if}
							</div>
						</a>
					{/each}
				</div>
			</div>
		</div>
	</div>
</div>
