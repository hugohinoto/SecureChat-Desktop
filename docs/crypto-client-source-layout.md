# Desktop crypto client source layout

There is one maintained Desktop crypto client source:

- Canonical source: `src/web-client/crypto-v2.js`
- Build output: `dist/src/renderer/web-client/crypto-v2.js`

`scripts/copy-renderer.cjs` copies the entire `src/web-client` directory into `dist/src/renderer/web-client` during `npm run build`. Tests run from `dist/test` and may therefore read the generated `dist/src/renderer/web-client` path. That generated path is not a second source tree and must never be edited directly.

The Desktop CI test `test/crypto-device-revocation.test.ts` compares the built copy with the canonical source to detect drift. Any change to crypto logic must be made in `src/web-client/crypto-v2.js`; the build regenerates the renderer copy.
