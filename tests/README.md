# Tests

Browser tests (Playwright) and database-rules tests, run against a **local copy** of Firebase
(the Firebase emulator) so they never touch the real plan.

## One-time setup

```bash
cd tests/emu && npm install            # firebase-tools + jsPDF (served locally to the PDF tests)
npm install pannellum@2.5.6 --no-save  # 360° viewer, served locally to panorama-360.js
```

Playwright and Chromium must be available (`require('playwright')`).

If the machine can't reach `www.gstatic.com` (cloud sessions block it), load the Firebase SDK from
`emu/node_modules` instead by putting `NODE_OPTIONS="--require ./cdn-shim.js"` in front of any browser test.

## Each time

1. Build the emulator rules with the real codes (ask Marcus; they are not in the repo):

   ```bash
   cd tests/emu && ADMIN_CODE=... LEAD_CODE=... ./make-rules.sh
   ```

2. Start the local database and a web server for the app (two terminals):

   ```bash
   cd tests/emu && npx firebase emulators:start --project wwsc-river-map-7ab35 --only firestore,auth
   ```

   ```bash
   python3 -m http.server 8765 --bind 127.0.0.1    # from the repo root
   ```

3. From `tests/`, run what you need. Clear the local database between runs so old test data doesn't
   get in the way:

   ```bash
   curl -X DELETE "http://127.0.0.1:8081/emulator/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents"
   ```

   ```bash
   python3 rules-test.py "$ADMIN_CODE" "$LEAD_CODE"   # database rules: expect "85/85 passed"
   ```

   ```bash
   node layout-audit.js | grep -v '"over":\[\],"off":\[\]'   # layout on 11 devices: expect no output
   ```

   ```bash
   node permissions.js "$ADMIN_CODE"   # and leads.js / same-person.js / lead-code.js "$ADMIN_CODE" "$LEAD_CODE"
   ```

**Version 1.1 (`v1.1` branch):** the header, zoom levels, bin and viewer dock moved, so the older tests
click buttons that are now hidden. Run them with the compatibility preload, which shows those buttons again
while the same app logic runs, and run `v11-ui.js` for the new layout:

```bash
node -r ./v10-compat.js permissions.js "$ADMIN_CODE"
node v11-ui.js
```

If `gstatic.com` is blocked, set `FIREBASE_SDK_DIR` to a folder holding the Firebase 10.12.2 compat files.

The app talks to the emulator because each test sets `window.__EMU` before the page loads.
Screenshots and PDFs the tests write land in `tests/` and are git-ignored.

| Script | Checks |
|---|---|
| rules-test.py | Every database rule: viewers, editors, own things, same person on two devices, leads (code and admin-made), admin, locks, comments, logs |
| tour.js | Guided tour: the same 5 steps for everyone (log in, drag icons, River mode, live GPS, briefing), on phone and laptop, card on screen; first visit only; screenshots of every step |
| river-share-default.js | River mode shares location by default; Off sticks through a reload; re-entering turns it on; viewers aren't asked to log in |
| v11-ui.js | 1.1 layout: viewers get one Log in button and no dock, team tabs filter icons (hazards always show), sections fold away |
| layout-audit.js | No overlaps or off-screen panels on laptops, iPads and phones in several states |
| permissions.js | Viewer gets "Log in to edit"; editors can't change others' things; admin can |
| leads.js, lead-code.js, same-person.js | Department leads, the lead code, one person on two devices |
| comments.js, google-notes.js, text-notes.js | Comments, editable Google-map notes, note sizing with zoom |
| photos-feed-rivermode.js, panorama-360.js | Several photos per thing, recent changes, River mode surviving reloads, panoramas/360° |
| wheel-zoom-river.js, clear-categories-find.js, place-one.js | Fan-out wheel, zoom, blue river switch, clear mode, categories, find-next, one-at-a-time placing |
| live-river.js | Live GPS on the river (~2 min): three people share from River mode (one drifting downstream, one standing still, one on Geruntum); a laptop and a phone not logged in see named dots that follow them; standing still stays live; old dots fade (5 min) and vanish (30 min); leaving River mode removes your dot |
| view-everyone.js, view-everyone-rules.py | View everyone mode (opened the link, not logged in): sees every department's things on both rivers, comments, notes, recent changes, live dots, can switch river / layers / River mode / download the PDF, and nothing they do reaches the database. Rules side: reads everything in the plan, writes nothing, no admin data |
| pdf-export.js, phone-*.js | PDF export (rotated maps), phone layout, phone PDF sheet, phone "Add an icon" |

**Lifesavers board:** `NODE_OPTIONS="--require ./cdn-shim.js" node lifesavers.js "$ADMIN_CODE" "$LEAD_CODE"` (expect "36/36 passed").
