/* eslint-disable no-case-declarations */
import { get } from 'svelte/store';
import {
	__currentPage,
	__userSettings,
	__fontType,
	__displayType,
	__websiteTheme,
	__wordTranslation,
	__wordTransliteration,
	__verseTranslations,
	__verseTafsir,
	__wordTranslationEnabled,
	__wordTransliterationEnabled,
	__reciter,
	__translationReciter,
	__playbackSpeed,
	__audioSettings,
	__lastRead,
	__wordTooltip,
	__userBookmarks,
	__userFavoriteChapters,
	__wakeLockEnabled,
	__userNotes,
	__quizCorrectAnswers,
	__quizWrongAnswers,
	__englishTerminology,
	__hideNonDuaPart,
	__playButtonsFunctionality,
	__wordMorphologyOnClick,
	__wideWesbiteLayoutEnabled,
	__signLanguageModeEnabled,
	__offlineModeSettings,
	__homepageLayoutPreferences,
	__readingHistory,
	__tajweedCompatibilityMode
} from '$utils/stores';
import { fetchChapterData, fetchVerseTranslationData } from '$utils/fetchData';
import { queueReadingHistoryUpdate, removeReadingHistoryEntry } from '$utils/readingHistoryHandler';
import { isReaderPage } from '$utils/isReaderPage';

// function to update website settings
export function updateSettings(props) {
	// get the settings from localStorage
	const userSettings = JSON.parse(localStorage.getItem('userSettings'));
	let trackEvent = false;
	// let uploadSettings = false;

	switch (props.type) {
		// for chapter number
		case 'chapter':
			userSettings.chapter = props.value;
			break;

		// for font types
		case 'fontType':
			__fontType.set(props.value);
			if (props.preventStoreUpdate) return;
			userSettings.displaySettings.fontType = props.value;
			trackEvent = true;

			// Toggle in offline mode settings
			toggleDownloadedDataSetting(userSettings.offlineModeSettings, 'fontTypes', props.value);

			break;

		// for display types
		case 'displayType':
			__displayType.set(props.value);
			if (props.preventStoreUpdate) return;
			userSettings.displaySettings.displayType = props.value;
			if (!props.skipTrackEvent) trackEvent = true;
			break;

		// for word tooltip
		case 'wordTooltip':
			__wordTooltip.set(props.value);
			userSettings.displaySettings.wordTooltip = props.value;
			trackEvent = true;
			break;

		// for terminologies language
		case 'englishTerminology':
			__englishTerminology.set(props.value);
			userSettings.displaySettings.englishTerminology = props.value;
			trackEvent = true;
			location.reload();
			break;

		// for website theme
		case 'websiteTheme':
			__websiteTheme.set(props.value);
			userSettings.displaySettings.websiteTheme = props.value;
			trackEvent = true;
			location.reload();
			break;

		// for word translation view
		case 'wordTranslationEnabled':
			__wordTranslationEnabled.set(props.value);
			userSettings.displaySettings.wordTranslationEnabled = props.value;
			break;

		// for word transliteration view
		case 'wordTransliterationEnabled':
			__wordTransliterationEnabled.set(props.value);
			userSettings.displaySettings.wordTransliterationEnabled = props.value;
			break;

		// for word translation
		case 'wordTranslation':
			__wordTranslation.set(props.value);
			userSettings.translations.word = props.value;
			trackEvent = true;

			// Toggle in offline mode settings
			toggleDownloadedDataSetting(userSettings.offlineModeSettings, 'wordTranslations', props.value);

			break;

		// for word transliteration
		case 'wordTransliteration':
			__wordTransliteration.set(props.value);
			userSettings.transliteration.word = props.value;
			trackEvent = true;

			// Toggle in offline mode settings
			toggleDownloadedDataSetting(userSettings.offlineModeSettings, 'wordTransliterations', props.value);

			break;

		// for verse translations
		case 'verseTranslation':
			let verseTranslations = userSettings.translations.verse_v1;

			// if the translation already exists, then remove it, else add it
			verseTranslations.includes(props.value) ? (verseTranslations = verseTranslations.filter((x) => x !== props.value)) : verseTranslations.push(props.value);

			// update the verse translations
			userSettings.translations.verse_v1 = verseTranslations;
			__verseTranslations.set(verseTranslations);

			// Toggle in offline mode settings
			toggleDownloadedDataSetting(userSettings.offlineModeSettings, 'verseTranslations', props.value);

			break;

		// for verse tafsir
		case 'verseTafsir':
			__verseTafsir.set(props.value);
			userSettings.translations.tafsir = props.value;
			trackEvent = true;
			break;

		// for verse reciter
		case 'reciter':
			__reciter.set(props.value);
			userSettings.audioSettings.reciter = props.value;
			trackEvent = true;
			break;

		// for translation reciter
		case 'translationReciter':
			__translationReciter.set(props.value);
			userSettings.audioSettings.translationReciter = props.value;
			trackEvent = true;
			break;

		// for playback speed
		case 'playbackSpeed':
			__playbackSpeed.set(props.value);
			userSettings.audioSettings.playbackSpeed = props.value;
			break;

		// for audio settings
		case 'audioSettings':
			__audioSettings.set(props.value);
			userSettings.audioSettings = props.value;
			break;

		case 'userBookmarks':
			const key = props.key;
			let userBookmarks = userSettings['userBookmarks'];

			// if override key was set, then just set the value key in localStorage
			if (props.override) {
				userSettings.userBookmarks = key;
			}

			// else just set what was provided as key invidually post validation
			else {
				// for old imports, only push if bookmark doesn't exist
				if (props.oldCheck) {
					if (!userBookmarks.includes(key)) userBookmarks.push(key);
				}

				// for existing bookmarks...
				// if the bookmark (key) already exists, then remove it, else add it
				else userBookmarks.includes(key) ? (userBookmarks = userBookmarks.filter((x) => x !== key)) : userBookmarks.push(key);

				// update the bookmarks
				userSettings.userBookmarks = userBookmarks;
			}

			__userBookmarks.set(userBookmarks);
			break;

		case 'userFavoriteChapters':
			const chapterKey = props.key;
			let userFavoriteChapters = userSettings['userFavoriteChapters'];

			if (props.override) {
				// Directly replace the entire favorites list (e.g. on initial load or bulk update)
				userSettings.userFavoriteChapters = chapterKey;
				userFavoriteChapters = chapterKey;
			} else {
				// Toggle: remove the chapter if already favorited, add it if not
				if (userFavoriteChapters.includes(chapterKey)) {
					userFavoriteChapters = userFavoriteChapters.filter((x) => x !== chapterKey);
					window.rybbit?.event('Remove Chapter From Favorites');
				} else {
					userFavoriteChapters.push(chapterKey);
					window.rybbit?.event('Add Chapter To Favorites');
				}
				userSettings.userFavoriteChapters = userFavoriteChapters;
			}

			__userFavoriteChapters.set(userFavoriteChapters);
			break;

		case 'userNotes':
			const value = props.value;
			const notes_key = props.key;
			const isWhitespaceString = (str) => !str.replace(/\s/g, '').length;
			let userNotes = userSettings['userNotes'];

			// if override key was set, then just set the value key in localStorage
			if (props.override) {
				userSettings.userNotes = notes_key;
			}

			// else just set what was provided as key invidually post validation
			else {
				// we only save the note if it's not just only whitespace
				if (!isWhitespaceString(value)) {
					userNotes[notes_key] = {
						note: value,
						modified_at: new Date().toISOString()
					};
				} else if (value.length === 0) {
					if (Object.prototype.hasOwnProperty.call(userNotes, notes_key)) delete userNotes[notes_key];
				}

				// update the notes
				userSettings.userNotes = userNotes;
			}

			__userNotes.set(userNotes);
			break;

		// Update last read position and reading history when on a reader page
		case 'lastRead':
			if (isReaderPage(get(__currentPage))) {
				const data = props.value;
				data['currentPage'] = get(__currentPage);

				// lastRead updates immediately
				__lastRead.set(data);
				userSettings.lastRead = props.value;

				// History is debounced and saved after the position is stable
				queueReadingHistoryUpdate({
					data,
					getHistory: () => get(__readingHistory),
					onCommit: (history) => {
						// Re-read settings, since they may have changed during the delay
						const settings = JSON.parse(localStorage.getItem('userSettings'));
						settings.readingHistory = history;
						localStorage.setItem('userSettings', JSON.stringify(settings));
						__userSettings.set(JSON.stringify(settings));
						__readingHistory.set(history);
					}
				});
			}
			break;

		// Remove an entry from the reading history
		case 'removeReadingHistoryEntry': {
			const history = removeReadingHistoryEntry({ history: get(__readingHistory), entryId: props.value });
			userSettings.readingHistory = history;
			__readingHistory.set(history);
			break;
		}

		// for toggling wakeLock
		case 'wakeLockEnabled':
			__wakeLockEnabled.set(props.value);
			userSettings.displaySettings.wakeLockEnabled = props.value;
			break;

		// for toggling non-dua words
		case 'hideNonDuaPart':
			__hideNonDuaPart.set(props.value);
			userSettings.displaySettings.hideNonDuaPart = props.value;
			break;

		// for quiz correct answers
		case 'quizCorrectAnswers':
			__quizCorrectAnswers.set(props.value);
			userSettings.quiz.correctAnswers = props.value;
			break;

		// for quiz wrong answers
		case 'quizWrongAnswers':
			__quizWrongAnswers.set(props.value);
			userSettings.quiz.wrongAnswers = props.value;
			break;

		// for verse play button
		case 'versePlayButton':
			__playButtonsFunctionality.set({
				verse: props.value,
				toolbar: 1
			});
			userSettings.audioSettings.versePlayButton = props.value;
			break;

		// for toggling word morphology on click
		case 'wordMorphologyOnClick':
			__wordMorphologyOnClick.set(props.value);
			userSettings.displaySettings.wordMorphologyOnClick = props.value;
			break;

		// for toggling website wide layout
		case 'wideWesbiteLayoutEnabled':
			__wideWesbiteLayoutEnabled.set(props.value);
			userSettings.displaySettings.wideWesbiteLayoutEnabled = props.value;
			break;

		// for toggling sign language mode
		case 'signLanguageModeEnabled':
			__signLanguageModeEnabled.set(props.value);
			userSettings.displaySettings.signLanguageModeEnabled = props.value;
			break;

		// for the iOS Tajweed compatibility mode
		case 'tajweedCompatibilityMode':
			__tajweedCompatibilityMode.set(props.value);
			userSettings.displaySettings.tajweedCompatibilityMode = props.value;
			trackEvent = true;
			break;

		// for offline mode settings
		case 'offlineModeSettings':
			__offlineModeSettings.set(props.value);
			userSettings.offlineModeSettings = props.value;
			break;

		// for homepage layout preferences
		case 'homepageLayoutPreferences':
			__homepageLayoutPreferences.set(props.value);
			userSettings.displaySettings.homepageLayoutPreferences = props.value;
			break;

		// for toggling analytics (opt-out)
		case 'analyticsOptOut':
			// when checked, set the flag to disable analytics
			if (props.value) localStorage.setItem('disable-rybbit', 'true');
			// when unchecked, remove the flag so analytics loads again
			else localStorage.removeItem('disable-rybbit');

			// reload so the script is loaded or skipped accordingly
			location.reload();
			break;

		// Increase/decrease font sizes by swapping the Tailwind font size class on all
		// matching elements and persisting the new size to userSettings.
		// Elements use a `data-fontSize` attribute to track their current size class,
		// avoiding the need to guess which class to remove before adding the new one.
		case 'arabicText': // Arabic words
		case 'wordTranslationText': // word translations & transliterations
		case 'verseTranslationText': // verse translations & transliterations
			if (!props.value) break;

			document.querySelectorAll(`.${props.type}`).forEach((element) => {
				// e.g. "text-2xl"
				const currentSize = element.getAttribute('data-fontSize');

				// Swap old size for new
				element.classList.replace(currentSize, props.value);

				// Keep attribute in sync
				element.setAttribute('data-fontSize', props.value);
			});

			// Persist outside the loop — same value for all elements, only needs to run once
			userSettings.displaySettings.fontSizes[props.type] = props.value;
			break;
	}

	// Track event change
	if (trackEvent) {
		// window.rybbit?.event('Setting Change', { type: props.type, value: props.value });
	}

	// update the settings back into localStorage and global store
	__userSettings.set(JSON.stringify(userSettings));
	localStorage.setItem('userSettings', JSON.stringify(userSettings));
}

// Toggle downloaded data setting (add if not present, remove if present)
function toggleDownloadedDataSetting(offlineModeSettings, type, id) {
	// Check if service worker is registered and downloadedDataSettings exists
	if (!offlineModeSettings?.serviceWorker?.downloaded || !offlineModeSettings?.downloadedDataSettings) {
		return;
	}

	// Ensure the array exists
	if (!offlineModeSettings.downloadedDataSettings[type]) {
		offlineModeSettings.downloadedDataSettings[type] = [];
	}

	const array = offlineModeSettings.downloadedDataSettings[type];
	const index = array.indexOf(id);

	// If doesn't exist, add it
	if (index === -1) {
		array.push(id);
	}

	// Download all data again as per current user's settings
	fetchChapterData({ chapter: 1, preventStoreUpdate: true });
	fetchVerseTranslationData({ preventStoreUpdate: true });

	// Update the store
	__offlineModeSettings.set(offlineModeSettings);
}
