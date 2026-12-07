/** The barcode formats printed on retail food packaging. */
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'] as const;

export interface Detector {
	detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

/**
 * Uses the browser's own barcode detector where it exists (Chrome on Android,
 * Safari), and otherwise loads a WebAssembly build of ZXing on demand.
 */
export async function createDetector(): Promise<Detector> {
	const Native = (globalThis as { BarcodeDetector?: any }).BarcodeDetector;
	if (Native) {
		try {
			const supported: string[] = await Native.getSupportedFormats();
			if (FORMATS.every((f) => supported.includes(f))) {
				return new Native({ formats: FORMATS });
			}
		} catch {
			// Fall through to the WebAssembly detector.
		}
	}

	const [{ BarcodeDetector, prepareZXingModule }, { default: wasmUrl }] = await Promise.all([
		import('barcode-detector/ponyfill'),
		import('zxing-wasm/reader/zxing_reader.wasm?url')
	]);
	// Serve the WebAssembly file from this site instead of a third-party CDN.
	prepareZXingModule({
		overrides: {
			locateFile: (path: string, prefix: string) =>
				path.endsWith('.wasm') ? wasmUrl : prefix + path
		}
	});
	return new BarcodeDetector({ formats: [...FORMATS] });
}
