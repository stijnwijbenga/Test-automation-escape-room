import { test, expect } from '@playwright/test';

test('Room 1 to Room 2 flow', async ({ page }) => {
  await page.goto('http://localhost:3000/room1.html');
  const hidden = await page.locator('[data-testid="door-code-1"]').innerText();
  expect(hidden).toContain('RED-2815');
  await page.fill('#token', 'RED-2815');
  await page.click('text=Validate');
  await expect(page).toHaveURL(/room2\.html/);
});


