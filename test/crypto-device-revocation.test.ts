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
  assert.match(crypto, /processedEventIds\.push\(item\.id\)/);
  assert.match(crypto, /const eventIds = processedEventIds/);
});

test("desktop device requests are bound to a device-held Ed25519 token", () => {
  assert.match(crypto, /deriveDeviceAuthToken/);
  assert.match(crypto, /signDeviceAuthToken/);
  assert.match(crypto, /DeviceKeyId\("ed25519:" \+ deviceId\)/);
  assert.match(crypto, /X-SecureChat-Device-Token/);
  assert.match(crypto, /registerDeviceAuthToken\(context\)/);
  assert.match(crypto, /device_auth_signature: context\.deviceAuthSignature/);
  assert.match(app, /device\.deviceAuthRegistered/);
});

test("desktop registers a Megolm session before releasing room-key requests or sending ciphertext", () => {
  const start = crypto.indexOf("export async function encryptConversationMessage");
  const end = crypto.indexOf("export async function decryptConversationMessage", start);
  const sendFlow = crypto.slice(start, end);
  const share = sendFlow.indexOf("context.machine.shareRoomKey");
  const encrypt = sendFlow.indexOf("context.machine.encryptRoomEvent");
  const persist = sendFlow.indexOf("putVaultRecord(ROOM_SESSION_STORE");
  const register = sendFlow.indexOf('"/sessions"');
  const distribute = sendFlow.indexOf("processOutgoingRequest(context, request, roomSession)");
  const message = sendFlow.indexOf('"/messages"');
  assert.ok(start >= 0 && share >= 0 && encrypt > share && persist > encrypt &&
    register > persist && distribute > register && message > distribute);
  assert.match(sendFlow, /expected_epoch: expectedEpoch/);
  assert.match(sendFlow, /REVOCATION_EPOCH_STORE/);
  assert.match(sendFlow, /discarded: true, reason: "stale-revocation-epoch"/);
  assert.match(sendFlow, /markAllTrackedUsersAsDirty/);
  assert.match(sendFlow, /requestIds = requests\.map\(request => request\.id\)/);
  assert.match(sendFlow, /const requestId = requestIds\[index\]/);
});

test("desktop persists pending room-key metadata and recovers interrupted shares after restart", () => {
  assert.match(crypto, /PENDING_ROOM_SHARE_STORE/);
  assert.match(crypto, /async function recoverPendingRoomKeyShares\(context\)/);
  assert.match(crypto, /missing-room-session-metadata/);
  assert.match(crypto, /stale-revocation-epoch/);
  assert.match(crypto, /await recoverPendingRoomKeyShares\(context\)/);
  assert.match(crypto, /to_device_purpose: toDevicePurpose/);
});

test("desktop renderer crypto source is copied from one canonical source file", () => {
  assert.ok(copyScript.includes('path.join(root, "src", "web-client")'));
  assert.ok(copyScript.includes('path.join(target, "web-client")'));
  assert.equal(crypto, cryptoSource,
    "dist/src/renderer/web-client/crypto-v2.js must be an exact build copy of src/web-client/crypto-v2.js");
});

test("Desktop performs fresh-login recovery for a pending device after key upload", () => {
  assert.match(crypto, /async function recoverDeviceApproval\(context\)/);
  assert.match(crypto, /\/api\/crypto\/devices\/recovery-approve/);
  const init = crypto.indexOf("export async function initializeCryptoV2");
  const flush = crypto.indexOf("await flushOutgoing(context)", init);
  const register = crypto.indexOf("await registerDeviceAuthToken(context)", flush);
  const recover = crypto.indexOf("await recoverDeviceApproval(context)", register);
  assert.ok(init >= 0 && flush > init && register > flush && recover > register);
});
