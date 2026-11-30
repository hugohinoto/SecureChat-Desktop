const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");

const root = path.join(__dirname, "..");
const source = path.join(root, "src", "renderer");
const target = path.join(root, "dist", "src", "renderer");
const webSource = path.join(root, "src", "web-client");
const webTarget = path.join(target, "web-client");

fs.mkdirSync(target, { recursive: true });
fs.cpSync(source, target, { recursive: true });
fs.mkdirSync(webTarget, { recursive: true });
fs.cpSync(webSource, webTarget, { recursive: true });

const desktopCsp = "default-src 'self' file:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' data:; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'";
for (const name of fs.readdirSync(webTarget).filter(name => name.endsWith(".html"))) {
  const file = path.join(webTarget, name);
  let html = fs.readFileSync(file, "utf8");
  html = html.replace(/href="\//g, 'href="').replace(/src="\//g, 'src="');
  html = html.replace(/href="admin"/g, 'href="admin.html"');
  html = html.replace(/href="bug-report"/g, 'href="bug-report.html"');
  html = html.replace(/href=""/g, 'href="index.html"');
  html = html.replace(/PRIVATE MESSAGING · v0\.5\.0/g, "PRIVATE MESSAGING · DESKTOP v0.5.0");
  html = html.replace(/<head>/i, '<head>\n<meta http-equiv="Content-Security-Policy" content="' + desktopCsp + '">');
  if (name === "index.html" && !html.includes("desktop-user-selection.css")) {
    html = html.replace(/<\\/head>/i, '<link rel="stylesheet" href="desktop-user-selection.css">\\n</head>');
  }
  if (name !== "offline.html" && !html.includes("desktop-bootstrap.js")) {
    html = html.replace(/<script\b/i, '<script src="desktop-bootstrap.js"></script>\n<script');
  }
  fs.writeFileSync(file, html);
}

const appJs = path.join(webTarget, "app.js");
let appSource = fs.readFileSync(appJs, "utf8");
appSource = appSource.replace(/import\(["']\/crypto-v2\.bundle\.js["']\)/g, 'import("./crypto-v2.bundle.js")');
fs.writeFileSync(appJs, appSource);

for (const name of fs.readdirSync(webTarget).filter(name => name.endsWith(".css"))) {
  const file = path.join(webTarget, name);
  const css = fs.readFileSync(file, "utf8").replace(/url\((['"]?)\//g, "url($1./");
  fs.writeFileSync(file, css);
}

esbuild.buildSync({
  entryPoints: [path.join(webTarget, "crypto-v2.js")],
  outfile: path.join(webTarget, "crypto-v2.bundle.js"),
  bundle: true,
  minify: true,
  sourcemap: false,
  platform: "browser",
  format: "esm",
  target: ["es2022"],
  conditions: ["browser"],
  loader: { ".wasm": "dataurl" },
  assetNames: "crypto/[name]-[hash]",
  legalComments: "none",
  logLevel: "info"
});
