<script>
	import WebsiteThemeSelector from '$ui/SettingsDrawer/WebsiteThemeSelector.svelte';
	import DisplayTypeSelector from '$ui/SettingsDrawer/DisplayTypeSelector.svelte';
	import WordTooltipSelector from '$ui/SettingsDrawer/WordTooltipSelector.svelte';
	import QuranFontSelector from '$ui/SettingsDrawer/QuranFontSelector.svelte';
	import WordTranslationSelector from '$ui/SettingsDrawer/WordTranslationSelector.svelte';
	import WordTransliterationSelector from '$ui/SettingsDrawer/WordTransliterationSelector.svelte';
	import VerseTranslationSelector from '$ui/SettingsDrawer/VerseTranslationSelector.svelte';
	import VerseTransliterationSelector from '$ui/SettingsDrawer/VerseTransliterationSelector.svelte';
	import VerseTafsirSelector from '$ui/SettingsDrawer/VerseTafsirSelector.svelte';
	import VerseReciterSelector from '$ui/SettingsDrawer/VerseReciterSelector.svelte';
	import VersePlayButtonSelector from '$ui/SettingsDrawer/VersePlayButtonSelector.svelte';
	import TajweedCompatibilityModeSelector from '$ui/SettingsDrawer/TajweedCompatibilityModeSelector.svelte';
	import Drawer from '$ui/FlowbiteSvelte/drawer/Drawer.svelte';
	import Range from '$ui/FlowbiteSvelte/forms/Range.svelte';
	import Tooltip from '$ui/FlowbiteSvelte/tooltip/Tooltip.svelte';
	import CloseButton from '$ui/FlowbiteSvelte/utils/CloseButton.svelte';
	import ResetSettings from '$svgs/ResetSettings.svelte';
	import Import from '$svgs/Import.svelte';
	import Export from '$svgs/Export.svelte';
	import Copy from '$svgs/Copy.svelte';

	import {
		__currentPage,
		__fontType,
		__displayType,
		__websiteTheme,
		__wordTranslation,
		__wordTransliteration,
		__wordTranslationEnabled,
		__wordTransliterationEnabled,
		__verseTranslations,
		__verseTafsir,
		__reciter,
		__userSettings,
		__wordTooltip,
		__settingsDrawerHidden,
		__wakeLockEnabled,
		__englishTerminology,
		__hideNonDuaPart,
		__playButtonsFunctionality,
		__wordMorphologyOnClick,
		__wideWesbiteLayoutEnabled,
		__signLanguageModeEnabled,
		__audioSettings,
		__tajweedCompatibilityMode,
		__tajweedFontSupport
	} from '$utils/stores';

	import { selectableDisplays, selectableFontTypes, selectableThemes, selectableWordTranslations, selectableWordTransliterations, selectableVerseTranslations, selectableReciters, selectablePlaybackSpeeds, selectableTooltipOptions, selectableFontSizes, selectableVersePlayButtonOptions, selectableTajweedCompatibilityModes } from '$data/options';

	import { updateSettings } from '$utils/updateSettings';
	import { resetSettings } from '$utils/resetSettings';
	import { disabledClasses, buttonClasses, linkClasses } from '$data/commonClasses';
	import { selectableTafsirs } from '$data/selectableTafsirs';
	import { sineIn } from 'svelte/easing';
	import { fly } from 'svelte/transition';
	import { term } from '$utils/terminologies';
	import { getTailwindBreakpoint } from '$utils/getTailwindBreakpoint';
	import { importSettings, exportSettings } from '$utils/settingsManager';
	import { showConfirm, showAlert } from '$utils/confirmationAlertHandler';
	import { checkOnlineAndAlert } from '$utils/offlineModeHandler';
	import { isAppleWebKit } from '$utils/getMushafWordFontLink';
	import { getTajweedFontSupportDetails } from '$utils/tajweedFontSupport';

	// Components mapping for individual settings ([component, check internet first (true/false)])
	const individualSettingsComponents = {
		'website-theme': [WebsiteThemeSelector, false],
		'display-type': [DisplayTypeSelector, false],
		'word-tooltip': [WordTooltipSelector, false],
		'quran-font': [QuranFontSelector, false],
		'tajweed-compatibility-mode': [TajweedCompatibilityModeSelector, false],
		'word-translation': [WordTranslationSelector, false],
		'word-transliteration': [WordTransliterationSelector, false],
		'verse-translation': [VerseTranslationSelector, false],
		'verse-transliteration': [VerseTransliterationSelector, false],
		'verse-tafsir': [VerseTafsirSelector, true],
		'verse-reciter': [VerseReciterSelector, true],
		'verse-play-button': [VersePlayButtonSelector, true]
	};

	// Transition parameters for drawer
	const transitionParamsRight = {
		x: 320,
		duration: 200,
		easing: sineIn
	};

	// CSS classes
	const settingsBlockClasses = 'space-y-2 py-6';
	const selectorClasses = 'w-32 border border-theme-accent/20 text-left rounded-3xl focus:border-theme-accent focus:ring-theme-accent focus-within:ring-2 block p-2.5 truncate text-sm';
	const settingsDescriptionClasses = 'mb-6 text-xs opacity-70';
	const toggleBtnClasses = 'relative w-14 h-7 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full after:content-[""] after:absolute after:top-0.5 after:start-[4px] after:border after:rounded-full after:h-6 after:w-6 after:transition-all bg-theme-accent/15 after:bg-theme-bg after:border-theme-bg peer-checked:bg-theme-accent';
	const rangeClasses = 'appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:rounded-full bg-theme-accent/15 [&::-webkit-slider-thumb]:!bg-theme-accent';

	let settingsDrawerOpacity = 'opacity-100';
	let settingsDrawerBackground = 'bg-theme-bg';
	let individualSettingsComponent;
	let mainSettingsScrollPos = 0;
	let showAllSettings = true;
	let showIndividualSetting = false;
	let totalVerseTransliterationsSelected = 0;
	let arabicWordSizeValue = getFontSizeIdByClass(JSON.parse($__userSettings).displaySettings.fontSizes.arabicText);
	let wordTranlationTransliterationSizeValue = getFontSizeIdByClass(JSON.parse($__userSettings).displaySettings.fontSizes.wordTranslationText);
	let verseTranlationTransliterationSizeValue = getFontSizeIdByClass(JSON.parse($__userSettings).displaySettings.fontSizes.verseTranslationText);
	let playbackSpeedValue = JSON.parse($__userSettings).audioSettings.playbackSpeed;

	// Update settings when sliders are changed
	$: updateSettings({ type: 'arabicText', value: selectableFontSizes[arabicWordSizeValue].value });
	$: updateSettings({ type: 'wordTranslationText', value: selectableFontSizes[wordTranlationTransliterationSizeValue].value });
	$: updateSettings({ type: 'verseTranslationText', value: selectableFontSizes[verseTranlationTransliterationSizeValue].value });
	$: updateSettings({ type: 'playbackSpeed', value: playbackSpeedValue });

	// Calculate maximum allowed font size based on breakpoint
	$: maxFontSizeAllowed = ['default', 'sm'].includes(getTailwindBreakpoint()) ? 9 : 12;

	// Get keys
	$: wordTransliterationKey = Object.keys(selectableWordTransliterations).find((item) => selectableWordTransliterations[item].id === $__wordTransliteration);

	// Hide settings drawer and go back to main settings on certain conditions
	$: if ($__currentPage || $__settingsDrawerHidden) goBackToMainSettings();

	// Hide the settings drawer whenever the page changes
	$: if ($__currentPage) $__settingsDrawerHidden = true;

	// What the Tajweed auto detection found for this device, shown under the compatibility mode setting.
	// Re-read when the detection result changes or the drawer opens (both passed only so Svelte tracks them).
	const tajweedFormatNames = { colrv1: 'COLRv1', otsvg: 'OT-SVG', none: 'not supported (non-Tajweed font used)' };
	$: tajweedDetection = readTajweedDetection($__tajweedFontSupport, $__settingsDrawerHidden);

	function readTajweedDetection() {
		return isAppleWebKit() ? getTajweedFontSupportDetails() : null;
	}

	// Build a Set of all transliteration resource IDs (language_id === 11115)
	const transliterationIdSet = new Set(
		Object.values(selectableVerseTranslations)
			.filter((item) => item.language_id === 11115)
			.map((item) => item.resource_id)
	);

	// Count how many selected verse translations are transliterations
	$: totalVerseTransliterationsSelected = $__verseTranslations.filter((id) => transliterationIdSet.has(id)).length;

	// Go back to main settings and restore scroll position
	function goBackToMainSettings() {
		showAllSettings = true;
		showIndividualSetting = false;

		// Scroll to last known position
		setTimeout(() => {
			const element = document.getElementById('settings-drawer');
			if (element) {
				element.scrollTop = mainSettingsScrollPos;
			}
		}, 0);
	}

	// Navigate to an individual setting component
	async function gotoIndividualSetting(type) {
		// For certain settings, check internet connection first
		if (individualSettingsComponents[type][1] === true) {
			if (!(await checkOnlineAndAlert())) return;
		}

		mainSettingsScrollPos = document.getElementById('settings-drawer').scrollTop;
		showAllSettings = false;
		showIndividualSetting = true;
		individualSettingsComponent = individualSettingsComponents[type][0];

		// Scroll to the individual setting view
		setTimeout(() => {
			try {
				document.getElementById('individual-setting').scrollIntoView();
			} catch (error) {
				console.warn(error);
				window.rybbit?.error(error);
			}
		}, 0);
	}

	// Handle mouse enter event to show font size sliders
	function onMouseEnter(selector) {
		document.querySelectorAll('.fontSizeSliders').forEach((element) => {
			element.classList.remove(`bg-theme-bg`, 'opacity-100');
			element.classList.add('opacity-0', 'pointer-events-none');
		});

		settingsDrawerOpacity = 'opacity-0';
		settingsDrawerBackground = 'bg-transparent';
		document.querySelector('.settings-backdrop').classList.add('opacityyy-10');

		const selectedElement = document.getElementById(selector);
		selectedElement.classList.remove('opacity-0', 'pointer-events-none');
		selectedElement.classList.add('opacity-100', `bg-theme-bg`, 'rounded-3xl', 'shadow-lg', 'px-2');
	}

	// Handle mouse leave event to hide font size sliders
	function onMouseLeave() {
		document.querySelectorAll('.fontSizeSliders').forEach((element) => {
			element.classList.remove(`bg-theme-bg`, 'opacity-0', 'rounded-3xl', 'shadow-lg', 'px-2', 'pointer-events-none');
			element.classList.add('opacity-100');
		});

		settingsDrawerOpacity = 'opacity-100';
		settingsDrawerBackground = 'bg-theme-bg';
		document.querySelector('.settings-backdrop').classList.remove('opacityyy-10');
	}

	function getFontSizeIdByClass(className) {
		for (const key in selectableFontSizes) {
			if (selectableFontSizes[key].value === className) {
				return Number(key);
			}
		}
		return null;
	}

	let fileInput;

	function triggerImport() {
		fileInput.click();
	}

	function handleFileChange(event) {
		const file = event.target.files[0];
		if (file) {
			showConfirm('Are you sure you want to import settings? This will overwrite your current preferences.', 'settings-drawer', () => {
				importSettings(file);
				event.target.value = ''; // reset so the same file can be chosen again
			});
		}
	}

	// copies userSettings localStorage value to clipboard
	async function copySettings() {
		const settings = localStorage.getItem('userSettings');
		try {
			await navigator.clipboard.writeText(settings);
			showAlert('Settings copied to clipboard.', 'settings-drawer');
			window.rybbit?.event('Copy Settings Button');
		} catch (error) {
			showAlert('Failed to copy settings. Please try again.', 'settings-drawer');
			console.error('Failed to copy settings:', error);
			window.rybbit?.error(error);
		}
	}
</script>

<!-- settings drawer -->
<Drawer placement="right" transitionType="fly" transitionParams={transitionParamsRight} bind:hidden={$__settingsDrawerHidden} class="w-full md:w-1/2 lg:w-[430px] md:rounded-tl-3xl md:rounded-bl-3xl pt-0 {settingsDrawerBackground}" id="settings-drawer">
	<!-- all-settings -->
	{#if showAllSettings}
		<div id="all-settings">
			<div class="flex z-30 top-0 sticky bg-theme-bg border-b-2 border-theme-accent/20 mb-4 {settingsDrawerOpacity}">
				<h5 id="drawer-label" class="inline-flex items-center my-4 text-3xl font-semibold">Settings</h5>
				<CloseButton on:click={() => ($__settingsDrawerHidden = true)} class="my-4 rounded-3xl" />
			</div>

			<!-- display-settings-block -->
			<div id="display-settings-block" class="py-5 {settingsDrawerOpacity}">
				<h3 class="block mb-2 font-medium text-xl">Display</h3>

				<div class="flex flex-col flex-wrap text-base">
					<!-- website-theme-setting -->
					<div id="website-theme-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<div class="block">Theme</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('website-theme')}>{selectableThemes[$__websiteTheme].name}</button>
						</div>
						<p class={settingsDescriptionClasses}>An assortment of website themes to please your vision.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- display-type-setting -->
					<div id="display-type-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<div class="block">Display Type</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('display-type')}>{selectableDisplays[$__displayType].displayName}</button>
						</div>
						<p class={settingsDescriptionClasses}>Different {term('verse')} layouts that you can choose from.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- word-tooltip-setting -->
					<div id="word-tooltip-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<div class="block">Word Tooltip</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('word-tooltip')}>{selectableTooltipOptions[$__wordTooltip].name}</button>
						</div>
						<p class={settingsDescriptionClasses}>Choose what is displayed when you hover a word.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- word-translation-toggle-setting -->
					<div id="word-translation-toggle-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Word Translation</span>

							<label class="inline-flex items-center cursor-pointer {$__wordTransliterationEnabled === false && disabledClasses}">
								<input type="checkbox" value="" class="sr-only peer" checked={$__wordTranslationEnabled} on:click={(event) => updateSettings({ type: 'wordTranslationEnabled', value: event.target.checked })} />
								<div class={toggleBtnClasses}></div>
							</label>
						</div>
						<p class={settingsDescriptionClasses}>Toggle the word translation which is shown below the Arabic word.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- word-transliteration-toggle-setting -->
					<div id="word-transliteration-toggle-setting" class="{settingsBlockClasses} {$__signLanguageModeEnabled && disabledClasses}">
						<div class="flex flex-row justify-between items-center">
							<span class="block">Word Transliteration</span>
							<label class="inline-flex items-center cursor-pointer {$__wordTranslationEnabled === false && disabledClasses}">
								<input type="checkbox" value="" class="sr-only peer" checked={$__wordTransliterationEnabled} on:click={(event) => updateSettings({ type: 'wordTransliterationEnabled', value: event.target.checked })} />
								<div class={toggleBtnClasses}></div>
							</label>
						</div>
						<p class={settingsDescriptionClasses}>Toggle the word transliteration which is shown below the Arabic word.</p>
					</div>

					<!-- prevent sleep toggle, only show if the browser supports it  -->
					{#if 'wakeLock' in navigator}
						<div class="border-b border-theme-accent/20"></div>

						<!-- prevent-sleep-toggle-setting -->
						<div id="prevent-sleep-toggle-setting" class={settingsBlockClasses}>
							<div class="flex flex-row justify-between items-center">
								<span class="block">Prevent Sleep</span>
								<label class="inline-flex items-center cursor-pointer">
									<input type="checkbox" value="" class="sr-only peer" checked={$__wakeLockEnabled} on:click={(event) => __wakeLockEnabled.set(event.target.checked)} data-rybbit-event="Toggle Prevent Sleep" />
									<div class={toggleBtnClasses}></div>
								</label>
							</div>
							<p class={settingsDescriptionClasses}>Enabling this option will prevent your screen from dimming or sleeping. Please note that you will need to manually enable this option for each session.</p>
						</div>
					{/if}

					<div class="border-b border-theme-accent/20"></div>

					<!-- wide-website-layout-setting -->
					<div id="wide-website-layout-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Wide Website Layout</span>
							<label class="inline-flex items-center cursor-pointer {$__wordTranslationEnabled === false && disabledClasses}">
								<input type="checkbox" value="" class="sr-only peer" checked={$__wideWesbiteLayoutEnabled} on:click={(event) => updateSettings({ type: 'wideWesbiteLayoutEnabled', value: event.target.checked })} />
								<div class={toggleBtnClasses}></div>
							</label>
						</div>
						<p class={settingsDescriptionClasses}>Enable this to use a wider layout (extra large width). Best for larger screens.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- arabic-sign-language-setting -->
					<div id="arabic-sign-language-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Arabic Sign Language</span>
							<label class="inline-flex items-center cursor-pointer {$__wordTranslationEnabled === false && disabledClasses}">
								<input type="checkbox" value="" class="sr-only peer" checked={$__signLanguageModeEnabled} on:click={(event) => updateSettings({ type: 'signLanguageModeEnabled', value: event.target.checked })} />
								<div class={toggleBtnClasses}></div>
							</label>
						</div>
						<p class={settingsDescriptionClasses}>Enable this to switch the Quran view to Arabic Sign Language mode. The Indonesian Isep Misbah Digital font will be used, and some options will be disabled.</p>
					</div>
				</div>
			</div>

			<!-- font-settings-block -->
			<div id="font-settings-block" class="py-5 border-t-2 border-theme-accent/20">
				<h3 class="block mb-2 font-medium text-xl {settingsDrawerOpacity}">Font</h3>

				<div class="flex flex-col flex-wrap text-base">
					<!-- quran-font-setting -->
					<div id="quran-font-setting" class="{settingsBlockClasses} {settingsDrawerOpacity} {$__signLanguageModeEnabled && disabledClasses}">
						<div class="flex flex-row justify-between items-center">
							<div class="block">Quran Font</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('quran-font')}>{selectableFontTypes[$__fontType].type} - {selectableFontTypes[$__fontType].font}</button>
						</div>
						<p class={settingsDescriptionClasses}>Multiple Quranic fonts to choose from depending on your mushaf or region preference.</p>
					</div>

					<!-- tajweed compatibility mode, only shown on Apple devices (iOS, iPadOS, Safari on macOS) where the Tajweed color fonts may not render correctly -->
					{#if isAppleWebKit()}
						<div class="border-b border-theme-accent/20 {settingsDrawerOpacity}"></div>

						<!-- tajweed-compatibility-mode-setting -->
						<div id="tajweed-compatibility-mode-setting" class="{settingsBlockClasses} {settingsDrawerOpacity}">
							<div class="flex flex-row justify-between items-center">
								<div class="block">Tajweed Compatibility Mode</div>
								<button class={selectorClasses} on:click={() => gotoIndividualSetting('tajweed-compatibility-mode')}>{selectableTajweedCompatibilityModes[$__tajweedCompatibilityMode]?.name}</button>
							</div>
							<p class={settingsDescriptionClasses}>
								Choose which color font format is used for Tajweed fonts. Auto detect checks what your device displays correctly.
								{#if tajweedDetection}
									<br />Auto detected for your device: {tajweedFormatNames[tajweedDetection.support] || tajweedDetection.support} ({tajweedDetection.detectedAt ? new Date(tajweedDetection.detectedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) + ', ' : ''}{tajweedDetection.osVersion})
								{/if}
							</p>
						</div>
					{/if}

					<div class="border-b border-theme-accent/20 {settingsDrawerOpacity}"></div>

					<!-- arabic-word-size-setting -->
					<div id="arabic-word-size-setting" class="fontSizeSliders {settingsBlockClasses} {$__currentPage === 'mushaf' && disabledClasses}">
						<div class="flex flex-col justify-between space-y-4">
							<span class="block">Arabic Word Size ({selectableFontSizes[arabicWordSizeValue].value.split('-')[1]})</span>
							<div class="flex flex-col space-y-2 rounded-3xl w-full" role="group" on:mouseenter={() => onMouseEnter('arabic-word-size-setting')} on:mouseleave={() => onMouseLeave()}>
								<Range min="1" max={maxFontSizeAllowed} bind:value={arabicWordSizeValue} class={rangeClasses} />
							</div>
						</div>
					</div>

					<div class="border-b border-theme-accent/20 {settingsDrawerOpacity}"></div>

					<!-- word-translation-size-setting . -->
					<div id="word-translation-size-setting" class="fontSizeSliders {settingsBlockClasses} {$__currentPage === 'mushaf' && disabledClasses}">
						<div class="flex flex-col justify-between space-y-4">
							<span class="block">
								{$__signLanguageModeEnabled ? 'Sign Language Icon Size' : 'Word Translation/Transliteration Size'}
								({selectableFontSizes[wordTranlationTransliterationSizeValue].value.split('-')[1]})
							</span>
							<div class="flex flex-col space-y-2 rounded-3xl w-full" role="group" on:mouseenter={() => onMouseEnter('word-translation-size-setting')} on:mouseleave={() => onMouseLeave()}>
								<Range min="1" max={maxFontSizeAllowed} bind:value={wordTranlationTransliterationSizeValue} class={rangeClasses} />
							</div>
						</div>
					</div>

					<div class="border-b border-theme-accent/20 {settingsDrawerOpacity}"></div>

					<!-- verse-translation-size-setting -->
					<div id="verse-translation-size-setting" class="fontSizeSliders {settingsBlockClasses} {$__currentPage === 'mushaf' && disabledClasses}">
						<div class="flex flex-col justify-between space-y-4">
							<span class="block">{term('verse')} Translation/Transliteration Size ({selectableFontSizes[verseTranlationTransliterationSizeValue].value.split('-')[1]})</span>
							<div class="flex flex-col space-y-2 rounded-3xl w-full" role="group" on:mouseenter={() => onMouseEnter('verse-translation-size-setting')} on:mouseleave={() => onMouseLeave()}>
								<Range min="1" max={maxFontSizeAllowed} bind:value={verseTranlationTransliterationSizeValue} class={rangeClasses} />
							</div>
						</div>
					</div>
				</div>
			</div>

			<!-- translation-settings-block -->
			<div id="translation-settings-block" class="py-5 border-t-2 border-theme-accent/20 {settingsDrawerOpacity}">
				<h3 class="block mb-2 font-medium text-xl">Translation, Transliteration & {term('tafsir')}</h3>

				<div class="flex flex-col flex-wrap text-base">
					<!-- word-translation-setting -->
					<div id="word-translation-setting" class="{settingsBlockClasses} {$__signLanguageModeEnabled && disabledClasses}">
						<div class="flex flex-row justify-between items-center">
							<div class="block">Word Translation</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('word-translation')}>{selectableWordTranslations[$__wordTranslation].language}</button>
						</div>
						<p class={settingsDescriptionClasses}>Word translation which will be displaced under the Arabic word text.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- word-transliteration-setting -->
					<div id="word-transliteration-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<div class="block">Word Transliteration</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('word-transliteration')}>{selectableWordTransliterations[wordTransliterationKey].language}</button>
						</div>
						<p class={settingsDescriptionClasses}>Word transliteration of various types.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- verse-translation-setting -->
					<div id="verse-translation-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<div class="block">{term('verse')} Translation</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('verse-translation')}>{$__verseTranslations.length - totalVerseTransliterationsSelected} selected</button>
						</div>
						<p class={settingsDescriptionClasses}>{term('verse')} translations from multiple authors and languages.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- verse-transliteration-setting -->
					<div id="verse-transliteration-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<div class="block">{term('verse')} Transliteration</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('verse-transliteration')}>{totalVerseTransliterationsSelected} selected</button>
						</div>
						<p class={settingsDescriptionClasses}>{term('verse')} transliteration of various types.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- tafsir-setting -->
					<div id="tafsir-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<div class="block">{term('tafsir')}</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('verse-tafsir')}>{selectableTafsirs[$__verseTafsir].name}</button>
						</div>
						<p class={settingsDescriptionClasses}>{term('verse')} {term('tafsir')} from multiple authors and languages.</p>
					</div>
				</div>
			</div>

			<!-- audio-settings-block -->
			<div id="audio-settings-block" class="py-5 border-t-2 border-theme-accent/20 {settingsDrawerOpacity}">
				<h3 class="block mb-2 font-medium text-xl">Audio</h3>

				<div class="flex flex-col flex-wrap text-base">
					<!-- verse-reciter-setting -->
					<div id="verse-reciter-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<div class="block">{term('verse')} Reciter</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('verse-reciter')}>{selectableReciters[$__reciter].reciter}</button>
						</div>
						<p class={settingsDescriptionClasses}>The reciter's voice that will play when you choose to listen to a {term('verse')}.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- playback-speed-setting -->
					<div id="playback-speed-setting" class={settingsBlockClasses}>
						<div class="flex flex-col justify-between space-y-4">
							<span class="block">Playback Speed (x{selectablePlaybackSpeeds[playbackSpeedValue].speed})</span>
							<div class="flex flex-col space-y-2 rounded-3xl w-full" role="group">
								<Range min="1" max={Object.keys(selectablePlaybackSpeeds).length} bind:value={playbackSpeedValue} class={rangeClasses} />
							</div>
						</div>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- verse-play-button-setting -->
					<div id="verse-play-button-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<div class="block">{term('verse')} Play Button</div>
							<button class={selectorClasses} on:click={() => gotoIndividualSetting('verse-play-button')}>{selectableVersePlayButtonOptions[$__playButtonsFunctionality.verse].name}</button>
						</div>
						<p class={settingsDescriptionClasses}>Select what happens when you click on the play button for a {term('verse')}.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- wbw-autoscroll-setting -->
					<div id="wbw-autoscroll-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Auto-Scroll to Highlighted Words</span>
							<label class="inline-flex items-center cursor-pointer">
								<input type="checkbox" class="sr-only peer" bind:checked={$__audioSettings.wbwAutoScrollEnabled} on:change={() => updateSettings({ type: 'audioSettings', value: $__audioSettings })} data-rybbit-event="Toggle WBW Auto Scroll" />
								<div class={toggleBtnClasses}></div>
							</label>
						</div>
						<p class={settingsDescriptionClasses}>Automatically scroll to the highlighted words while listening to the recitation. This option only works with reciters that support word by word highlighting.</p>
					</div>
				</div>
			</div>

			<!-- miscellaneous-settings-block -->
			<div id="miscellaneous-settings-block" class="py-5 border-t-2 border-theme-accent/20 {settingsDrawerOpacity}">
				<h3 class="block mb-2 font-medium text-xl">Miscellaneous</h3>

				<div class="flex flex-col flex-wrap text-base">
					<!-- verse-reciter-setting -->
					<div id="verse-reciter-setting" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">English Terminologies</span>
							<label class="inline-flex items-center cursor-pointer">
								<input type="checkbox" value="" class="sr-only peer" checked={$__englishTerminology} on:click={(event) => updateSettings({ type: 'englishTerminology', value: event.target.checked })} data-rybbit-event="Toggle English Terminology" />
								<div class={toggleBtnClasses}></div>
							</label>
						</div>
						<p class={settingsDescriptionClasses}>Switch between the English and Arabic terminologies used on the website.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- non-dua-part-toggle -->
					<div id="non-dua-part-toggle" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Hide Non-{term('supplications')} Words</span>
							<label class="inline-flex items-center cursor-pointer">
								<input type="checkbox" value="" class="sr-only peer" checked={$__hideNonDuaPart} on:click={(event) => updateSettings({ type: 'hideNonDuaPart', value: event.target.checked })} data-rybbit-event="Toggle Non-Dua Words" />
								<div class={toggleBtnClasses}></div>
							</label>
						</div>
						<p class={settingsDescriptionClasses}>Show/hide the non-{term('supplications')} words in the {term('supplications')} page.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- show-morphology-on-word-click-toggle -->
					<div id="show-morphology-on-word-click" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Word Morphology On Click</span>
							<label class="inline-flex items-center cursor-pointer">
								<input type="checkbox" value="" class="sr-only peer" checked={$__wordMorphologyOnClick} on:click={(event) => updateSettings({ type: 'wordMorphologyOnClick', value: event.target.checked })} data-rybbit-event="Toggle Morphology On Click" />
								<div class={toggleBtnClasses}></div>
							</label>
						</div>
						<p class={settingsDescriptionClasses}>Show morphology on word click, instead of playing audio.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- analytics-opt-out-toggle -->
					<div id="analytics-opt-out" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Disable Usage Insights</span>
							<label class="inline-flex items-center cursor-pointer">
								<!-- checked = opted out, so the disabled flag matches the checkbox directly -->
								<input type="checkbox" value="" class="sr-only peer" checked={typeof localStorage !== 'undefined' && localStorage.getItem('disable-rybbit') === 'true'} on:click={(event) => updateSettings({ type: 'analyticsOptOut', value: event.target.checked })} />
								<div class={toggleBtnClasses}></div>
							</label>
						</div>
						<p class={settingsDescriptionClasses}>Opt out of anonymous usage insights. The page reloads when this is changed. See our <a href="/privacy" class={linkClasses}>Privacy Policy</a> for more info.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- import-export-settings -->
					<div id="import-export-settings" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Backup & Restore</span>

							<div class="flex flex-row space-x-2">
								<button class="text-sm space-x-2 {buttonClasses}" on:click={exportSettings}>
									<Export />
									<span>Backup</span>
								</button>
								<Tooltip arrow={false} type="light" placement="top" class="z-30 hidden md:block font-normal">Backup</Tooltip>

								<button class="text-sm space-x-2 {buttonClasses}" on:click={triggerImport}>
									<Import />
									<span>Restore</span>
								</button>
								<Tooltip arrow={false} type="light" placement="top" class="z-30 hidden md:block font-normal">Restore</Tooltip>
								<input type="file" bind:this={fileInput} on:change={handleFileChange} style="display: none;" />
							</div>
						</div>
						<p class={settingsDescriptionClasses}>Keep your settings safe. Export a copy now or import one to restore your preferences.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- copy-settings -->
					<div id="copy-settings" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Copy Settings</span>

							<button class="text-sm space-x-2 {buttonClasses}" on:click={copySettings}>
								<Copy />
								<span>Copy</span>
							</button>
							<Tooltip arrow={false} type="light" placement="top" class="z-30 hidden md:block font-normal">Copy</Tooltip>
						</div>
						<p class={settingsDescriptionClasses}>Copy your settings as JSON to the clipboard.</p>
					</div>

					<div class="border-b border-theme-accent/20"></div>

					<!-- reset-setting-button -->
					<div id="reset-setting-button" class={settingsBlockClasses}>
						<div class="flex flex-row justify-between items-center">
							<span class="block">Reset Settings</span>
							<button class="text-sm space-x-2 {buttonClasses}" on:click={() => showConfirm('This action will permanently erase all locally stored data for this website, including settings, bookmarks, notes, offline files, and cache. This cannot be undone.', 'settings-drawer', () => resetSettings())}>
								<ResetSettings />
								<span>Reset</span>
							</button>
							<Tooltip arrow={false} type="light" placement="top" class="z-30 hidden md:block font-normal">Reset</Tooltip>
						</div>
						<p class={settingsDescriptionClasses}>Resets the website to a clean state by removing all saved settings, bookmarks, notes, offline data, and cached files from this device.</p>
					</div>
				</div>
			</div>

			<!-- website build version & timestamp -->
			<div class="flex flex-col justify-center border-t border-theme-accent/20 py-6 space-y-4 text-center {settingsDrawerOpacity}">
				<!-- svelte-ignore missing-declaration -->
				<a class="{linkClasses} text-xs" target="_blank" href="https://github.com/marwan/quranwbw/commit/{__APP_VERSION__.split(' ')[0]}">Build {__APP_VERSION__}</a>
			</div>
		</div>
	{/if}

	<!-- individual-setting -->
	{#if showIndividualSetting}
		<div id="individual-setting" transition:fly={{ duration: 150, x: 0, easing: sineIn }}>
			<div class="flex z-30 top-0 sticky bg-theme-bg border-b-2 border-theme-accent/20 mb-4">
				<button id="drawer-label" class="inline-flex items-center my-4 text-3xl font-semibold" on:click={() => goBackToMainSettings()}>⟵ Back</button>
				<CloseButton on:click={() => ($__settingsDrawerHidden = true)} class="my-4 rounded-3xl" />
			</div>

			<svelte:component this={individualSettingsComponent} />
		</div>
	{/if}
</Drawer>
