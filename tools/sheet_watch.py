#!/usr/bin/env python3
"""Hourly check of the WWSC schedule sheet (run by .github/workflows/sheet-watch.yml).

Reads the tab Kestrel uses, keeps the parts Kestrel cares about (camp columns + River Safety column, the
draft label and the list of tabs), and compares them with watch/synced.json on main (what Kestrel was last
matched to). Writes into OUT_DIR:
  status.json   - small: {checked, changed: [...], draft, tabs}  (the app shows "sheet checked HH:MM")
  snapshot.json - the full extracted sheet now (copy it to watch/synced.json after updating Kestrel)
No Claude, no Firebase: free. Usage: sheet_watch.py SYNCED_JSON OUT_DIR
"""
import csv, hashlib, io, json, re, sys, urllib.request, datetime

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
        d = clean(r[0]) or day
        t = clean(r[1])
        jy = clean(r[it[0]]) if len(it) > 0 else ""
        ed = clean(r[it[1]]) if len(it) > 1 else ""
        if jy or ed:
            camp.append(f"{d} | {t} | {jy} || {ed}")
        if rs is not None and clean(r[rs]):
            river.append(f"{d} | {t} | {clean(r[rs])}")
    return {"draft": draft, "camp": camp, "rs": river}


def tabs():
    try:
        h = get(f"https://docs.google.com/spreadsheets/d/{SHEET}/htmlview")
        return sorted(set(re.findall(r'name: "([^"]+)"', h)))
    except Exception:
        return None


def digest(lines):
    return hashlib.sha1("\n".join(lines).encode()).hexdigest()[:12]


def main(synced_path, out_dir):
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    snap = extract(get(f"https://docs.google.com/spreadsheets/d/{SHEET}/export?format=csv&gid={GID}"))
    snap["tabs"] = tabs()
    snap["hash"] = {"camp": digest(snap["camp"]), "rs": digest(snap["rs"])}
    try:
        old = json.load(open(synced_path))
    except Exception:
        old = None
    changed = []
    if old is None:
        changed.append("no baseline yet")
    else:
        for k in ("rs", "camp"):
            if old.get("hash", {}).get(k) != snap["hash"][k]:
                changed.append({"rs": "River Safety column", "camp": "camp schedule"}[k])
        if old.get("draft") != snap["draft"]:
            changed.append("draft label")
        if snap["tabs"] is not None and old.get("tabs") is not None and snap["tabs"] != old["tabs"]:
            changed.append("tabs")
    status = {"checked": now, "changed": changed, "draft": snap["draft"], "tabs": snap["tabs"], "hash": snap["hash"]}
    json.dump(status, open(f"{out_dir}/status.json", "w"), indent=1, ensure_ascii=False)
    json.dump(snap, open(f"{out_dir}/snapshot.json", "w"), indent=1, ensure_ascii=False)
    print(json.dumps(status, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
