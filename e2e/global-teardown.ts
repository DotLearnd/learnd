// Runs once after every test, passed or failed: removes what the test accounts left behind
// (comments, experiences) and deletes both accounts with the delete_my_account() function.
// Anything that could not be removed is printed as one `E2E-LEFTOVER:` line.
import { accountGate, deleteUserPosts, leftover, signInApi, testUser } from './helpers';

export default async function globalTeardown() {
  if (!process.env.E2E_PASSWORD_A) return; // global-setup did not run
  const g = await accountGate().catch(() => ({ ok: false as const, reason: 'gate failed' }));
  if (!g.ok) return; // no account was ever created
  for (const key of ['a', 'b'] as const) {
    const user = testUser(key);
    let u;
    try {
      u = await signInApi(user);
    } catch (e) {
      leftover(`account ${user.email} (could not sign in to clean up: ${(e as Error).message})`);
      continue;
    }
    if (!u) continue; // this account was never created
    await deleteUserPosts(u);
    const { error } = await u.sb.rpc('delete_my_account');
    if (error) leftover(`account ${user.email} ${u.id} (delete_my_account failed: ${error.message})`);
    else console.log(`E2E-DELETED: account ${user.email} ${u.id}`);
    await u.sb.auth.signOut().catch(() => {});
  }
}
