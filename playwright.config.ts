import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

// One camera frame showing the barcode 5000159461122. Chromium plays it as the camera feed.
const cameraFeed = fileURLToPath(new URL('./tests/e2e/fixtures/barcode.mjpeg', import.meta.url));

export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL: 'http://localhost:4173',
		...devices['Pixel 7'],
		permissions: ['camera'],
		launchOptions: {
			args: [
				'--use-fake-ui-for-media-stream',
				'--use-fake-device-for-media-stream',
				`--use-file-for-fake-video-capture=${cameraFeed}`
			]
		}
	},
	webServer: [
		{
			command: 'node tests/e2e/stub-server.mjs',
			url: 'http://localhost:4999/api/v2/product/5000159461122.json',
			reuseExistingServer: !process.env.CI
		},
		{
			command: 'npm run preview -- --port 4173',
			url: 'http://localhost:4173/robots.txt',
			reuseExistingServer: !process.env.CI
		}
	]
});
