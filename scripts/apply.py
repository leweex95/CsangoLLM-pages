"""Apply a bounded public annotation proposal to the versioned data store."""
import datetime
import json
import os
from pathlib import Path
import re
import sys

root = Path.cwd()
event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
issue = event["issue"]
body = issue.get("body") or ""
prefix = "csango-annotation-v1\n"
if not body.startswith(prefix) or len(body) > 40000:
    raise SystemExit("Invalid annotation envelope")
payload = json.loads(body[len(prefix):])
request_id = payload.get("request_id", "")
if not re.fullmatch(r"[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}", request_id):
    raise SystemExit("Invalid request ID")
changes = payload.get("changes")
if not isinstance(changes, list) or not 1 <= len(changes) <= 20:
    raise SystemExit("Invalid change count")
allowed = {x["id"] for x in json.loads((root / "data/lexicon.json").read_text(encoding="utf-8"))}
path = root / "data/annotations.json"
data = json.loads(path.read_text(encoding="utf-8"))
if any(h["request_id"] == request_id for h in data["history"]):
    print("Already applied")
    sys.exit(0)
tags = {"romanian", "non_original", "low_value", "unintelligible", "auto_labeled"}
seen = set()
now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
revisions = []
for change in changes:
    ident = change.get("id")
    if ident not in allowed or ident in seen:
        raise SystemExit("Unknown or duplicate entry")
    seen.add(ident)
    old = data["entries"].get(ident, {})
    if type(change.get("base_revision")) is not int or change["base_revision"] != old.get("revision", 0):
        raise SystemExit("Revision conflict. Refresh and reapply the changes.")
    labels = change.get("tags")
    if not isinstance(labels, list) or any(type(t) is not str or t not in tags for t in labels) or len(labels) != len(set(labels)):
        raise SystemExit("Invalid tags")
    if change.get("status") not in {"pending", "reviewed"}:
        raise SystemExit("Invalid review status")
    translation = change.get("translation")
    if not isinstance(translation, str) or len(translation) > 500:
        raise SystemExit("Invalid translation")
    record = {"tags": labels, "status": change["status"], "translation": translation,
              "updated_at": now, "revision": old.get("revision", 0) + 1,
              "reviewer": issue["user"]["login"]}
    data["entries"][ident] = record
    revisions.append({"id": ident, **record})
data["version"] += 1
data["history"].append({"request_id": request_id, "version": data["version"], "updated_at": now,
                        "issue": issue["number"], "changes": revisions})
path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
