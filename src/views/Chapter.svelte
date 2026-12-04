<script>
	export let data, startVerse, endVerse;

	import PageHead from '$misc/PageHead.svelte';
	import Bismillah from '$misc/Bismillah.svelte';
	import Spinner from '$svgs/Spinner.svelte';
	import ErrorLoadingData from '$misc/ErrorLoadingData.svelte';
	import WordByWord from '$display/layouts/WordByWord.svelte';
	import Normal from '$display/layouts/Normal.svelte';
	import Continuous from '$display/layouts/Continuous.svelte';
	import SideBySide from '$display/layouts/SideBySide.svelte';
	import TranslationTransliteration from '$display/layouts/TranslationTransliteration.svelte';
	import { inview } from 'svelte-inview';
	import { parseChapterVerseURL } from '$utils/parseChapterVerseURL';
	import { fetchChapterData, fetchVerseTranslationData } from '$utils/fetchData';
	import { quranMetaData } from '$data/quranMeta';
	import { selectableDisplays } from '$data/selectableOptions';
	import { __userSettings, __currentPage, __chapterNumber, __chapterData, __displayType, __fontType, __wordTranslation, __wordTransliteration, __verseTranslations, __firstVerseOnPage } from '$utils/stores';
	import { buttonClasses } from '$data/commonClasses';
	import { goto } from '$app/navigation';
	import { term } from '$utils/terminologies';
	import { page } from '$app/stores';
	import { fade } from 'svelte/transition';

	// Max verses to load when the next set is requested
	const versesToLoad = 5;

	// Load button click options
	const loadButtonOptions = {
		rootMargin: '2000px',
		unobserveOnEnter: true
	};

	const displayComponents = {
		1: { component: WordByWord },
		2: { component: Normal },
		3: { component: Continuous },
		4: { component: Continuous },
		5: { component: SideBySide },
		// 6 is Mushaf mode which is handled differently
		7: { component: TranslationTransliteration }
	};

	// Holds the fetch promise for the current chapter's data (drives the {#await} block below)
	let chapterData;

	// Fetch verses whenever there's a change in chapter or URL parameters
	$: {
		// Update current chapter number
		__chapterNumber.set(+data.chapter);

		// Parse URL to get the range of verses to load
		[startVerse, endVerse] = parseChapterVerseURL();

		// Fetch chapter data
		chapterData = fetchChapterData({ chapter: $__chapterNumber });

		// Update the first verse on page
		__firstVerseOnPage.set(startVerse);

		// Check for store updates (page URL, display type, font type, word translation, transliteration)
		if ($page.url.href || $__displayType || $__fontType || $__wordTranslation || $__wordTransliteration) {
			// Do nothing except re-run the block
		}
	}

	$: fetchVerseTranslationData({ reRenderWhenTheseUpdates: $__verseTranslations });

	// Total verses in the current chapter (re-evaluated when the chapter changes)
	$: chapterTotalVerses = quranMetaData[$__chapterNumber].verses;

	// Layout component for the selected display type
	$: displayComponent = displayComponents[JSON.parse($__userSettings).displaySettings.displayType]?.component;

	// List of verse numbers to render (startVerse to endVerse, inclusive)
	$: verses = Array.from(Array(endVerse + 1).keys()).slice(startVerse);

	// Update the layout for the previous/next verse buttons
	$: loadPrevNextVerseButtons = `flex ${selectableDisplays[JSON.parse($__userSettings).displaySettings.displayType].continuous ? 'flex-row-reverse' : 'flex-row'} space-x-4 justify-center pt-8 pb-6`;

	// Function to load the previous verse
	function loadPreviousVerse() {
		const versesOnPage = document.getElementsByClassName('verse');
		const firstVerseOnPage = +versesOnPage[0].id.split(':')[1];
		goto(`?startVerse=${+firstVerseOnPage - 1}`, { replaceState: false });
	}

	// Function to load the next set of verses by extending the rendered range
	function loadNextVerses() {
		// The next set starts right after the last verse currently rendered
		const nextVersesStart = endVerse + 1;
		endVerse = Math.min(nextVersesStart + versesToLoad, chapterTotalVerses);
	}

	__currentPage.set('chapter');
</script>

<PageHead title={`${quranMetaData[$__chapterNumber].transliteration} (${$__chapterNumber}${$page.url.searchParams.get('startVerse') || data.verse ? ':' + startVerse : ''})`} description={`Read Chapter ${$__chapterNumber} ${quranMetaData[$__chapterNumber].transliteration} of the Quran ${startVerse ? 'starting from ' + term('verse') + ' ' + startVerse : ''}.`} />

<!-- show a spinner while the chapter data is loading, then render the chapter, or show an error if the fetch fails -->
{#await chapterData}
	<Spinner />
{:then}
	<div id="chapter-block" in:fade={{ duration: 300 }}>
		<Bismillah {startVerse} />

		<!-- continuous display types (3 and 4) need custom stylings -->
		<div id="verses-block" class={selectableDisplays[JSON.parse($__userSettings).displaySettings.displayType].customClasses}>
			<!-- when starting mid-chapter, show buttons to jump to the chapter start or load the previous verse -->
			{#if startVerse > 1}
				<div class={loadPrevNextVerseButtons}>
					<a href="/{$__chapterNumber}" class="text-sm {buttonClasses}"> Start of {term('chapter')} </a>
					<button on:click={loadPreviousVerse} class="text-sm {buttonClasses}"> Previous {term('verse')} </button>
				</div>
			{/if}

			<!-- render verses only once the chapter data is in the store (using the layout for the selected display type) -->
			{#if $__currentPage === 'chapter' && $__chapterData}
				{#each verses as verse (verse)}
					<svelte:component this={displayComponent} key={`${$__chapterNumber}:${verse}`} value={$__chapterData[`${$__chapterNumber}:${verse}`]} />
				{/each}

				<!-- "Continue Reading" loader, shown only while there are verses left in the chapter -->
				<!-- it's invisible and auto-triggers when scrolled near (inview), the button itself is only a fallback -->
				{#if endVerse < chapterTotalVerses}
					<!-- keyed by endVerse so a fresh element (and inview observer) is created after every load -->
					{#key endVerse}
						<div id="loadVersesButton" class="flex justify-center pt-6 pb-18 invisible" use:inview={loadButtonOptions} on:inview_enter={loadNextVerses}>
							<button on:click={loadNextVerses} class="text-sm {buttonClasses}"> Continue Reading </button>
						</div>
					{/key}
				{/if}
			{/if}
		</div>
	</div>
{:catch error}
	<ErrorLoadingData {error} />
{/await}
