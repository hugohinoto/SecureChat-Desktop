import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const webClient = join(__dirname, "../src/renderer/web-client");

test("desktop renderer separates user selection from workspace navigation", () => {
  const html = readFileSync(join(webClient, "index.html"), "utf8");
  const bootstrap = readFileSync(join(webClient, "desktop-bootstrap.js"), "utf8");
  const styles = readFileSync(join(webClient, "desktop-user-selection.css"), "utf8");
  const offlineHtml = readFileSync(join(webClient, "offline.html"), "utf8");

  assert.match(html, /href="desktop-user-selection\.css"/);
  assert.match(html, /src="desktop-bootstrap\.js"/);
  assert.match(bootstrap, /setupDesktopUserSelectionPane/);
  assert.match(bootstrap, /dataset\\.desktopUserSelection/);
  assert.match(bootstrap, /ユーザーを検索/);
  assert.match(styles, /\.chat-context-panel/);
  assert.match(styles, /grid-template-columns:[^;]*minmax\(0, 1fr\)/);
  assert.doesNotMatch(offlineHtml, /desktop-user-selection\.css/);
});
