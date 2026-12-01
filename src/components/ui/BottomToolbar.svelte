<script>
	import EyeFilled from '$svgs/EyeFilled.svelte';
	import Maximize from '$svgs/Maximize.svelte';
	import SettingsFilled from '$svgs/SettingsFilled.svelte';
	import PlaySolid from '$svgs/PlaySolid.svelte';
	import PauseSolid from '$svgs/PauseSolid.svelte';
	import ChevronLeft from '$svgs/ChevronLeft.svelte';
	import ChevronRight from '$svgs/ChevronRight.svelte';
	import Tooltip from '$ui/FlowbiteSvelte/tooltip/Tooltip.svelte';
	import DisplayTypeSelector from '$ui/SettingsDrawer/DisplayTypeSelector.svelte';
	import { __currentPage, __bottomToolbarVisible, __settingsSelectorModal, __settingsDrawerHidden, __audioSettings, __fullVersesDisplayKeys, __chapterNumber, __pageNumber } from '$utils/stores';
	import { playButtonHandler, setVersesToPlay, resetAudioSettings } from '$utils/audioController';
	import { checkOnlineAndAlert } from '$utils/offlineModeHandler';
	import { toggleMushafMinimalMode } from '$utils/toggleMushafMinimalMode';
	import { disabledClasses } from '$data/commonClasses';
	import { term } from '$utils/terminologies';
	import { page } from '$app/stores';

	$: toolbarOuterClasses = `print:hidden ${['home', 'chapter', 'juz', 'hizb', 'mushaf'].includes($__currentPage) ? 'block' : 'hidden'}`;
	$: toolbarInnerClasses = `fixed z-20 w-full h-16 max-w-xs md:max-w-lg shadow-md -translate-x-1/2 rounded-full bottom-4 left-1/2 border border-theme-accent/20 bg-theme-bg ${$__bottomToolbarVisible ? 'block' : 'hidden'}`;

	// Navigation button data (href, tooltip/screen-reader text, disabled state) for the left and right buttons
	let leftNav = {};
	let rightNav = {};

	$: {
		const id = Number($page.url.searchParams.get('id')) || 1;

		// Chapter navigation (left = previous, right = next)
		if ($__currentPage === 'chapter') {
			leftNav = { href: $__chapterNumber - 1, text: `Previous ${term('chapter')}`, disabled: $__chapterNumber === 1 };
			rightNav = { href: $__chapterNumber + 1, text: `Next ${term('chapter')}`, disabled: $__chapterNumber === 114 };
		}

		// Mushaf navigation (right to left, so left = next page, right = previous page)
		else if ($__currentPage === 'mushaf') {
			leftNav = { href: `page?id=${$__pageNumber + 1}`, text: 'Next Page', disabled: $__pageNumber === 604 };
			rightNav = { href: `page?id=${$__pageNumber - 1}`, text: 'Previous Page', disabled: $__pageNumber === 1 };
		}

		// Juz navigation (left = previous, right = next)
		else if ($__currentPage === 'juz') {
			leftNav = { href: `juz?id=${id - 1}`, text: `Previous ${term('juz')}`, disabled: id === 1 };
			rightNav = { href: `juz?id=${id + 1}`, text: `Next ${term('juz')}`, disabled: id === 30 };
		}

		// Hizb navigation (left = previous, right = next)
		else if ($__currentPage === 'hizb') {
			leftNav = { href: `hizb?id=${id - 1}`, text: `Previous ${term('hizb')}`, disabled: id === 1 };
			rightNav = { href: `hizb?id=${id + 1}`, text: `Next ${term('hizb')}`, disabled: id === 60 };
		}
	}

	// Toggle audio playback: stop if playing, or start from the first verse on the page
	async function audioHandler() {
		if (!(await checkOnlineAndAlert())) return;

		if ($__audioSettings.isPlaying) {
			resetAudioSettings({ location: 'end' });
		} else {
			// For juz/hizb pages, restrict playback to verses within that section
			if (['juz', 'hizb'].includes($__currentPage)) {
				setVersesToPlay({ verses: $__fullVersesDisplayKeys.split(',') });
			}
			// For all other pages, play every verse visible on the page
			else {
				setVersesToPlay({ allVersesOnPage: true });
			}

			// Begin playback from the first verse (verse or word mode, per user settings)
			playButtonHandler(window.versesToPlayArray[0]);
		}
	}
</script>

{#if $__currentPage !== 'home'}
	<div id="bottom-toolbar" class={toolbarOuterClasses}>
		<div class={toolbarInnerClasses}>
			<div class="grid h-full max-w-lg grid-cols-5 mx-auto">
				<!-- previous chapter / next page -->
				<a href="/{leftNav.href}" class="inline-flex flex-col items-center justify-center px-5 rounded-s-full group hover:bg-theme-accent/5 {leftNav.disabled ? disabledClasses : 'opacity-100'}">
					<ChevronLeft size={7} />
					<span class="sr-only">{leftNav.text}</span>
				</a>
				<!-- no triggeredBy: Tooltip attaches to the element right before it, so keep it directly after its trigger -->
				<Tooltip arrow={false} type="light" class="w-max hidden md:block font-normal">{leftNav.text}</Tooltip>

				<!-- display type button -->
				<button id="changeDisplayButton" type="button" title="Display Type" class="inline-flex flex-col items-center justify-center px-5 relative inline-flex items-center group hover:bg-theme-accent/5" on:click={() => __settingsSelectorModal.set({ component: DisplayTypeSelector, visible: true, title: 'Display Type' })} data-rybbit-event="Toolbar Display Change Button">
					<EyeFilled size={5} />
					<span class="sr-only">Display Type</span>
				</button>
				<Tooltip triggeredBy="#changeDisplayButton" arrow={false} type="light" class="hidden md:block font-normal">Display Type</Tooltip>

				<!-- play/pause button -->
				<div class="flex items-center justify-center">
					<button type="button" title={$__audioSettings.isPlaying ? 'Pause' : 'Play'} on:click={() => audioHandler()} class="inline-flex flex-col items-center justify-center w-12 h-12 rounded-full group focus:border-theme-accent focus:ring-theme-accent bg-theme-accent/15" data-rybbit-event="Toolbar Play Button">
						<span><svelte:component this={$__audioSettings.isPlaying ? PauseSolid : PlaySolid} size={5} /></span>
						<span class="sr-only">{$__audioSettings.isPlaying ? 'Pause' : 'Play'}</span>

						<!-- show badge when a verse is playing -->
						{#if $__audioSettings.isPlaying && $__audioSettings.audioType === 'verse'}
							<div class="absolute inline-flex items-center justify-center z-30 text-xs px-2 rounded-3xl -top-3 border bg-theme-bg border-theme-accent/20">{$__audioSettings.playingKey}</div>
						{/if}
					</button>
				</div>
				<Tooltip arrow={false} type="light" class="hidden md:block font-normal">{$__audioSettings.isPlaying ? 'Pause' : 'Play'}</Tooltip>

				<!-- minimal mode button on mushaf pages, settings button everywhere else -->
				{#if $__currentPage === 'mushaf'}
					<button id="mushafMinimalModeButton" type="button" title="Minimal Mode" class="inline-flex flex-col items-center justify-center px-5 group hover:bg-theme-accent/5" on:click={toggleMushafMinimalMode}>
						<Maximize />
						<span class="sr-only">Minimal Mode</span>
					</button>
					<Tooltip triggeredBy="#mushafMinimalModeButton" arrow={false} type="light" class="hidden md:block font-normal">Minimal Mode</Tooltip>
				{:else}
					<button type="button" title="Settings" on:click={() => ($__settingsDrawerHidden = false)} class="inline-flex flex-col items-center justify-center px-5 group hover:bg-theme-accent/5" data-rybbit-event="Toolbar Settings Button">
						<SettingsFilled size={5} />
						<span class="sr-only">Settings</span>
					</button>
					<Tooltip arrow={false} type="light" class="hidden md:block font-normal">Settings</Tooltip>
				{/if}

				<!-- next chapter / previous page -->
				<a href="/{rightNav.href}" class="inline-flex flex-col items-center justify-center px-5 rounded-e-full group hover:bg-theme-accent/5 {rightNav.disabled ? disabledClasses : 'opacity-100'}">
					<ChevronRight size={7} />
					<span class="sr-only">{rightNav.text}</span>
				</a>
				<Tooltip arrow={false} type="light" class="w-max hidden md:block font-normal">{rightNav.text}</Tooltip>
			</div>
		</div>
	</div>
{/if}
