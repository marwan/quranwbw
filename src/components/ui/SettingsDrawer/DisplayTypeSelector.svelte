<script>
	import Radio from '$ui/FlowbiteSvelte/forms/Radio.svelte';
	import { __displayType, __currentPage, __fontType, __signLanguageModeEnabled, __settingsSelectorModal, __lastRead } from '$utils/stores';
	import { selectableDisplays } from '$data/selectableOptions';
	import { selectedRadioOrCheckboxClasses, individualRadioClasses } from '$data/commonClasses';
	import { updateSettings } from '$utils/updateSettings';
	import { goto } from '$app/navigation';

	// Handles a display type change: mushaf opens the last read page, other modes leave mushaf (if on it) and save the setting
	function displayTypeChangeHandler(displayId) {
		// mushaf mode
		if (displayId === 6) {
			goto(`/page?id=${$__lastRead.page}`);
			return;
		}

		// non-mushaf modes
		if ([1, 2, 3, 4, 5, 7].includes(displayId)) {
			// leave the mushaf page by going to the first visible verse
			if ($__currentPage === 'mushaf') {
				const [chapter, verse] = document.querySelector('.word').id.split(':');
				goto(`/${chapter}/${verse}`);
			}

			updateSettings({ type: 'displayType', value: displayId });
		}
	}
</script>

<div class="grid gap-3 w-full">
	{#each Object.entries(selectableDisplays) as [_, displayOption]}
		{#if !((displayOption.disallowedInPages || []).includes($__currentPage) || ((displayOption.disallowedInFontTypes || []).includes($__fontType) && $__signLanguageModeEnabled))}
			<Radio
				name="displayType"
				bind:group={$__displayType}
				value={displayOption.displayID}
				on:change={(event) => {
					displayTypeChangeHandler(+event.target.value);
					$__settingsSelectorModal.visible = false;
				}}
				custom
			>
				<div class="{individualRadioClasses} {$__displayType === displayOption.displayID && selectedRadioOrCheckboxClasses}">
					<div class="w-full">{displayOption.displayName}</div>
				</div>
			</Radio>
		{/if}
	{/each}
</div>
