"""5락실 build.py 안의 스크립트 글(…_JS)이 문법에 맞는지. 파이썬 글 안에 있어 다른 시험으로는 오타가 드러나지 않는다."""
import importlib.util
import json
import shutil
import subprocess
import unittest
from pathlib import Path

PG = Path(__file__).resolve().parents[1] / "playground"
spec = importlib.util.spec_from_file_location("pg_build_syntax", PG / "build.py")
pg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pg)

RUN = "const vm=require('vm'),o=JSON.parse(require('fs').readFileSync(0,'utf8')),bad={};for(const k in o)try{new vm.Script(o[k])}catch(e){bad[k]=e.message}console.log(JSON.stringify(bad))"


@unittest.skipUnless(shutil.which("node"), "node 없음")
class InlineScriptSyntaxTest(unittest.TestCase):
    def test_inline_scripts_parse(self):
        src = {k: v for k, v in vars(pg).items() if k.endswith("_JS") and isinstance(v, str)}
        self.assertIn("VOTE_JS", src)
        r = subprocess.run(["node", "-e", RUN], input=json.dumps(src), capture_output=True, text=True, timeout=60)
        self.assertEqual(json.loads(r.stdout), {})


if __name__ == "__main__":
    unittest.main()
