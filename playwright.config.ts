import { defineConfig, devices } from '@playwright/test';

// The page starts with the system that it finds here. The same in every browser, and the one that shows
// the Command button.
const { userAgent } = devices['Desktop Safari'];

const ci = !!process.env.CI;
// The path it has on GitHub Pages, so that an absolute asset path fails here first.
const url = 'http://127.0.0.1:4173/wow-keybinder/';

// Tests the built page in dist/. Run `npm run build` first.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: true,
  // No retries: a flaky test is a bug (CLAUDE.md, "Stop and ask").
  retries: 0,
  reporter: ci ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --base /wow-keybinder/',
    url,
    reuseExistingServer: false,
  },
  // CI runs one job per project, so a new one also goes into the matrix in .github/workflows/ci.yml.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], userAgent } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], userAgent } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
