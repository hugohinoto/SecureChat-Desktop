import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const app = readFileSync(join(__dirname, "../src/renderer/web-client/app.js"), "utf8");
const crypto = readFileSync(join(__dirname, "../src/renderer/web-client/crypto-v2.js"), "utf8");
const cryptoSource = readFileSync(join(__dirname, "../../src/web-client/crypto-v2.js"), "utf8");
const copyScript = readFileSync(join(__dirname, "../../scripts/copy-renderer.cjs"), "utf8");

test("desktop revocation immediately syncs epochs inside the crypto client", () => {
  assert.match(app, /await cryptoV2Module\.revokeCryptoDevice\(currentUser\.userId,device\.deviceId\)/);
  const revokeStart = crypto.indexOf("export async function revokeCryptoDevice");
  const post = crypto.indexOf('await api("/api/crypto/devices/"', revokeStart);
  const sync = crypto.indexOf("await syncCryptoV2(userId)", post);
  assert.ok(revokeStart >= 0 && post > revokeStart && sync > post,
    "the crypto client must sync the server epoch after revocation succeeds");
});

test("desktop processes owner revocation events by invalidating every account conversation", () => {
  assert.match(crypto, /if \(affectedUser === context\.userId \|\| conversation\.peer_user_id === affectedUser\)/);
  assert.match(crypto, /await context\.machine\.invalidateGroupSession\(room\)/);
  assert.match(crypto, /await context\.machine\.markAllTrackedUsersAsDirty\(\)/);
  assert.match(crypto, /await api\("\/api\/crypto\/sync\/ack"/);
});

test("desktop consumes state-based epochs before acknowledging legacy inbox events", () => {
  const syncStart = crypto.indexOf("export async function syncCryptoV2");
  const epochSync = crypto.indexOf("for (const item of data.revocation_epochs || [])", syncStart);
  const invalidate = crypto.indexOf("await context.machine.invalidateGroupSession(room)", epochSync);
  const ack = crypto.indexOf('await api("/api/crypto/sync/ack"', syncStart);
  assert.ok(syncStart >= 0 && epochSync > syncStart && invalidate > epochSync && ack > invalidate);
});

test("desktop renderer crypto source is copied from one canonical source file", () => {
  assert.ok(copyScript.includes('path.join(root, "src", "web-client")'));
  assert.ok(copyScript.includes('path.join(target, "web-client")'));
  assert.equal(crypto, cryptoSource,
    "dist/src/renderer/web-client/crypto-v2.js must be an exact build copy of src/web-client/crypto-v2.js");
});
