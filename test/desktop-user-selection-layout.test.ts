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
  assert.match(bootstrap, /desktopUserSelection/);
  assert.match(bootstrap, /ユーザーを検索/);
  assert.match(styles, /\.chat-context-panel/);
  assert.match(styles, /grid-template-columns:[^;]*minmax\(0, 1fr\)/);
  assert.doesNotMatch(offlineHtml, /desktop-user-selection\.css/);
});

test("desktop sidebar groups admin console and bug reports in workspace navigation", () => {
  const html = readFileSync(join(webClient, "index.html"), "utf8");
  const sidebarStart = html.indexOf('<aside class="sidebar');
  const sidebarEnd = html.indexOf("</aside>", sidebarStart);
  const sidebar = html.slice(sidebarStart, sidebarEnd);
  const supportStart = sidebar.indexOf('aria-label="管理・サポート"');
  const supportNavStart = sidebar.lastIndexOf("<nav", supportStart);
  const supportNavEnd = sidebar.indexOf("</nav>", supportStart);
  const supportNav = sidebar.slice(supportNavStart, supportNavEnd);

  assert.ok(supportStart >= 0, "support navigation is inside the workspace sidebar");
  assert.match(supportNav, /id="admin-link"[^>]*href="admin\.html"[^>]*hidden/);
  assert.match(supportNav, /id="bug-report-link"[^>]*href="bug-report\.html"/);
  assert.doesNotMatch(sidebar.slice(supportNavEnd + 6), /id="(?:admin-link|bug-report-link)"/);
});


test("workspace navigation exposes the same destinations from service pages", () => {
  const source = join(__dirname, "../src/renderer/web-client");
  const secureDrop = readFileSync(join(source, "secure-drop.html"), "utf8");
  const admin = readFileSync(join(source, "admin.html"), "utf8");
  const bugReport = readFileSync(join(source, "bug-report.html"), "utf8");
  const sidebarScript = readFileSync(join(source, "workspace-sidebar.js"), "utf8");
  const sidebarStyles = readFileSync(join(source, "workspace-sidebar.css"), "utf8");

  for (const page of [admin, bugReport]) {
    assert.match(page, /href="workspace-sidebar\.css"/, "service page loads shared sidebar styles");
    assert.match(page, /src="workspace-sidebar\.js"/, "service page loads shared sidebar behavior");
  }
  assert.match(sidebarScript, /workspace-sidebar-nav/);
  assert.match(sidebarScript, /管理者コンソール[\s\S]*バグ報告・不具合連絡/);
  assert.match(sidebarScript, /localFile[\s\S]*index\.html/);
  assert.match(sidebarStyles, /\.workspace-sidebar-layout/);
  assert.match(sidebarStyles, /\.workspace-sidebar-link\[aria-current=page\]/);

  for (const destination of ['href="/"', 'href="/secure-drop.html"', 'href="/admin"', 'href="/bug-report"']) {
    assert.ok(secureDrop.includes(destination), `SecureDrop navigation includes ${destination}`);
    assert.ok(admin.includes(destination), `Admin navigation includes ${destination}`);
    assert.ok(bugReport.includes(destination), `Bug report navigation includes ${destination}`);
  }
  assert.match(secureDrop, /service-workspace-nav[\\s\\S]*管理者コンソール[\\s\\S]*バグ報告・不具合連絡/);
  assert.match(admin, /workspace-global-links[\\s\\S]*管理者コンソール[\\s\\S]*バグ報告・不具合連絡/);
  assert.match(bugReport, /aria-label="ワークスペース"[\\s\\S]*チャット[\\s\\S]*SecureDrop[\\s\\S]*管理者コンソール[\\s\\S]*バグ報告/);
});
