import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class ApplyTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        shutil.copytree(ROOT/'data', self.root/'data')
        self.event = self.root/'event.json'

    def run_event(self, revision=0, ident="DEMO-003", request="00000000-0000-0000-0000-000000000001"):
        payload = {"request_id": request, "changes": [{"id": ident, "base_revision": revision,
                   "tags": ["romanian"], "status": "reviewed", "translation": "Example"}]}
        self.event.write_text(json.dumps({"issue": {"number": 1, "user": {"login": "tester"},
                              "body": "csango-annotation-v1\n"+json.dumps(payload)}}), encoding="utf-8")
        return subprocess.run([sys.executable, str(ROOT/'scripts/apply.py')], cwd=self.root,
                              env={**os.environ, "GITHUB_EVENT_PATH": str(self.event)}, capture_output=True)

    def test_revision_and_idempotency(self):
        self.assertEqual(self.run_event().returncode, 0)
        self.assertEqual(self.run_event().returncode, 0)
        data = json.loads((self.root/'data/annotations.json').read_text(encoding="utf-8"))
        self.assertEqual(data["version"], 1)
        self.assertEqual(data["entries"]["DEMO-003"]["revision"], 1)
        self.assertTrue(data["entries"]["DEMO-003"]["updated_at"])
        self.assertNotEqual(self.run_event(request="00000000-0000-0000-0000-000000000002").returncode, 0)

    def test_unknown_id_rejected(self):
        self.assertNotEqual(self.run_event(ident="PRIVATE").returncode, 0)


if __name__ == "__main__":
    unittest.main()
