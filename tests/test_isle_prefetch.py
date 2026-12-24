"""약한 기기가 첫 화면에서 미리 받는 목록(island.js PRE_*)이 실제 파일·꼬리표와 같은지. 어긋나면 같은 그림을 두 번 받는다."""
import json
import re
from pathlib import Path

APP = Path(__file__).resolve().parents[1] / "playground/static/duel-app"


def test_prefetch_list_matches_files_and_tags():
    src = (APP / "island.js").read_text(encoding="utf-8")
    code = "\n".join(line for f in APP.glob("island*.js") for line in f.read_text(encoding="utf-8").splitlines() if " PRE_" not in line)
    urls = [u for name in ("PRE_ALL", "PRE_M", "PRE_P") for u in json.loads(re.search(rf"const {name} = (\[.*?\]);", src).group(1))]
    assert len(urls) > 20 and len(urls) == len(set(urls))
    for u in urls:
        path, _, tag = u.partition("?v=")
        assert (APP / path).is_file(), path
        if tag:
            assert tag in code, f"꼬리표가 코드에 없음: {u}"
