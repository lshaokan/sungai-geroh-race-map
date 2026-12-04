# View everyone mode, database side: someone who only opened the link (signed in anonymously, never logged in)
# can read the whole plan but can't add, change or delete anything in any collection, and can't read admin-only data.
# Run against the emulator:  python3 view-everyone-rules.py   (no codes needed)
import json, urllib.request, urllib.error
AUTH = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake"
BASE = "http://127.0.0.1:8081/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents"
op = urllib.request.build_opener(urllib.request.ProxyHandler({}))
def req(m, url, body=None, tok=None):
    h = {"Content-Type": "application/json"}
    if tok: h["Authorization"] = "Bearer " + tok
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, headers=h, method=m)
    try:
        with op.open(r) as f: return f.status
    except urllib.error.HTTPError as e: return e.code
def val(v):
    if isinstance(v, bool): return {"booleanValue": v}
    if isinstance(v, (int, float)): return {"doubleValue": v}
    if isinstance(v, dict): return {"mapValue": {"fields": {k: val(x) for k, x in v.items()}}}
    return {"stringValue": str(v)}
def F(d): return {"fields": {k: val(x) for k, x in d.items()}}
def user():
    with op.open(urllib.request.Request(AUTH, data=b'{"returnSecureToken":true}', headers={"Content-Type": "application/json"})) as f:
        d = json.loads(f.read()); return d["idToken"], d["localId"]

res = []
def check(name, got, want):
    ok = (got == 200) == want; res.append(ok)
    print(("PASS " if ok else "FAIL ") + name + f"  (http {got}, expected {'allowed' if want else 'refused'})")

viewer, vu = user()
cr = {"by": "Aisha Rahman", "at": 1, "uid": "someone", "dept": "Logistics", "pk": "aisha_rahman_logistics"}
seed = {
  "items/s1": {"type": "tube", "x": 1, "y": 1, "cr": cr}, "waypoints/s1": {"name": "Rapid A", "x": 1, "y": 1, "cr": cr},
  "ink/s1": {"kind": "text", "text": "hi", "x": 1, "y": 1, "cr": cr}, "markx/s1": {"notes": "n"}, "notes/s1": {"t": "n"},
  "brief/s1": {"at": 1}, "reports/s1": {"at": 1}, "photos/s1": {"d": "x"}, "comments/s1": {"on": "item:s1", "t": "c", "cr": cr},
  "ccount/all": {"n": {"item:s1": 1}}, "feed/s1": {"at": 1, "act": "added"}, "bin/s1": {"at": 1}, "live/someone": {"x": 1, "y": 1, "at": 1},
  "members/someone": {"name": "Aisha Rahman", "dept": "Logistics"}, "leads/aisha_rahman_logistics": {"dept": "Logistics"},
  "log/s1": {"uid": "someone", "act": "x"}, "visits/s1": {"uid": "someone", "at": 1},
}
for p, d in seed.items(): assert req("PATCH", f"{BASE}/{p}", F(d), "owner") == 200, p   # "owner" skips the rules (emulator only)

plan = ["items", "waypoints", "ink", "markx", "notes", "brief", "reports", "photos", "comments", "ccount", "feed", "bin", "live"]
for col in plan:
    doc = "all" if col == "ccount" else "someone" if col == "live" else "s1"
    check(f"viewer reads {col}", req("GET", f"{BASE}/{col}/{doc}", None, viewer), True)
    check(f"viewer lists {col}", req("GET", f"{BASE}/{col}", None, viewer), True)
    check(f"viewer adds to {col}", req("PATCH", f"{BASE}/{col}/v-{col}", F({"x": 1, "y": 1, "at": 1, "type": "tube"}), viewer), False)
    check(f"viewer changes {col}", req("PATCH", f"{BASE}/{col}/{doc}?updateMask.fieldPaths=x", F({"x": 99}), viewer), False)
    check(f"viewer deletes {col}", req("DELETE", f"{BASE}/{col}/{doc}", None, viewer), False)
check("viewer shares own location", req("PATCH", f"{BASE}/live/{vu}", F({"x": 1, "y": 1, "at": 1}), viewer), False)
check("viewer comments", req("PATCH", f"{BASE}/comments/vc", F({"on": "item:s1", "t": "hi", "cr": {"by": "V", "at": 1, "uid": vu}}), viewer), False)
for col in ["members", "log", "visits"]:
    check(f"viewer lists {col} (admin only)", req("GET", f"{BASE}/{col}", None, viewer), False)
check("viewer reads someone's member record", req("GET", f"{BASE}/members/someone", None, viewer), False)
check("viewer reads leads (needed to show lead badges)", req("GET", f"{BASE}/leads/aisha_rahman_logistics", None, viewer), True)
check("viewer makes someone a lead", req("PATCH", f"{BASE}/leads/x", F({"dept": "Logistics"}), viewer), False)
check("viewer edits the log", req("PATCH", f"{BASE}/log/s1", F({"uid": vu, "act": "y"}), viewer), False)
check("viewer writes own visit (allowed, for the visit log)", req("POST", f"{BASE}/visits", F({"uid": vu, "at": 1}), viewer), True)
check("not signed in at all reads plan", req("GET", f"{BASE}/items/s1"), False)
print(f"\n{sum(res)}/{len(res)} passed")
