#!/usr/bin/env python3
"""Hourly check of the WWSC schedule sheet (run by .github/workflows/sheet-watch.yml). Free: no Claude, no Firebase.

Reads the tab Kestrel uses and keeps the parts Kestrel cares about: camp columns (JuYo / Edge), the River Safety
column, the draft label and the list of tabs. Compares them with the previous hour's copy and writes into OUT_DIR
(pushed to the sheet-watch branch):
  status.json   - small, read by the app: {checked, changedAt, rsChangedAt}
                  rsChangedAt = last time the River Safety column changed
  changes.json  - newest first: [{at, what:[...], diff:[lines]}], last 60 changes
  baseline.json - the sheet as read now (next hour compares with it)
Usage: sheet_watch.py OLD_DIR OUT_DIR   (OLD_DIR holds last hour's baseline.json / changes.json / status.json, may be empty)
"""
import csv, datetime, difflib, hashlib, io, json, re, sys, urllib.request

SHEET = "14fxoOIiczZqpHxFqy1uUbXFQefCmScc6Uh_ZZj3J0XE"
GID = "366734477"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "kestrel-sheet-watch"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf-8")


def clean(x):
    return re.sub(r"[ \t]+", " ", (x or "").replace("\r", "")).strip()


def extract(text):
    rows = list(csv.reader(io.StringIO(text)))
    hi = next(i for i, r in enumerate(rows) if len(r) > 1 and r[0].strip() == "Day" and r[1].strip() == "Time")
    head = [c.strip() for c in rows[hi]]
    it = [i for i, c in enumerate(head) if c.startswith("Latest Itinerary") or c == "Itinerary"]
    rs = next((i for i, c in enumerate(head) if c.lower() == "river safety"), None)
    draft = next((clean(r[0]) for r in rows[:hi] if r and r[0].lower().startswith("draft")), "")
    camp, river, day = [], [], ""
    for r in rows[hi + 1:]:
        r = r + [""] * (len(head) - len(r))
        if r[0].strip() and not r[1].strip():
            day = clean(r[0])  # day heading row (e.g. Monday)
        d, t = clean(r[0]) or day, clean(r[1])
        jy = clean(r[it[0]]) if len(it) > 0 else ""
        ed = clean(r[it[1]]) if len(it) > 1 else ""
        if jy or ed:
            camp.append(f"{d} | {t} | JuYo: {jy} || Edge: {ed}")
        if rs is not None and clean(r[rs]):
            river.append(f"{d} | {t} | {clean(r[rs])}")
    return {"draft": draft, "camp": camp, "rs": river}


def tabs():
    try:
        return sorted(set(re.findall(r'name: "([^"]+)"', get(f"https://docs.google.com/spreadsheets/d/{SHEET}/htmlview"))))
    except Exception:
        return None


def load(path, default):
    try:
        return json.load(open(path))
    except Exception:
        return default


def main(old_dir, out_dir):
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    snap = extract(get(f"https://docs.google.com/spreadsheets/d/{SHEET}/export?format=csv&gid={GID}"))
    snap["tabs"] = tabs()
    old = load(f"{old_dir}/baseline.json", None) or snap
    if snap["tabs"] is None:
        snap["tabs"] = old.get("tabs")
    log = load(f"{old_dir}/changes.json", [])
    st = load(f"{old_dir}/status.json", {})
    what, diff = [], []
    for k, name in (("rs", "River Safety column"), ("camp", "camp schedule")):
        d = [l for l in difflib.unified_diff(old.get(k, []), snap[k], lineterm="", n=0) if not l.startswith(("---", "+++", "@@"))]
        if d:
            what.append(name)
            diff += [f"[{name}] {l}" for l in d[:80]]
    if old.get("draft") != snap["draft"]:
        what.append("draft label")
        diff.append(f"[draft] {old.get('draft')} -> {snap['draft']}")
    if old.get("tabs") and snap["tabs"] and old["tabs"] != snap["tabs"]:
        what.append("tabs")
        diff.append(f"[tabs] {old['tabs']} -> {snap['tabs']}")
    status = {"checked": now, "changedAt": st.get("changedAt"), "rsChangedAt": st.get("rsChangedAt"), "draft": snap["draft"]}
    if what:
        log = ([{"at": now, "what": what, "diff": diff}] + log)[:60]
        status["changedAt"] = now
    # only edits to the River Safety column need Kestrel's River Safety plan updated (draft date / tab names don't)
    status["rsChangedAt"] = next((c["at"] for c in log if "River Safety column" in c.get("what", [])), None)
    for name, obj in (("status", status), ("changes", log), ("baseline", snap)):
        json.dump(obj, open(f"{out_dir}/{name}.json", "w"), indent=1, ensure_ascii=False)
    print(json.dumps({**status, "what": what}, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
