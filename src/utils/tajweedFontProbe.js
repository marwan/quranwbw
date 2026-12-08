// Pixel checks for the Mushaf Tajweed color fonts.
//
// Measured on real iPhones (BrowserStack, Safari iOS 14 → 27):
// - COLRv1 draws no ink on iOS 17.0–17.1. The canvas check catches this through fillText().
// - COLRv1 colors bleed on iOS 18.0–18.3 and 26.2–26.3 (whole words take the Tajweed color). Canvas fillText()
//   rendered correctly on those versions. Laying the same text out as HTML inside an <svg><foreignObject> image
//   reproduced the bleed, with about 2.5× the share of colored ink measured in the canvas.
// - OT-SVG draws no ink inside a foreignObject image on iOS 18.0–18.3. On iOS 17.5 and 27 the image readback
//   misses the blank rendering seen on the page.
//
// The check draws lines 10 and 11 of Mushaf page 2 (end of 2:1 to the start of 2:3), including the verse-end ornaments.
// The bleeding comes from the color of a multi-colored glyph leaking into the next words, so a text without an ornament
// (e.g. verse 2:4 alone) does not reproduce it (verified on iOS 18.0.1 and 26.3).
// The bleeding also depends on the rendered glyph size (page zoom triggers it on iOS 17.5), so both lines are drawn
// at several font sizes in a single canvas and a single SVG image to limit the cost of each check.

// Groups the font’s glyph codes into words with spaces preserved between them.
const codepoints = (...groups) => groups.map((group) => group.map((code) => String.fromCharCode(code)).join('')).join(' ');
const probeLines = [codepoints([0xfc41], [0xfc42], [0xfc43], [0xfc44], [0xfc45], [0xfc46, 0xfc47], [0xfc48, 0xfc49], [0xfc4a]), codepoints([0xfc4b], [0xfc4c], [0xfc4d], [0xfc4e], [0xfc4f], [0xfc50], [0xfc51])];

// Both renderers use the same pixel dimensions and font sizes for comparison.
const canvasWidth = 720;
const fontSizes = [14, 16, 18, 20, 20.4, 21, 21.6, 22, 24, 28, 32, 36];

// One band per font size: two lines of text, each band starting at the same y in the canvas and in the SVG image
const probeBands = fontSizes.reduce((bands, size) => {
	const lineHeight = Math.ceil(size * 1.8);
	const previous = bands[bands.length - 1];
	bands.push({ size, lineHeight, y: previous ? previous.y + previous.height : 0, height: lineHeight * 2 + 8 });
	return bands;
}, []);
// The last band ends at the bottom of the canvas and the SVG.
const canvasHeight = probeBands[probeBands.length - 1].y + probeBands[probeBands.length - 1].height;

// A band's colored share is its colored pixel count divided by its ink pixel count (see countBands).
// Flag bleed if a share is more than 1.6× its reference (the canvas median or the canvas share at the same size).
// Example foreignObject-to-canvas ratios measured on iOS were 1.00 for a healthy band and 2.51 with bleed.
const bleedRatioThreshold = 1.6;

// Count a pixel as ink when the sum of its RGB distances from grey (128, 128, 128) exceeds 30.
// Ink counts as colored when its highest and lowest RGB channels differ by more than 30.
// White glyphs show up against grey, while transparent glyphs leave the grey background intact.
function countBands(data) {
	return probeBands.map(({ y, height }) => {
		let ink = 0;
		let colored = 0;
		for (let i = y * canvasWidth * 4; i < (y + height) * canvasWidth * 4; i += 4) {
			const r = data[i];
			const g = data[i + 1];
			const b = data[i + 2];
			if (Math.abs(r - 128) + Math.abs(g - 128) + Math.abs(b - 128) > 30) {
				ink++;
				if (Math.max(r, g, b) - Math.min(r, g, b) > 30) colored++;
			}
		}
		return { ink, colored, coloredShare: ink ? colored / ink : 0 };
	});
}

// Take the middle of the measured shares to limit the effect of outlying font sizes.
// For an even number of shares, take the upper of the two middle values.
function median(values) {
	const sorted = values.slice().sort((a, b) => a - b);
	return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
}

// Starts both probes with the same neutral background for pixel counting.
function greyCanvas() {
	const canvas = document.createElement('canvas');
	canvas.width = canvasWidth;
	canvas.height = canvasHeight;
	const context = canvas.getContext('2d', { willReadFrequently: true });
	context.fillStyle = 'rgb(128,128,128)';
	context.fillRect(0, 0, canvasWidth, canvasHeight);
	return context;
}

// Encode the WOFF2 bytes for the SVG image's @font-face data URL.
function toBase64(buffer) {
	const bytes = new Uint8Array(buffer);
	let binary = '';
	// Convert 32 KiB at a time because apply passes each byte as a separate argument.
	for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
	return btoa(binary);
}

// Read the font bytes so the canvas and SVG renderers can reuse them.
async function fetchFont(url) {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`Font request failed (${response.status})`);
	return response.arrayBuffer();
}

// Draws every band with canvas fillText() using a font registered under a throwaway family name
async function canvasProbe(buffer, family) {
	const font = new FontFace(family, buffer);
	await font.load();
	document.fonts.add(font);
	try {
		const context = greyCanvas();
		context.fillStyle = '#000';
		context.textAlign = 'right';
		probeBands.forEach(({ size, lineHeight, y }) => {
			context.font = `${size}px "${family}"`;
			probeLines.forEach((line, row) => context.fillText(line, canvasWidth - 10, y + row * lineHeight + lineHeight * 0.72));
		});
		return countBands(context.getImageData(0, 0, canvasWidth, canvasHeight).data);
	} finally {
		document.fonts.delete(font);
	}
}

// Lays every band out as HTML inside one SVG image (font embedded as a data: URI), then reads it back.
// Returns null when the browser cannot render or read it back, so the caller can ignore this check.
function foreignObjectProbe(buffer) {
	const blocks = probeBands.map(({ size, lineHeight, height }) => `<div style="height:${height}px;overflow:hidden;font:${size}px/${lineHeight}px probe;color:#000;white-space:pre;padding:0 10px;text-align:right;direction:rtl">${probeLines.join('<br/>')}</div>`).join('');
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasWidth}" height="${canvasHeight}">` + `<style>@font-face{font-family:"probe";src:url(data:font/woff2;base64,${toBase64(buffer)})}</style>` + `<foreignObject x="0" y="0" width="${canvasWidth}" height="${canvasHeight}">` + `<div xmlns="http://www.w3.org/1999/xhtml">${blocks}</div>` + `</foreignObject></svg>`;

	return new Promise((resolve) => {
		const image = new Image();
		const timeout = setTimeout(() => resolve(null), 8000);
		image.onload = () => {
			clearTimeout(timeout);
			// one more tick so the image document finishes decoding the embedded font
			setTimeout(() => {
				try {
					const context = greyCanvas();
					context.drawImage(image, 0, 0);
					resolve(countBands(context.getImageData(0, 0, canvasWidth, canvasHeight).data));
				} catch {
					resolve(null);
				}
			}, 150);
		};
		image.onerror = () => {
			clearTimeout(timeout);
			resolve(null);
		};
		image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
	});
}

// Returns 'ok', 'blank', 'nocolor', or 'bleed' for a COLRv1 font file.
// Compare canvas and SVG image rendering to catch missing colors and bleed that can vary by font size.
export async function probeColrV1(url) {
	const buffer = await fetchFont(url);
	const canvasBands = await canvasProbe(buffer, 'tajweed-probe-colrv1');
	if (!canvasBands.some((band) => band.ink > 0)) return 'blank';
	if (!canvasBands.some((band) => band.colored > 0)) return 'nocolor';

	const foreignObjectBands = await foreignObjectProbe(buffer);
	// Ignore empty bands when establishing the expected share of colored ink.
	const normalShare = median(canvasBands.filter((band) => band.ink > 0).map((band) => band.coloredShare));
	const hasBleed = canvasBands.some((canvasBand, index) => {
		const foreignObjectBand = foreignObjectBands?.[index];
		const ratios = [normalShare ? canvasBand.coloredShare / normalShare : 0];
		if (foreignObjectBand?.ink) {
			ratios.push(normalShare ? foreignObjectBand.coloredShare / normalShare : 0);
			if (canvasBand.coloredShare) ratios.push(foreignObjectBand.coloredShare / canvasBand.coloredShare);
		}
		return Math.max(...ratios) > bleedRatioThreshold;
	});
	return hasBleed ? 'bleed' : 'ok';
}

// The OT-SVG check only looks for missing glyphs. It returns 'blank' when the SVG image draws no ink.
// If the image draws ink or cannot be read, it returns 'ok'.
export async function probeOtSvg(url) {
	const buffer = await fetchFont(url);
	const bands = await foreignObjectProbe(buffer);
	return bands?.every((band) => band.ink === 0) ? 'blank' : 'ok';
}
