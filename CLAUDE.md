# Focus — working notes for Claude

Focus is a single-page PWA (plain HTML/CSS/JS, no framework) published to GitHub Pages from `main`.
Cloud sync uses the Supabase project `euwrwoxfgeylgyarrzea`.

## Code layout
- `src/*.js` is the source. `app.js` is **built** from it: `npm run build` joins the files in name order.
  Never edit `app.js` by hand; CI fails if it does not match `src/` (`npm run check:build`).
- All files share one scope (they are pieces of one function), so later files can wrap functions from earlier ones.
  New features go in a new file named after the version, before `99-boot.js` (e.g. `36-v1.20-….js`),
  with a header `/* ================= v1.20: … ================= */` and `APP_VERSION = '1.20.0';`.
- Bump the version in the new file, `index.html` (asset `?v=`), and `sw.js` (cache name).
- Styles: append a `/* ===== v1.x ===== */` block to `styles.css`.
- Russian interface: add strings to `RU` and patterns to `RU_RX` (see `34-v1.18-life-balance-ru.js`).

## Data
- Everything lives in one object (`db`), saved to localStorage and synced as `focus_state.data` with a three-way merge.
  Top-level arrays of `{id, …}` merge item by item.
- Deleted items go to `db.trash` automatically (any top-level id list); replace the whole data set only after
  `keepCopy(label)` and `forgetDeletes()` (see `35-v1.19-trash-backups.js`).
- The Safe (`vault`) is encrypted on the device; never read or log it.
- Database changes: add a file to `supabase/migrations/`, append it to `supabase/schema.sql`, and apply it with the Supabase connector.

## Tests and release
- Playwright: `npx playwright test` (projects iphone-chromium, desktop-chromium, desktop-wide locally; CI also runs WebKit).
  Run with `TZ=UTC`: one Home test depends on the time zone.
- Add a `tests/v1xx.spec.js` for each release; update `docs/FEATURES.md` (shown in the app under Settings → What Focus can do) and `README.md`.
- Push to `main`: CI tests, publishes Pages, then tests the live site.
- The Claude connector (MCP server) is `supabase/functions/focus-mcp`, deployed by `.github/workflows/mcp.yml`.
