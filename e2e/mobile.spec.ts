// Phone-sized smoke tests (the "phone" project runs every test tagged @mobile).
import { test, expect, go, at, seed, onboardedState } from './helpers';

test.describe('Phone', () => {
  test('MOB-01 menu opens, a link navigates and the menu closes @mobile', async ({ page }) => {
    await go(page, '/');
    const sidebar = page.getByRole('complementary', { name: 'Main' });
    const menu = page.getByRole('button', { name: 'Open menu' });
    await expect(menu, 'No menu button on a phone-sized screen').toBeVisible();
    await expect(sidebar).not.toHaveClass(/\bopen\b/);
    await menu.click();
    await expect(sidebar, 'Menu did not open').toHaveClass(/\bopen\b/);
    await expect(sidebar.getByRole('link', { name: 'Practice', exact: true })).toBeInViewport();
    await sidebar.getByRole('link', { name: 'Learn', exact: true }).click();
    await expect(page).toHaveURL(at('/learn/'));
    await expect(page.getByRole('heading', { level: 1, name: 'Learn' })).toBeVisible();
    await expect(sidebar, 'Menu stayed open after navigating').not.toHaveClass(/\bopen\b/);
    // Tapping outside closes it too.
    await menu.click();
    await expect(sidebar).toHaveClass(/\bopen\b/);
    await page.locator('.scrim').click({ position: { x: 380, y: 400 } });
    await expect(sidebar).not.toHaveClass(/\bopen\b/);
  });

  test('MOB-02 an article is readable: no sideways scrolling, code and quiz fit @mobile', async ({ page }) => {
    await go(page, '/learn/dsa/two-pointers/');
    await expect(page.getByRole('heading', { level: 1, name: 'Two pointers' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `The page scrolls sideways by ${overflow}px on a phone`).toBeLessThanOrEqual(1);
    await expect(page.locator('.code-tabs').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mark as read' })).toBeVisible();
  });

  test('MOB-03 module article with a diagram fits the screen @mobile', async ({ page }) => {
    await go(page, '/learn/dbms/sql-basics/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `The page scrolls sideways by ${overflow}px on a phone`).toBeLessThanOrEqual(1);
    const fig = page.getByRole('figure', { name: /(Sequence|Flow) diagram/ }).first();
    await fig.getByRole('button', { name: 'Next step' }).click();
    await expect(fig.locator('.count')).toHaveText(/^Step 1 of/);
  });

  test('MOB-04 dashboard and planner work on a phone @mobile', async ({ page }) => {
    await seed(page, onboardedState());
    await go(page, '/');
    await expect(page.getByRole('heading', { name: "Today's plan" })).toBeVisible();
    await expect(page.locator('.stat-pill[title="Points"]')).toBeVisible();
    await go(page, '/planner/');
    await expect(page.locator('.day.today')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `Planner scrolls sideways by ${overflow}px on a phone`).toBeLessThanOrEqual(1);
  });
});
