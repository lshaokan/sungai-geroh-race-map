# Sungai Geroh race map: guide for the next session

Planning map for the WWSC tube race on Sungai Geroh (River Safety team, owner: Marcus).
Live at https://wwsc-river-map.netlify.app. Netlify deploys `main` automatically (~30 s);
pushing to `main` goes straight to the live site.
Each production deploy costs Netlify credits (Marcus paid for more on 12 Dec, after deploys were skipped), so
`netlify.toml` skips deploys unless `index.html` or `img/` changed: batch site changes where you can.

## Name and logo

The app is called **Kestrel** (Dec 2026). Logo = option B "Hover" (bird with flat wings, blue head): `img/kestrel-logo.svg`
(white version `kestrel-logo-white.svg`), tab icon `img/favicon.svg` (turns white in dark mode) + `favicon-32.png`,
home-screen icon `img/apple-touch-icon.png`, big square `img/kestrel-512.png`. Header: mark + KESTREL as the title, river name and status under it (`.brand`, `.bmark`, `.bk`). Marcus wants the name prominent so people call the app Kestrel.
Tap the logo on the home page (or ☰ → About Kestrel) for the About panel; the logo in the map header goes back to the home page (`aboutSheet()`, reuses `#mpanel` with class `about`): Built for WWSC (`img/wwsc.png`), © 2026 Marcus Lim (he owns it, not WWSC),
Developed by Marcus Lim, version, internal-use note. Loading screen `#splash` (dark, mark + KESTREL, WWSC logo + "Pure good fun" at the bottom; `pointer-events:none`) shows for at least 2 seconds
(Marcus, 5 Dec) and until the first data is in (`boot.hold(name)` / `boot.done`: Firebase login, items, waypoints, markx, ink, reports, live, schedule sheet when not cached), at most 8 s (`BOOT_MAX`), then fades out (Marcus, 10 Dec: no pop-in after the splash). Test: `tests/boot-splash.js`. The login panel starts with a KESTREL strip (`.jbrand`). The Lifesavers board header has the mark + KESTREL too (`.lkes`, word hidden on phones); tapping it opens About above the board.

## Versions

Shown in About (`aboutSheet`, the only place). big.feature.fix; Marcus picks the number.
- **1.2.5** (10 Dec): River Safety schedule clean-up (Day 1 to 6 wording, headcounts in brackets), colour key, Free time + tasking line, Edge / JuYo tag for the other campsite, two diagonal stripes where campers are in the river, top boxes = next for River Safety + next for the campers (joined when the same).
- 1.2.4 (10 Dec): Schedule's River Safety side flips in slot by slot (cascade); Lorries tab and the attendance strip / Who's here removed; map ☰ menu trimmed to Home + map tools.
- 1.2.3 (8 Dec): hazard radar, Gallery Filter, pinned radar, folding drawers, River mode resume.

## Map ☰ menu (10 Dec)

Keeps Home at the top, then map tools only: Layers, Latest briefing, Export a briefing, How to use, Clear several things, About Kestrel (`menuSheet`).
Gallery, Schedule, Recent changes, Access codes and Radar were taken out because the home page reaches them (Marcus).
The ☰ button no longer carries the red new-changes count.

## Shape of the app

- Everything is in **`index.html`**: CSS, markup, then one big script (an IIFE). ~2,700 lines;
  the map data (`LAYERS`, `SECS`, `P`, `ROADS`, `EXPWAY`) are very long single lines, so
  search with `grep -n` / `grep -o` and patch exact strings rather than reading whole lines.
- The map is an SVG. World units ≈ 2.23 m (`MPU`). `view={k,tx,ty}` is the pan/zoom; `kfit` is the
  whole-river zoom. Icons/labels that keep their screen size are in `posEls` / `fixed`
  (`translate(x,y) scale(1/k)`).
- Data lives in **Firestore** (project `wwsc-river-map-7ab35`, compat SDK 10.12.2, anonymous auth).
  Collections: `items` (dock icons), `waypoints`, `ink` (drawings + text notes), `markx`
  (extras on Google-map markers), `notes` (section notes), `brief`, `reports`, `photos`
  (chunked over 900 kB as `id~0..n`), `comments`, `ccount`, `feed` (recent changes, 16 h),
  `bin` (recently deleted), `live` (shared GPS, own doc only), `members`, `leads`, `log`, `visits`.
  `lifesavers` (River Safety board: `d1`..`d6` per camp day, `roster` for hand-added names).
- Without Firebase the app falls back to localStorage on the device.

## Who can do what (the important part)

| Role | How | Can change |
|---|---|---|
| Viewer | opens the link | nothing (tries show a red "Log in to edit" bubble) |
| Guest | Log in (the normal login): name + department | comments only (and share own live GPS) |
| Editor | Log in → "I have an access code": first + last name + **access code** (the code gives the department) | what they put down, shared notes, comments |
| Lead | a code with role Lead (or admin taps "Make lead" in Admin → People) | everything their department put down |
| Admin | a code with role Admin, or the **emergency admin code** in the rules | everything, unlock, logs, admin page, codes |

- **Access codes** live in Firestore `codes/{CODE}` = `{name, dept, role: editor|lead|admin, fams:[race,safety,hazard,logistics,point], off, until, by, at}`.
  Admins find them under their name button → Access codes (`openAdmin("Codes")`), or home → Admin tile → Codes. Admins manage them in Admin → Codes (new, copy invite link `#join=CODE`, change, pause/turn on, delete). The rules check
  on every write that your member doc's `code` still works (exists, not `off`, not past `until`) and that your role and
  department match it, so pausing or deleting a code takes effect straight away. Admin → People → Remove logs a person out everywhere.
  Members with no working code (old logins, paused codes) drop to comments only. Groups: River Safety, H&S, Activities,
  Logistics (`GROUPS` / `GROUP_FAMS` set the starting ticks for a new code; each code's ticks are what counts).
  A code doc with no `fams` list (typed into the Firebase console by hand) gets its group's starting ticks (`codeFams` in the app,
  `groupFams` in the rules); its role is read in small letters (`codeRole`). The emergency admin code ignores capitals.
- A **person** = first + last name + department (`personKey`, stored as `pk`); the same person on
  another device can edit their own things. Each placed thing records `cr:{by,at,uid,dept,pk}`.
- The app checks permissions in `whyNot(o)` / `deny()`; the **database rules enforce the same**:
  `firebase/firestore.rules` (the emergency admin code is the placeholder `__ADMIN_CODE__`; Marcus has
  the real one). Rules are published by hand in the Firebase console → Firestore Database → Rules.
  **Never commit the real codes** (grep the diff for them before every commit).
- **What each person may place** comes from their code's `fams` ticks (`placeFams()` in the app, `deptMay` in the rules);
  `rs` = River safety kit (stop bar, throw rope, lifeguard, river entry/exit signs); `safety` = ambulance, first aid, water;
  hazards are their own group; `point` = waypoints and drawing. A code with no ticks places nothing (can still comment). Admins place anything.
  The dock only shows the tabs you may use; guests and codes with no ticks see no dock.
- Admin pages, logs and visits are admin-only in the rules.

## Testing

See `tests/README.md`. Always run the relevant tests plus `layout-audit.js` before pushing, and
`rules-test.py` after any rules change. Test against the emulator, never the real database.

## Conventions Marcus likes

- Short plain-English summaries; no jargon. Phone, iPad (mostly portrait) and laptop all matter.
- Commit messages end with the Co-Authored-By / Claude-Session lines the session gives you.

## Notes on map items (12 Dec)

Every placed icon (hazards, River Safety kit, H&S, race kit, logistics) has a Notes box on its card (`itemNoteBox`, saved as `notes` on the `items` doc), same as waypoints, landmarks and Google markers already had. Same people who can edit the icon can edit the note; others see it read-only. River mode: the tap card has the note (editable), and a new hazard asks "Add a photo or note?" (`photoAsk`). Item notes go in the PDF's Team notes column. No rules change. Test: `tests/item-notes.js`.

## Date and time on every map icon (14 Dec)

Every placed icon (not only H&S / race kit / logistics) and every waypoint has **Date and time** on its card (`tmEditor`): a camp-day
picker (`DT_DAYS`, Sat 12 to Sat 19 Dec, saved as `dt` "YYYY-MM-DD", `cleanDt`) above the time (`tm`). Picking a time fills in today's date
when today is a camp day; an empty date is highlighted (`.tmdate.need`). Map pill = "Mon 14 · 09:30" (`whenTxtIt`, `tmPill` widens).
`timed(t)` replaced the old `TIMED` list (all item types now). No rules change. Test: `tests/item-dates.js`.

## Points A to N (16 Dec)

Marcus's lettered points from two marked Google Maps printouts are landmarks in their own layer `points` ("Points A to N", last in `LAYERS`),
kind `letter` (red circle with the letter `ltr`, label "Point X", always shown, `lv:1`). All sit on the river line `P` (Marcus, 16 Dec: "shift them to the river"):
A to F from just below Rapid 0 to Extraction 2 (spaced along the river the same way as on his close-up photo, 16 Dec), G to J past Murni, K below the expressway (faded, `fade:true`), L, M, N bunched at Nomad camp
(river distance 2015 / 2045 / 2075 units). First placed from photos of his printouts, then snapped to the nearest river point. Test: `tests/points-a-n.js`.

## Lifesavers board (River Safety)

Red **Lifesavers** button in the header opens a full-screen board (`#lsv`, code block `var lsv=(function(){...`).
Also opens from `#lifesavers` in the URL.
- On phones the list is a drawer (pull the handle up/down, tap it to open/close; it shrinks while you place someone).
- Personnel tab: drag lifesavers onto river positions (Upstream, Last man, Downstream) and the 23 tribes, per camp day
  (Day 1 to Day 6 = Mon 14 to Sat 19 Dec 2026). Tap a name, then tap a box, also works (phones).
- Equipment tab: 9 throw bags (TB1..TB9) and 2 Klymits (K1, K2, `img/klymit.png`) dragged onto lifesavers.
- River runs strip = the blue rows of the Google Sheet "2026 WWSC Schedule", Draft 3 (hard-coded in `RUNS`).
- Staff list hard-coded from the All Staff RSVP (`BASE`, with days each person said No). Hand-added names go in `lifesavers/roster`.
- Camp-level boxes (Marcus, 14 Dec): Juniors / Youngies / Seniors camp above each camp's tribes, for people whose camp is known but not their tribe yet (`CAMPB`, stored as `camp:jr|yg|od`, `.lcamp`). Oldies is shown as Senior/Seniors.
- Anyone with a River Safety code (editor or lead) and admins can change it (Marcus, 14 Dec; guests who typed River Safety can't) (`canEdit()` in the app, `rsBoard()` in the rules). Changes go to the
  board's own log and the admin log (`act: "lifesavers"`), not to Recent changes.
- CSS classes are prefixed (`lchip`, `lsub`...) because the app already uses `.chip`, `.sub`, `.ro`.
- Test: `tests/lifesavers.js`.

## Schedule + Up next (Dec 2026)

`var sched=(function(){...` (end of the script). Reads the Google Sheet "2026 WWSC Schedule", tab **2026 (3rd Dra)**
(gid `366734477`, anyone with the link can view) as CSV straight from the browser when the app opens, every 5 minutes,
and when the tab comes back; keeps the last good copy in localStorage (`kestrel-sched`) for no-signal use.
If Marcus makes a new draft tab, change `GID`. `parse()` finds the "Day / Time" header row and the two
"Latest Itinerary" columns (JuYo = Junior & Youngies at Murni, Edge = seniors at Nomad); half-hour rows with the same first line are joined.
Staff prep days (Sat 12, Sun 13) are typed in `PREP`, lorry times in `LOADS` (from Marcus's screenshots).
River activities are picked by the `RIVER` keyword test. `LOADS` and the sheet's lorry rows (`lorries()`) still feed Up next and the Next lorry card; the Lorries tab was removed (Marcus, 10 Dec).
**Camp schedule / River Safety switch** (`.scface`, `setFace`, saved as `kestrel-sched-face`): each slot is its own little flip card (`.scfc`, front = camp row, back = River Safety row, rotateX), flipped one after another top to bottom (cascade, `--d` delay, last one starts by ~0.6 s; Marcus, 10 Dec): River Safety (`RSD`, per date 12 to 19 Dec, rows tagged b / m (Murni) / n (Nomad) / side group) is on the back, slot for slot. Front and back share one grid cell, so they always have the same time, place and height (Marcus, 10 Dec: grid lines follow the camp schedule). Blue = River Safety does the same as the campers (camp wording, or River Safety wording when it has a headcount in brackets; an item whose text is `=` follows the camp plan), yellow = different (River Safety wording, camp activity faint on the right in at most 3 words, `sum3`; same = matching `sum3`, `sameAs`), grey Free = nothing ("Free time · Receive tasking from Luke / other departments" when the campers are busy). A slot that is free at this camp but busy at the other shows the other camp's item with an Edge / JuYo tag (`CTAG`, `CAMPOF`); a leading JuYo/Edge in a title also becomes a tag. Two white diagonal stripes with a see-through dark blue outline cut across the top-right corner (`RSX` svg, `.rsx`, row class `cr`) of slots where the campers are in the river (`isRiver` on the camp row), on both the camp and River Safety sides; none on the prep days. Same thing under another name counts as same: travel = lorry / bus / pick-up (`MOVE`), Egg Race = Geruntum River Race (alias at the top of `SUMK`, Marcus, 10 Dec). Schedule titles are shown in Title Case (`tc`, display only; Marcus, 10 Dec). No ↳ "still going" repeats: an item already shown in an earlier slot is not repeated, and items that happen during a longer one are indented under it (`rsList`, `.rsi.nest`; Marcus, 10 Dec). River Safety items outside every camp slot (e.g. before the campers arrive) get their own yellow rows, camp side "Not on the camp schedule" (`xRow`, 14 Dec). Mon 14 plan retyped from Marcus's 14 Dec message. Sun 13 orientation rehearsal has Nomad / Murni group rows (side groups `on` / `om`); a side-group row with the same start and end as a whole-team (`b`) row is a split of it and doesn't make the slot yellow (`isSplit`; Marcus, 13 Dec). Top boxes (`topCards`): Next for River Safety (left) + Next for the campers (right, replaced Next lorry); same thing at the same time, or River Safety free while campers are busy, joins them into one box (`.scup.join`). Wording conventions (Marcus, 10 Dec): River Safety team breakfast/lunch/dinner (N), Travel to X (N), River Safety Debrief + Planning Meeting, Scout …; headcount on every item that has one. Follows the JuYo / Edge tab: JuYo = River Safety at Murni (b + m), Edge = at Nomad (b + n), never both. No attendance strip or Who's here (removed 10 Dec; the roster `RSR` is still in the code). Typed in from Marcus's River Safety images of 9 Dec; the sheet's River Safety column is empty. Up next strip = `#upnext` inside the header plate (hidden on
screens under 500 px tall); tap it, the home Schedule tile, or `#schedule` opens the board `#sch`. `sched.mount(el)` draws the
board into any element (for a future dashboard tab). Test: `tests/schedule.js` (no database needed).

## Hourly sheet check (11 Dec, until Sat 19 Dec)

- **GitHub Action** `.github/workflows/sheet-watch.yml` runs `tools/sheet_watch.py` every hour (free, no Claude): reads the
  sheet tab (gid `366734477`, now named "2026 (4th Dra)", which also has a **River Safety** column), keeps the camp columns,
  the River Safety column, the draft label and the tab list, and compares them with last hour's copy. It force-pushes
  `watch/status.json` (`{checked, changedAt, rsChangedAt}`), `watch/changes.json` (newest first, with diff lines) and
  `watch/baseline.json` to the **`sheet-watch`** branch (one commit; its own netlify.toml tells Netlify to skip it).
- The app reads `status.json` from raw.githubusercontent.com (`loadWatch`); the River Safety side of the Schedule shows
  "River Safety plan · updated `RS_UPD` · sheet checked HH:MM · no changes", or "changes found, updating soon" when
  `rsChangedAt` (last River Safety column edit) is later than `RS_SYNC` (`rsSt`). Camp edits, draft date and tab names never show there.
- GitHub's hourly cron never fired (12 Dec), so the Claude scheduled runs start the check themselves
  (`POST .../actions/workflows/sheet-watch.yml/dispatches` with `ref=main`, wait ~60 s, then read status).
- **Changed recently** (Marcus, 12 Dec): a purple tag (`.scc`, `NEWTAG`) for 24 h after a change. Camp rows: from
  `changes.json` (`loadChanges`, `CHG`, `campNew`: day + time + JuYo/Edge cell that changed). River Safety items: the
  optional 6th value of an `RSD` row = ISO time of the sheet change (`rsNew`); set it on every row you add or change.
- The sheet's River Safety column was filled from the older 10 Dec plan (before the v1.2.5 clean-up: 7:15 briefings,
  9 @ Murni, "Standby", "help with Electives"...). Kestrel's `RSD` is newer; only **new** edits in that column count.
- Claude's hourly scheduled task: read `status.json` + `changes.json`; nothing newer than the last review → stop. River Safety
  changes → update `RSD` in Marcus's wording, bump `RS_UPD` + `RS_SYNC`, test, PR. Camp changes → check blue / yellow
  matching only. Last review time is kept in project memory (`sheet-watch.md`).

## Usage counter (12 Dec)

Firestore free-plan limits are per day (50k reads, 20k writes; midnight to midnight Pacific = 4 PM to 4 PM MYT); Marcus has no console login here and the plan (Spark/Blaze) is unknown.
Each logged-in device counts its own reads (server snapshot doc changes, gets) and writes (`useHook` patches the compat Query/DocumentReference/CollectionReference prototypes) and adds them every 10 min and when hidden to `ccount/use-YYYY-MM-DD` (Pacific date) = `{r, w, d, at}` (`useFlush`). No rules change (ccount is already writable by members). Viewers aren't counted, so it's a floor.
`python3 tools/usage_check.py [day]` signs in anonymously and prints the totals and % of the limits. Test: `tests/usage-counter.js`.

## River mode buttons (12 Dec)

Four big buttons (`RV_BTNS`): Hazard (`HAZ_TYPES`), River Safety (`RS_TYPES`: stop, throw rope, lifeguard, entry, exit),
Activities (`ACT_TYPES`: game station, tribe flag, start, finish), Waypoint. No Transport / lorry / H&S in River mode (Marcus).
Pickers still only show what the person's code may place. Test: `tests/river-mode-buttons.js`.

## Radar (live locations)

Home tile **Radar** (or `#radar` in the URL) opens a dark full-screen view (`body.radarmode`, `#radar`,
code block `/* ---------- Radar:`): only the rivers and everyone sharing from River mode (`live` collection). Landmarks, icons and the
map buttons are hidden. Range rings in metres and a faint sweep that turns every 8 s (`rdFrame`, wedge `#rdSweep .rdsw`), both drawn inside the map svg behind the rivers (`#rdRings`; Marcus, 8 Dec: subtle, it took too much attention) and pinned to the middle of both rivers (`rdWC`), so they move with the map, never with the screen or a phone; soft pings as it passes. The list (`#rdList`) folds into a bar: tap its header (`rdHead`, saved as `kestrel-rdlist`) or swipe it down/up on phones; list of people with
river + section; tap a name to go to them. Dots fade in steps by time since the last update (`liveAge`, classes `a0`..`a4`: under 5 min bright, 5-10 a little dimmer, 10-15 greyer, 15-30 darker, 30+ fully grey); from 5 min (`LIVE_STALE`) they say "last seen X min ago"; dots stay 6 h (`LIVE_MAX`)
unless the person leaves River mode. Anyone who can open the app can view it (rules already allow reading `live` when signed in).
**Hazards view** (8 Dec): the home Hazards tile (or `#hazards`) opens the same radar with `body.radarhaz` (`enterRadar("haz")`, `rdHaz`): hazards are yellow diamonds in `#gRdHaz` (taps go through `endPtr`, because the svg captures the pointer), a card with type, place, note, photo, Show on map (`exitRadar(true)` stays on the map), the hazard list, and a Strainer photos link (`home.gallery("Strainer")`). Test: `tests/hazards-gallery.js`.
Test: `tests/radar.js`. Tour step 2 and the River mode tour show a radar sweep (`artRadar`).

## Home page (dashboard, Dec 2026)

Opens first after the loading screen (`var home=(function(){...`, end of the script, CSS `#home`, `.hview`). Dark, hard lines.
Big **Open map** tile (mini map of both rivers and the entry (blue) and exit (yellow) arrows, hazards and live dots; no "things placed" count (Marcus, 8 Dec), plus a River mode button that opens the map in River mode), stats (Up next from `sched.next()`, people live on the river,
hazards), then tiles: Lifesavers, Schedule, Radar, Latest briefing (newest `reports` doc), Gallery (`#hgal`: every photo on icons,
waypoints and marker notes; tap = photo viewer, pin = show on map; type chips All / All hazards / each type, `gallery(filter)`), People (`#hppl`), Recent changes, Admin. Profile button top right.
Locked tiles are dashed with a lock: People needs a login, Admin needs an admin. `#map` in the URL skips home; the map header's **Home**
button (`#bHome`, it replaced the Radar button, 8 Dec), the logo and ☰ → Home bring it back. Radar is opened from home.
Theme: home, Gallery and People are light by day and dark after sunset at Gopeng (`sunTimes`, `isDark`); the Auto / Light / Dark button
(`.hthm`, kept in localStorage `kestrel-theme`) overrides it. The map, boards and Radar keep their own looks. Lifesavers / Schedule / Gallery / People lie on top of home; Radar hides it and comes back to it.
**River mode is remembered**: left on, Kestrel reopens straight into River mode, skipping home (`geroh-river` timestamp, 12 h; test `tests/river-resume.js`). **Swipe-down** closes the phone item card (`swipeSheet`, test `tests/swipe-drawers.js`). Gallery has one **Filter** button with a menu: sort (newest, oldest, type, department), type, department.
**People list** = Firestore `people/{uid}` = `{name, dept, role, at, pk}` (never the code). Each device writes its own line when the app
opens and on login (`pubMe`), deletes it on logout; Admin → Remove deletes it; admins fill in older members (`backfillPeople`).
Rules: readable by members (guests too), not by viewers. Test: `tests/home.js`. Older tests skip home (`window.__noHome` from `cdn-shim.js`).

## Pipeline

1. **Staff ↔ tribe assignments**: built as the Lifesavers board (see above), PR from `claude/project-thread-uandb6`.
   Still open with Marcus: show assigned staff on the map by each tribe's flag? Put it in the PDF?
2. Done: Stop icon (Race kit), Change button, department placing, live GPS (`live`), Geruntum river + Geroh/Geruntum switch.

## Geruntum map (built: 4 sections, Lunch Spot 1 -> river mouth at the Gathering Point, ~530 m)

`RIVERS` holds both rivers; `useRiver(k)` swaps the globals `P`, `SECS`, `CUM`, `TOTAL` and the fit box; `switchRiver(k)`
rebuilds the strip. Both rivers are always drawn. River mode switches to the river you're standing on.
Sections: 20 m start buffer below Lunch Spot 1, the middle split in half, 70 m finish buffer above the mouth (Marcus).

Original brief:

Marcus wants a second map for **Sg Geruntum**, switchable with Geroh (a Geroh / Geruntum switch),
with the same tools: sections, section strip, icons, comments, photos, River mode, PDF.
- Drop-off: **Geruntum Gathering Point** (in `LAYERS` → extraction points, x≈2024, y≈-141).
- They **hike up the river** to the **old lunch spot** (`Lunch Spot 1`, upper layer, x≈1941, y≈-374),
  then **tube back down** Sg Geruntum to the Gathering Point.
- River line: `Sg Geruntum` in the `rivers` layer. Nearby: Geruntum River Right Road,
  Geruntum River Right Hijau Trail, The Dip Parking Spot, other Upper Geroh landmarks.
- Sections: no points given yet. Split into equal sections that Marcus can rename.
- Keep everything already placed on Geroh untouched. Things on the new map need to know which
  map they belong to.

## Geruntum rapid stars (12 Dec)

Isaac Ret walked Geruntum on 12 Dec and dropped GPS waypoints with photos (his notes: Rapid #1 .. 6.2).
They are now 7 landmarks "Geruntum Rapid 1, 2, 2.1, 2.2, 3, 4, 5" (orange stars, tags R1..R5), numbered upwards from the river mouth (Marcus),
at the end of the `upper` layer (`upper:16`..`upper:22`; append new ones at the end, markx is keyed by index). Every star sits IN the river (Marcus):
each GPS spot snapped to the nearest point on the Sg Geruntum line (R1 at its own height, to keep the order). Then spread evenly (Marcus, 13 Dec): R1 and R5 stay, the five between are equally spaced along the river (~53 m apart). Isaac's labels -> stars:
1->1, 2->2, 3->2.1, 4->2.2, 5->3, 6->4, 6.2->5. His "Rapid 2.2" pin (GPS ~600 m off) is left as a waypoint. The first time an admin opens the app, `gruMove()`
moves each waypoint's photos onto its star (markx) and sends those 7 waypoints and 3 blank pins (`GRX`) to Recently deleted; then it does nothing.
Originals also backed up in project files `geruntum-waypoints/backup/`. Test: `tests/geruntum-rapids.js` (needs `ADMIN_CODE`).
