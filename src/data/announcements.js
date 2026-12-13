// What's New: short, user-facing feature announcements, listed from the Navigate menu.
// Newest first. Entries are hard-coded (static site), so add one here when a feature ships.
// - id: unique and stable, used to remember what the user has already seen
// - date: release date (YYYY-MM-DD), used for visibility and the "new" badge
// - action: optional call to action, either { label, href } or { label, opens: 'settings' }
export const announcements = [
	{
		id: 'reading-history',
		date: '2026-11-21',
		title: 'Reading History',
		text: 'Return to recently visited chapters, Mushaf pages, Juz, and Hizb from Continue Reading on the homepage.'
	},
	{
		id: 'bangla-qalam-fonts',
		date: '2026-10-29',
		title: 'New Bangla Qalam fonts',
		text: 'Two new Indopak fonts with Bangla-style sukoon, Madinah and Hanafi editions.',
		action: { label: 'Try it in Settings', opens: 'settings' }
	},
	{
		id: 'majidi-nastaleeq-font',
		date: '2026-05-12',
		title: 'Majidi Nastaleeq font',
		text: 'A Nastaleeq-style Quran font with built-in tajweed sign conventions.',
		action: { label: 'Try it in Settings', opens: 'settings' }
	},
	{
		id: 'hizb-pages',
		date: '2026-04-05',
		title: 'Hizb pages',
		text: 'Read the Quran by its 60 Hizb divisions.',
		action: { label: 'Open Hizb 1', href: '/hizb?id=1' }
	},
	{
		id: 'chapter-favorites',
		date: '2026-03-27',
		title: 'Chapter Favorites',
		text: 'Save chapters for quick access from the Favorites tab on the homepage.'
	}
];

// Announcements newer than this count as "new" (Menu badge count)
export const announcementsNewMaxAgeDays = 30;

// The Menu badge never shows a number higher than this
export const announcementsMaxBadgeCount = 3;

// Keep the most recent features visible regardless of age.
export const announcementsListLimit = 5;
