<script>
	export let cardGridClasses;
	export let cardInnerClasses;

	import Portal from 'svelte-portal';
	import Notes from '$svgs/Notes.svelte';
	import DotsHorizontal from '$svgs/DotsHorizontal.svelte';
	import Trash from '$svgs/Trash.svelte';
	import EditIcon from '$svgs/Edit.svelte';
	import Dropdown from '$ui/FlowbiteSvelte/dropdown/Dropdown.svelte';
	import DropdownItem from '$ui/FlowbiteSvelte/dropdown/DropdownItem.svelte';
	import ScrollableFadeContainer from '$display/ScrollableFadeContainer.svelte';
	import { __userNotes, __verseKey, __notesModalVisible } from '$utils/stores';
	import { quranMetaData } from '$data/quranMeta';
	import { updateSettings } from '$utils/updateSettings';
	import { showConfirm } from '$utils/confirmationAlertHandler';
	import { dropdownItemClasses } from '$data/commonClasses';

	// Max width for the truncated text inside each card
	const maxTextLength = 'max-w-[30vw] md:max-w-[115px]';

	// Per-note dropdown state, keyed by verse (e.g. { '2:255': true })
	let dropdownStates = {};

	// Per-note menu button elements, keyed by verse (needed so the dropdown only mounts after its trigger exists)
	let buttonElements = {};

	$: hasNotes = Object.keys($__userNotes).length > 0;
	$: noteEntries = Object.entries($__userNotes);

	// Close all open dropdowns when the container scrolls
	function handleScroll() {
		dropdownStates = {};
	}

	// Toggles the dropdown for a single note
	function toggleDropdown(verse) {
		dropdownStates[verse] = !dropdownStates[verse];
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

	// Prevents the card link from being followed while the dropdown is open
	function handleCardClick(event, verse) {
		if (dropdownStates[verse]) {
			event.preventDefault();
		}
	}
</script>

<ScrollableFadeContainer containerId="note-cards" onScrollAction={handleScroll}>
	{#if !hasNotes}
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
					<!-- Parse the verse reference (chapter:verse) and get the chapter metadata -->
					{@const verseParts = verse.split(':').map(Number)}
					{@const chapter = verseParts[0]}
					{@const verseNumber = verseParts[1]}
					{@const chapterMeta = quranMetaData[chapter]}
					{@const menuButtonId = `note-menu-${verse.replace(':', '-')}`}

					<div class="relative note-menu-container {cardInnerClasses} !p-0 overflow-visible {dropdownStates[verse] ? '!border-transparent' : ''}" role="article" aria-label="Note for {chapterMeta.transliteration} verse {verseNumber}">
						<a href="{chapter}?startVerse={verseNumber}" class="!justify-start flex flex-col w-full p-5 {dropdownStates[verse] ? 'pointer-events-none' : ''}" aria-label="Go to {chapterMeta.transliteration} verse {verseNumber}" on:click={(event) => handleCardClick(event, verse)}>
							<div class="text-sm truncate {maxTextLength}">
								{chapterMeta.transliteration} ({verse})
							</div>

							<span class="text-xs truncate opacity-70 mt-2 {maxTextLength}">
								{note.note}
							</span>
						</a>

						<!-- Options menu button -->
						<button id={menuButtonId} bind:this={buttonElements[verse]} on:click|stopPropagation={() => toggleDropdown(verse)} class="absolute top-2 right-2 p-1 rounded-full hover:bg-theme-accent/5 opacity-70 hover:opacity-100 transition-opacity z-10" aria-label={dropdownStates[verse] ? 'Close menu' : 'Open options menu'} aria-expanded={!!dropdownStates[verse]} aria-haspopup="true">
							<DotsHorizontal size={5} />
						</button>
					</div>

					<!-- Dropdown is only mounted once its trigger button exists -->
					{#if buttonElements[verse]}
						<Portal target="body">
							<Dropdown bind:open={dropdownStates[verse]} triggeredBy="#{menuButtonId}" strategy="fixed" containerClass={`divide-y z-[1000] shadow-md border border-theme-accent/20`} class="px-2 my-2 w-max text-left font-sans direction-ltr">
								<DropdownItem class={dropdownItemClasses} on:click={(event) => handleEditNote(event, verse)}>
									<EditIcon size={4} aria-hidden="true" />
									<span>Edit</span>
								</DropdownItem>

								<DropdownItem class={dropdownItemClasses} on:click={(event) => handleDeleteNote(event, verse)}>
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
