import { test as base, expect } from '@playwright/test';

export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];

      await page.route('https://fonts.googleapis.com/**', route =>
        route.fulfill({ status: 200, contentType: 'text/css', body: '' })
      );
      await page.route('https://fonts.gstatic.com/**', route =>
        route.fulfill({ status: 200, body: '' })
      );
      page.on('pageerror', error => {
        errors.push(error.message);
      });

      await use(errors);

      expect(errors).toEqual([]);
    },
    { auto: true }
  ]
});

export { expect } from '@playwright/test';
