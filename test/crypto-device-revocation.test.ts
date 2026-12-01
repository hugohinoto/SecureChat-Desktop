import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const app = readFileSync(join(__dirname, "../src/renderer/web-client/app.js"), "utf8");
const crypto = readFileSync(join(__dirname, "../src/renderer/web-client/crypto-v2.js"), "utf8");

test("desktop syncs immediately after revoking another device", () => {
  const revoke = app.indexOf("const result=await cryptoV2Module.revokeCryptoDevice(currentUser.userId,device.deviceId)");
  assert.ok(revoke >= 0);
  const sync = app.indexOf("await cryptoV2Module.syncCryptoV2(currentUser.userId)", revoke);
  assert.ok(sync > revoke, "desktop must process the server revocation event immediately after the revoke succeeds");
});

test("desktop processes owner revocation events by invalidating every account conversation", () => {
  assert.match(crypto, /if \(affectedUser === context\.userId \|\| conversation\.peer_user_id === affectedUser\)/);
  assert.match(crypto, /await context\.machine\.invalidateGroupSession\(room\)/);
  assert.match(crypto, /await context\.machine\.markAllTrackedUsersAsDirty\(\)/);
  assert.match(crypto, /await api\("\/api\/crypto\/sync\/ack"/);
});

test("desktop does not acknowledge a revocation event until invalidation completes", () => {
  const syncStart = crypto.indexOf("export async function syncCryptoV2");
  const invalidation = crypto.indexOf("await context.machine.invalidateGroupSession(room)", syncStart);
  const ack = crypto.indexOf('await api("/api/crypto/sync/ack"', syncStart);
  assert.ok(syncStart >= 0 && invalidation > syncStart && ack > invalidation);
});
