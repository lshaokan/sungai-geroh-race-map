#!/usr/bin/env python3
"""Firestore daily usage, from Kestrel's own counter (ccount/use-<Pacific date>, written by each logged-in device).
Signs in anonymously like any visitor (needs no console login) and prints today's reads/writes against the
free-plan daily limits (50k reads, 20k writes; the day runs midnight to midnight Pacific = 4 PM to 4 PM MYT).
Viewers who never log in are not counted, so treat the numbers as a floor.  Usage: python3 tools/usage_check.py [YYYY-MM-DD]"""
import json, sys, urllib.request, datetime as dt
KEY = "AIzaSyAIpfVd3TLd_X3fpVntBW8liaQTgKGyTDk"; PROJ = "wwsc-river-map-7ab35"
R_LIM, W_LIM = 50000, 20000
def req(url, data=None, tok=None):
    h = {"Content-Type": "application/json"}
    if tok: h["Authorization"] = "Bearer " + tok
    r = urllib.request.Request(url, data=json.dumps(data).encode() if data is not None else None, headers=h)
    try:
        with urllib.request.urlopen(r, timeout=30) as f: return json.load(f)
    except urllib.error.HTTPError as e:
        if e.code == 404: return None
        raise
tok = req("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + KEY, {"returnSecureToken": True})["idToken"]
day = sys.argv[1] if len(sys.argv) > 1 else (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=8)).strftime("%Y-%m-%d")
base = "https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/" % PROJ
d = req(base + "ccount/use-" + day, tok=tok)
f = (d or {}).get("fields", {})
num = lambda k: int(f.get(k, {}).get("integerValue", 0))
r, w, n = num("r"), num("w"), num("d")
live = req(base + "live?pageSize=300&mask.fieldPaths=at", tok=tok) or {}
out = {"day": day, "reads": r, "writes": w, "devices": n, "readsPct": round(100 * r / R_LIM, 1),
       "writesPct": round(100 * w / W_LIM, 1), "liveDocs": len(live.get("documents", [])),
       "counterFound": d is not None, "over50": r > R_LIM / 2 or w > W_LIM / 2}
print(json.dumps(out))
