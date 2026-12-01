import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const crypto = readFileSync(join(__dirname, "../src/renderer/web-client/crypto-v2.js"), "utf8");
const cryptoSource = readFileSync(join(__dirname, "../../src/web-client/crypto-v2.js"), "utf8");
const prunerSource = readFileSync(join(__dirname, "../../crypto-v2-key-pruner/src/lib.rs"), "utf8");

test("Desktop uses one Megolm session per outgoing message and advances inbound ratchets", () => {
  assert.match(cryptoSource, /rotationPeriodMessages\s*=\s*1n/);
  assert.match(cryptoSource, /readMegolmMessageIndex\(encryptedEvent\.ciphertext\)\s*!==\s*0/);
  assert.match(cryptoSource, /advance_inbound_megolm_session\(/);
  assert.match(prunerSource, /current\.export_at_index\(next_index\)/);
  assert.match(prunerSource, /save_inbound_group_sessions\(vec!\[advanced\], None\)/);
  assert.match(cryptoSource, /await currentMachine\.invalidateGroupSession\(room\)/);
});

test("Desktop encrypts same-device history before retiring the matching Megolm key", () => {
  const sendStart = cryptoSource.indexOf("export async function encryptConversationMessage");
  const decryptStart = cryptoSource.indexOf("export async function decryptConversationMessage", sendStart);
  const send = cryptoSource.slice(sendStart, decryptStart);
  const cache = send.indexOf("saveLocalHistoryMessage(");
  const post = send.indexOf('"/messages"');
  const prune = send.indexOf("retireMegolmSession(context, conversationId, sessionIdToRetire, \"outbound\")");
  assert.ok(sendStart >= 0 && cache >= 0 && post > cache && prune > post,
    "the sender must persist encrypted local history before the sent session key is retired");
  assert.match(cryptoSource, /name:\s*"AES-GCM"/);
  assert.match(cryptoSource, /name:\s*"HKDF"/);
  assert.match(cryptoSource, /LOCAL_HISTORY_RETENTION_MS\s*=\s*60 \* 60 \* 1000/);
  assert.match(cryptoSource, /pruningPending/);
  assert.match(cryptoSource, /recoverPendingLocalHistoryPrunes\(context\)/);
  assert.match(cryptoSource, /export const __cryptoV2TestHooks[\\s\\S]*recoverPendingLocalHistoryPrunes/);
});

test("Desktop releases every decrypted WASM event before closing its OlmMachine", () => {
  const start = cryptoSource.indexOf("export async function decryptConversationMessage");
  const end = cryptoSource.indexOf("export const __cryptoV2TestHooks", start);
  const decrypt = cryptoSource.slice(start, end);
  const free = decrypt.indexOf("decrypted.free()");
  const save = decrypt.indexOf("saveLocalHistoryMessage(");
  const prune = decrypt.indexOf("retireMegolmSession(context, conversationId, encryptedEvent.session_id");
  assert.ok(start >= 0 && free >= 0 && save > free && prune > save,
    "WASM handles must be released before the encrypted history is committed and the crypto machine is reopened");
});

test("Desktop keeps cache records until their authenticated server-retention expiry", () => {
  assert.match(cryptoSource, /expiresAt:\s*recordExpiry/);
  assert.match(cryptoSource, /additionalData:\s*new TextEncoder\(\)\.encode\(authenticatedAad\)/);
  assert.match(cryptoSource, /if \(cursor\.value\.pruningPending !== true\) cursor\.delete\(\)/);
  assert.doesNotMatch(cryptoSource, /LOCAL_HISTORY_MAX_RECORDS/);
  assert.match(cryptoSource, /pruningPending\)\.getAll\(IDBKeyRange\.only\(true\)\)/);
});

test("Desktop rebuilds the shared renderer crypto source without dropping the ratchet helper", () => {
  assert.equal(crypto, cryptoSource,
    "the packaged Desktop renderer must be an exact build copy of the maintained Web client crypto source");
  assert.match(crypto, /from "\.\/pkg\/securechat_fs_key_pruner\.js"/);
  assert.match(crypto, /export const __cryptoV2TestHooks/);
});
