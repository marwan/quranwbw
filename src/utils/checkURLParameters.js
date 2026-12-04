import { updateSettings } from '$utils/updateSettings';
import { selectableDisplays, selectableFontTypes, selectableThemes, selectableWordTranslations } from '$data/selectableOptions';

const params = new URLSearchParams(window.location.search);

// Returns the numeric value of a query param, or null if it is missing, empty or not a number
function getNumberParam(name) {
	const value = params.get(name);
	if (value === null || value.trim() === '') return null;

	const number = Number(value);
	return Number.isNaN(number) ? null : number;
}

const fontType = getNumberParam('fontType');
const displayType = getNumberParam('displayType');
const websiteTheme = getNumberParam('websiteTheme');
const wordTranslation = getNumberParam('wordTranslation');

// font_type
if (fontType !== null && selectableFontTypes[fontType] !== undefined) {
	updateSettings({ type: 'fontType', value: fontType });
}

// display_type
if (displayType !== null && selectableDisplays[displayType] !== undefined) {
	updateSettings({ type: 'displayType', value: displayType });
}

// website_theme
if (websiteTheme !== null && selectableThemes[websiteTheme] !== undefined) {
	updateSettings({ type: 'websiteTheme', value: websiteTheme });
}

// word_translation
if (wordTranslation !== null && selectableWordTranslations[wordTranslation] !== undefined) {
	updateSettings({ type: 'wordTranslation', value: wordTranslation });
}
