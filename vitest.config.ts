import { defineConfig } from 'vitest/config';

// The unit tests cover plain TypeScript, so they skip the SvelteKit plugin.
export default defineConfig({
	test: { include: ['tests/**/*.test.ts'] }
});
