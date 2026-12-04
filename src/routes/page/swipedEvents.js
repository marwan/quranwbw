// NOTE: This is a partially modified version of the original "swiped-events" npm package, originally created by John Doherty (MIT License).
// Original repo: https://github.com/john-doherty/swiped-events
//
// Changes from the original:
// - Only left and right swipes are detected (swiped-up and swiped-down are removed)
// - Variables renamed to be more descriptive
// - JSDoc comments replaced with // comments

(function (window, document) {
	'use strict';

	// patch CustomEvent to allow constructor creation (IE/Chrome)
	if (typeof window.CustomEvent !== 'function') {
		window.CustomEvent = function (eventName, params) {
			params = params || { bubbles: false, cancelable: false, detail: undefined };

			var customEvent = document.createEvent('CustomEvent');
			customEvent.initCustomEvent(eventName, params.bubbles, params.cancelable, params.detail);
			return customEvent;
		};

		window.CustomEvent.prototype = window.Event.prototype;
	}

	// listen for touch events on the whole document
	document.addEventListener('touchstart', handleTouchStart, false);
	document.addEventListener('touchmove', handleTouchMove, false);
	document.addEventListener('touchend', handleTouchEnd, false);

	// where the touch started
	var touchStartX = null;
	var touchStartY = null;

	// distance moved since the touch started (start position minus current position)
	var distanceX = null;
	var distanceY = null;

	// time the touch started (in ms)
	var touchStartTime = null;

	// element where the touch started
	var startElement = null;

	// number of fingers used for the touch
	var fingerCount = 0;

	// fires a swiped event if a left or right swipe is detected when the touch ends
	function handleTouchEnd(event) {
		// if the user released on a different element than where they started, cancel
		if (startElement !== event.target) return;

		// read settings from the element (or its nearest parent), falling back to defaults
		var swipeThreshold = parseInt(getNearestAttribute(startElement, 'data-swipe-threshold', '20'), 10); // default 20 units
		var swipeUnit = getNearestAttribute(startElement, 'data-swipe-unit', 'px'); // default px
		var swipeTimeout = parseInt(getNearestAttribute(startElement, 'data-swipe-timeout', '500'), 10); // default 500ms

		var elapsedTime = Date.now() - touchStartTime;
		var eventType = '';
		var changedTouches = event.changedTouches || event.touches || [];

		// convert the threshold from viewport units to pixels
		if (swipeUnit === 'vh') {
			swipeThreshold = Math.round((swipeThreshold / 100) * document.documentElement.clientHeight);
		}
		if (swipeUnit === 'vw') {
			swipeThreshold = Math.round((swipeThreshold / 100) * document.documentElement.clientWidth);
		}

		// only continue if the movement was mostly horizontal (this ignores up/down swipes completely)
		if (Math.abs(distanceX) > Math.abs(distanceY)) {
			// the swipe must be long enough and fast enough
			if (Math.abs(distanceX) > swipeThreshold && elapsedTime < swipeTimeout) {
				// finger moved left if the start position is greater than the end position
				if (distanceX > 0) {
					eventType = 'swiped-left';
				} else {
					eventType = 'swiped-right';
				}
			}
		}

		// a valid swipe was detected
		if (eventType !== '') {
			// data passed along with the event (available as event.detail)
			var eventData = {
				dir: eventType.replace(/swiped-/, ''),
				touchType: (changedTouches[0] || {}).touchType || 'direct',
				fingers: fingerCount,
				xStart: parseInt(touchStartX, 10),
				xEnd: parseInt((changedTouches[0] || {}).clientX || -1, 10),
				yStart: parseInt(touchStartY, 10),
				yEnd: parseInt((changedTouches[0] || {}).clientY || -1, 10)
			};

			// fire the generic `swiped` event on the element that started the swipe
			startElement.dispatchEvent(new CustomEvent('swiped', { bubbles: true, cancelable: true, detail: eventData }));

			// fire the direction specific event (`swiped-left` or `swiped-right`) on the same element
			startElement.dispatchEvent(new CustomEvent(eventType, { bubbles: true, cancelable: true, detail: eventData }));
		}

		// reset values for the next touch
		touchStartX = null;
		touchStartY = null;
		touchStartTime = null;
	}

	// records the starting position, time and element when a touch begins
	function handleTouchStart(event) {
		// if the element has data-swipe-ignore="true", do not track swipes that start on it
		if (event.target.getAttribute('data-swipe-ignore') === 'true') return;

		startElement = event.target;

		touchStartTime = Date.now();
		touchStartX = event.touches[0].clientX;
		touchStartY = event.touches[0].clientY;
		distanceX = 0;
		distanceY = 0;
		fingerCount = event.touches.length;
	}

	// updates the distance moved while the finger is moving
	function handleTouchMove(event) {
		// do nothing if no touch is being tracked
		if (!touchStartX || !touchStartY) return;

		var currentX = event.touches[0].clientX;
		var currentY = event.touches[0].clientY;

		distanceX = touchStartX - currentX;
		distanceY = touchStartY - currentY;
	}

	// gets an attribute from an element, or from its nearest parent that has it
	function getNearestAttribute(element, attributeName, defaultValue) {
		// walk up the DOM tree looking for the attribute
		while (element && element !== document.documentElement) {
			var attributeValue = element.getAttribute(attributeName);

			if (attributeValue) {
				return attributeValue;
			}

			element = element.parentNode;
		}

		return defaultValue;
	}
})(window, document);
