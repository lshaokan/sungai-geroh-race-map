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

1. Build the emulator rules with an emergency admin code (any made-up code works locally; the real one is
   not in the repo):

   ```bash
   cd tests/emu && ADMIN_CODE=... ./make-rules.sh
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
   node emu/seed-codes.js   # test access codes: TEST-ACTIVITIES, TEST-LOGISTICS, TEST-H-S, TEST-KITCHEN, TEST-LEAD-LOGISTICS, ...
   ```

   Browser tests log in with `TEST-<DEPARTMENT>` (filled in by `window.__tc`) unless a code is already in the box.

   ```bash
   python3 rules-test.py "$ADMIN_CODE"   # database rules: expect "174/174 passed"
   ```

   ```bash
   node layout-audit.js | grep -v '"over":\[\],"off":\[\]'   # layout on 11 devices: expect no output
   ```

   ```bash
   node permissions.js "$ADMIN_CODE"   # and leads.js / same-person.js / access-codes.js "$ADMIN_CODE"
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
| rules-test.py | Every database rule: viewers, guests, access codes (paused, expired, deleted, wrong group), editors, own things, same person on two devices, leads (code and admin-made), admin, locks, comments, logs |
| access-codes.js | Logging in with a code, comments-only guests, lead codes, invite links, admin Codes tab (make, pause, turn on, delete) and removing a person |
| login-keeps-name.js | Switching between the code login and the comment login keeps the name and department; the emergency admin code keeps the department you picked (needs emulator rules with ADMIN_CODE=ADMINTEST1) |
| hand-made-codes.js | Codes typed into the Firebase console by hand (no ticks, role "Admin" in capitals) still work; the emergency admin code works in small letters; River Safety places a hazard in River mode (needs emulator rules with ADMIN_CODE=ADMINTEST1) |
| admin-codes-path.js | Where admins find Access codes (name button and ☰ menu); an emergency-admin login whose code was changed goes back to view only and asks for the new code. SHOTS=<folder> saves phone screenshots |
| points-a-n.js | Points A to N: 14 red letter landmarks, shown at every zoom, tap names them |
| usage-counter.js | Logged-in devices add their reads/writes to ccount/use-<Pacific date>; viewers add nothing |
| boot-splash.js | The loading screen stays until the plan and schedule are in (slow first visit), still ~2 s when fast, and gives up at 8 s if the database never answers |
| radar.js | Radar: opens from the header, ☰ and `#radar`; landmarks hidden; live dots orange, dots not updated for 3 min grey with "last seen"; list with river and section; sweep turns and pings; someone new shows up; Esc and Map go back; empty state. SHOTS=<folder> saves screenshots |
| river-mode-buttons.js | River mode buttons are Hazard, River Safety, Activities, Waypoint (no Transport / lorry); each picker lists the right icons and places them; SHOTS=<folder> saves phone screenshots |
| tour.js | Guided tour: the same 5 steps for everyone (log in, drag icons, River mode, live GPS, briefing), on phone and laptop, card on screen; first visit only; screenshots of every step |
| river-share-default.js | River mode shares location by default; Off sticks through a reload; re-entering turns it on; viewers aren't asked to log in |
| v11-ui.js | 1.1 layout: viewers get one Log in button and no dock, team tabs filter icons (hazards always show), sections fold away |
| layout-audit.js | No overlaps or off-screen panels on laptops, iPads and phones in several states |
| permissions.js | Viewer gets "Log in to edit"; editors can't change others' things; admin can |
| leads.js, same-person.js | Department leads, one person on two devices |
| comments.js, google-notes.js, text-notes.js | Comments, editable Google-map notes, note sizing with zoom |
| photos-feed-rivermode.js, panorama-360.js | Several photos per thing, recent changes, River mode surviving reloads, panoramas/360° |
| wheel-zoom-river.js, clear-categories-find.js, place-one.js | Fan-out wheel, zoom, blue river switch, clear mode, categories, find-next, one-at-a-time placing |
| live-river.js | Live GPS on the river (~2 min): three people share from River mode (one drifting downstream, one standing still, one on Geruntum); a laptop and a phone not logged in see named dots that follow them; standing still stays live; old dots fade (5 min) and vanish (30 min); leaving River mode removes your dot |
| view-everyone.js, view-everyone-rules.py | View everyone mode (opened the link, not logged in): sees every department's things on both rivers, comments, notes, recent changes, live dots, can switch river / layers / River mode / download the PDF, and nothing they do reaches the database. Rules side: reads everything in the plan, writes nothing, no admin data |
| pdf-export.js, phone-*.js | PDF export (rotated maps), phone layout, phone PDF sheet, phone "Add an icon" |

**Lifesavers board:** `NODE_OPTIONS="--require ./cdn-shim.js" node lifesavers.js "$ADMIN_CODE"` (needs seeded codes; logs in as River Safety lead with TEST-LEAD-RIVER-SAFETY) (expect "36/36 passed").
