import { writable, derived } from 'svelte/store';
import { announcements, announcementsNewMaxAgeDays, announcementsListMaxAgeDays, announcementsMaxBadgeCount } from '$data/announcements';
import { __settingsDrawerHidden } from '$utils/stores';

const storageKey = 'seenAnnouncements';
const dayInMs = 24 * 60 * 60 * 1000;

// Return an empty list when storage is unavailable or contains invalid data.
function readSeenIds() {
	try {
		const parsed = JSON.parse(localStorage.getItem(storageKey) || '[]');
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

function ageInDays(date) {
	return (Date.now() - new Date(`${date}T00:00:00`).getTime()) / dayInMs;
}

// Show released announcements within the listing window, newest first.
export const listedAnnouncements = announcements.filter((item) => {
	const age = ageInDays(item.date);
	return age >= 0 && age <= announcementsListMaxAgeDays;
});

export const __announcementsModalVisible = writable(false);
const seenAnnouncementIds = writable(readSeenIds());

// Older entries stay in the list without contributing to the badge.
export const __unseenAnnouncements = derived(seenAnnouncementIds, (seenIds) =>
	listedAnnouncements.filter((item) => ageInDays(item.date) <= announcementsNewMaxAgeDays && !seenIds.includes(item.id))
);

export const __announcementsBadgeCount = derived(__unseenAnnouncements, (unseen) => Math.min(unseen.length, announcementsMaxBadgeCount));

export const __announcementsMenuLabel = derived(__announcementsBadgeCount, (count) => (count ? `Menu, ${count} new ${count === 1 ? 'update' : 'updates'}` : 'Menu'));

// Replace the stored IDs with the current list so expired IDs are dropped.
export function markAllAnnouncementsSeen() {
	const ids = listedAnnouncements.map((item) => item.id);
	seenAnnouncementIds.set(ids);
	try {
		localStorage.setItem(storageKey, JSON.stringify(ids));
	} catch {
		// Keep the updates seen in this tab when storage is blocked.
	}
}

// Track action clicks and open the settings drawer for settings actions.
export function runAnnouncementAction(item) {
	window.rybbit?.event('Announcement Action', { id: item.id });
	if (item.action?.opens === 'settings') __settingsDrawerHidden.set(false);
}

// Format the release date as a short label such as "Nov 2".
export function formatAnnouncementDate(date) {
	return new Date(`${date}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' });
}
