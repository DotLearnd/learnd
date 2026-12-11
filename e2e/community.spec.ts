// Community: comments under articles and problems, reports, and interview experiences.
// Uses the two test accounts (A and B). Every post made here is deleted in afterAll, and the
// accounts themselves are deleted in global-teardown.
import type { Locator, Page } from '@playwright/test';
import {
  test, expect, go, uiSignIn, acceptDialogs, anonClient, deleteUserPosts, skipWithoutAccounts, accountGate, runId, testUser, created, leftover,
} from './helpers';
import { setupA, setupB, signedIn, NAME_A } from './accounts';

const ARTICLE = '/learn/dbms/sql-basics/';
const ARTICLE_TARGET = 'article:dbms/sql-basics';

function discussion(page: Page): Locator {
  return page.locator('#discussion');
}

async function waitForComments(box: Locator) {
  await expect(box.locator('.skeleton'), 'Comments never finished loading').toHaveCount(0, { timeout: 15_000 });
  await expect(box.getByRole('button', { name: 'Try again' }), 'Loading comments failed').toHaveCount(0);
}

async function commentId(text: string): Promise<number | null> {
  const { data } = await anonClient().from('comments_public').select('id').eq('body', text).limit(1);
  return data?.[0]?.id ?? null;
}

test.describe('Community', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(async () => {
    const g = await accountGate();
    if (!g.ok) return;
    await setupA();
    await setupB();
  });
  test.beforeEach(async ({ page }) => {
    await skipWithoutAccounts();
    acceptDialogs(page);
  });
  test.afterAll(async () => {
    const g = await accountGate();
    if (!g.ok) return;
    for (const key of ['a', 'b'] as const) {
      try {
        const u = await signedIn(key);
        await deleteUserPosts(u);
      } catch (e) {
        leftover(`posts by ${testUser(key).email} (${(e as Error).message})`);
      }
    }
  });

  test('COM-01 post, edit and delete a comment under an article', async ({ page }) => {
    const text = `E2E comment ${runId()} on SQL basics`;
    await uiSignIn(page, testUser('a'));
    await go(page, ARTICLE);
    const box = discussion(page);
    await box.scrollIntoViewIfNeeded();
    await waitForComments(box);
    await expect(box.getByRole('button', { name: 'Post comment' }), 'Post button should wait for text').toBeDisabled();
    await box.getByLabel('Your comment').fill(text);
    await box.getByRole('button', { name: 'Post comment' }).click();
    const li = box.locator('li.comment', { hasText: text });
    await expect(li, 'Posted comment did not appear').toBeVisible({ timeout: 15_000 });
    await expect(li.locator('.comment-author')).toHaveText(NAME_A);
    await expect(li.getByRole('button', { name: 'Report' }), 'Report button shown on my own comment').toHaveCount(0);
    const id = await commentId(text);
    expect(id, 'Comment not readable by visitors (comments_public)').not.toBeNull();
    created(`comment ${id} by ${testUser('a').email}`);

    await page.reload();
    await expect(discussion(page).locator('li.comment', { hasText: text }), 'Comment gone after reload').toBeVisible({ timeout: 15_000 });

    const edited = `${text} (edited)`;
    const li2 = discussion(page).locator('li.comment', { hasText: text });
    await li2.getByRole('button', { name: 'Edit' }).click();
    await li2.getByRole('textbox').fill(edited);
    await li2.getByRole('button', { name: 'Save' }).click();
    const li3 = discussion(page).locator('li.comment', { hasText: edited });
    await expect(li3, 'Edited text not shown').toBeVisible();
    await expect(li3).toContainText('· edited');
    await expect.poll(async () => (await anonClient().from('comments_public').select('body, edited_at').eq('id', id!).single()).data, { message: 'Edit not saved', timeout: 15_000 })
      .toMatchObject({ body: edited });

    await li3.getByRole('button', { name: 'Delete' }).click();
    await expect(discussion(page).locator('li.comment', { hasText: edited }), 'Comment still shown after Delete').toHaveCount(0);
    await expect.poll(async () => (await anonClient().from('comments_public').select('id').eq('id', id!)).data, { message: 'Deleted comment still in the database', timeout: 15_000 }).toEqual([]);
  });

  test('COM-02 post and delete a comment under a practice problem', async ({ page }) => {
    const text = `E2E problem comment ${runId()}`;
    await uiSignIn(page, testUser('a'));
    await go(page, '/practice/');
    await page.getByRole('searchbox', { name: 'Search problems' }).fill('Two Sum');
    const row = page.locator('.item-row').filter({ has: page.getByRole('checkbox', { name: 'Mark Two Sum as done', exact: true }) });
    await row.getByRole('button', { name: 'Discuss' }).click();
    const talk = page.locator('.problem-talk');
    await waitForComments(talk);
    await talk.getByLabel('Your comment').fill(text);
    await talk.getByRole('button', { name: 'Post comment' }).click();
    const li = talk.locator('li.comment', { hasText: text });
    await expect(li, 'Problem comment did not appear').toBeVisible({ timeout: 15_000 });
    const { data } = await anonClient().from('comments_public').select('id, target').eq('body', text);
    expect(data?.[0]?.target, 'Problem comment saved under the wrong target').toBe('problem:two-sum');
    created(`comment ${data?.[0]?.id} by ${testUser('a').email}`);
    await li.getByRole('button', { name: 'Delete' }).click();
    await expect(li).toHaveCount(0);
  });

  test('REP-01 B reports A\'s comment; reports stay private and one report does not hide it', async ({ page }) => {
    const a = await signedIn('a');
    const b = await signedIn('b');
    const text = `E2E comment to report ${runId()}`;
    const ins = await a.sb.from('comments').insert({ target: ARTICLE_TARGET, body: text }).select('id').single();
    expect(ins.error, `A could not post a comment through the API: ${ins.error?.message}`).toBeNull();
    const id = ins.data!.id as number;
    created(`comment ${id} by ${testUser('a').email}`);

    await uiSignIn(page, testUser('b'));
    await go(page, ARTICLE);
    const box = discussion(page);
    await box.scrollIntoViewIfNeeded();
    await waitForComments(box);
    const li = box.locator('li.comment', { hasText: text });
    await expect(li, "A's comment is not visible to B").toBeVisible();
    await expect(li.getByRole('button', { name: 'Edit' }), "B can edit A's comment").toHaveCount(0);
    await expect(li.getByRole('button', { name: 'Delete' }), "B can delete A's comment").toHaveCount(0);
    await li.getByRole('button', { name: 'Report' }).click();
    const pop = li.getByRole('dialog', { name: 'Report this post' });
    await expect(pop).toBeVisible();
    await pop.getByRole('radio', { name: 'Spam or advertising' }).check();
    await pop.getByRole('button', { name: 'Send report' }).click();
    await expect(li.getByText('Reported'), 'Report was not confirmed').toBeVisible();
    await expect(page.getByText('Thanks. An admin will take a look.')).toBeVisible();

    const mine = await b.sb.from('reports').select('id, reason, status').eq('target_type', 'comment').eq('target_id', id);
    expect(mine.data, 'B cannot see the report B just made').toHaveLength(1);
    expect(mine.data![0]).toMatchObject({ reason: 'spam', status: 'open' });
    const theirs = await a.sb.from('reports').select('id').eq('target_type', 'comment').eq('target_id', id);
    expect(theirs.data, 'The author can read reports made by other people').toEqual([]);
    const anon = await anonClient().from('reports').select('id').limit(1);
    expect(anon.data ?? [], 'Visitors can read reports').toEqual([]);
    const still = await anonClient().from('comments_public').select('id').eq('id', id);
    expect(still.data, 'One report hid the comment (it should take 3 different people)').toHaveLength(1);
    const again = await b.sb.from('reports').insert({ target_type: 'comment', target_id: id, reason: 'abuse' });
    expect(again.error?.code, 'The same person could report the same post twice').toBe('23505');
    const self = await a.sb.from('reports').update({ status: 'dismissed' }).eq('target_id', id).select('id');
    expect(self.data ?? [], 'A normal learner could change a report status').toEqual([]);
    const hide = await a.sb.from('comments').update({ hidden: false, target: 'article:other' }).eq('id', id).select('target, hidden').single();
    expect(hide.data?.target ?? ARTICLE_TARGET, 'An author could move a comment to another page').toBe(ARTICLE_TARGET);

    // Deleting the post removes its reports too.
    const del = await a.sb.from('comments').delete().eq('id', id);
    expect(del.error).toBeNull();
    const after = await b.sb.from('reports').select('id').eq('target_type', 'comment').eq('target_id', id);
    expect(after.data, 'Reports were left behind after the post was deleted').toEqual([]);
  });

  test('REP-02 signed-out visitors are asked to sign in before reporting', async ({ page }) => {
    const a = await signedIn('a');
    const text = `E2E comment for visitors ${runId()}`;
    const ins = await a.sb.from('comments').insert({ target: ARTICLE_TARGET, body: text }).select('id').single();
    expect(ins.error).toBeNull();
    created(`comment ${ins.data!.id} by ${testUser('a').email}`);
    await go(page, ARTICLE);
    const box = discussion(page);
    await box.scrollIntoViewIfNeeded();
    await waitForComments(box);
    const li = box.locator('li.comment', { hasText: text });
    await expect(li, 'Comment not visible to signed-out visitors').toBeVisible();
    await expect(li.locator('.comment-author')).toHaveText(NAME_A);
    await li.getByRole('button', { name: 'Report' }).click();
    await expect(li.getByRole('dialog', { name: 'Report this post' }).getByText(/Sign in.*to report a post/)).toBeVisible();
    await a.sb.from('comments').delete().eq('id', ins.data!.id);
  });

  test('EXP-01 share, edit and delete an interview experience', async ({ page, browser }) => {
    const role = `E2E role ${runId()}`.slice(0, 80);
    await uiSignIn(page, testUser('a'));
    await go(page, '/companies/zoho/');
    const exp = page.locator('#experiences');
    await expect(exp.locator('.skeleton'), 'Interview experiences never finished loading').toHaveCount(0, { timeout: 15_000 });
    await exp.getByRole('button', { name: 'Share your experience' }).click();
    const form = exp.locator('form.exp-form');
    await form.getByLabel('Role').fill(role);
    await form.getByLabel('Result').selectOption('offer');
    await form.getByRole('radio', { name: '4' }).click();
    await form.getByLabel('Rounds').fill('Online assessment: 2 questions\nRound 1: arrays');
    await form.getByLabel('Your experience').fill('Too short');
    await form.getByRole('button', { name: 'Publish' }).click();
    await expect(form.getByRole('alert'), 'A too-short write-up was not refused with a clear message').toHaveText(/at least 20 characters/);
    await form.getByLabel('Your experience').fill('This is an automated test post. Two rounds, both on arrays and hashing.');
    await form.getByRole('button', { name: 'Publish' }).click();
    await expect(page.getByText('Thanks for sharing. Your post is live.')).toBeVisible();
    const card = exp.locator('article.exp-card', { hasText: role });
    await expect(card, 'Published experience not shown').toBeVisible();
    await expect(card).toContainText('Difficulty 4/5');
    await expect(card.locator('.exp-rounds li')).toHaveCount(2);
    const { data } = await anonClient().from('experiences_public').select('id, company').eq('role', role);
    expect(data?.[0]?.company, 'Experience not readable by visitors or saved under the wrong company').toBe('zoho');
    const id = data![0].id;
    created(`experience ${id} by ${testUser('a').email}`);

    // A visitor sees it too.
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const v = await ctx.newPage();
    await go(v, '/companies/zoho/');
    await expect(v.locator('#experiences article.exp-card', { hasText: role }), 'Signed-out visitors cannot see the post').toBeVisible({ timeout: 15_000 });
    await expect(v.locator('#experiences article.exp-card', { hasText: role }).getByRole('button', { name: 'Edit' })).toHaveCount(0);
    await ctx.close();

    await card.getByRole('button', { name: 'Edit' }).click();
    await expect(exp.getByRole('heading', { name: 'Edit your post' })).toBeVisible();
    await exp.locator('form.exp-form').getByLabel('Your experience').fill('Edited by the automated test. Two rounds, both on arrays and hashing.');
    await exp.locator('form.exp-form').getByRole('button', { name: 'Publish' }).click();
    await expect(card).toContainText('Edited by the automated test');
    await expect(card).toContainText('· edited');
    await expect.poll(async () => (await anonClient().from('experiences_public').select('body').eq('id', id).single()).data?.body, { message: 'Edit not saved', timeout: 15_000 })
      .toContain('Edited by the automated test');

    await card.getByRole('button', { name: 'Delete' }).click();
    await expect(card, 'Experience still shown after Delete').toHaveCount(0);
    await expect.poll(async () => (await anonClient().from('experiences_public').select('id').eq('id', id)).data, { message: 'Deleted experience still in the database', timeout: 15_000 }).toEqual([]);
  });
});
