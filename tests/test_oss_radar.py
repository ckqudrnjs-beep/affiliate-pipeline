import datetime as dt
import json
import pathlib

from pipeline import oss_radar as r

TODAY = dt.date(2026, 12, 21)


def item(name, stars=500, spdx="MIT", created="2026-11-01", pushed="2026-12-20"):
    return {"full_name": name, "html_url": f"https://github.com/{name}", "stargazers_count": stars,
            "license": {"spdx_id": spdx} if spdx else None, "created_at": created + "T00:00:00Z",
            "pushed_at": pushed + "T00:00:00Z", "description": "a | b\nc"}


def cfg():
    return {"pushed_days": 45, "new_days": 120, "per_query": 6, "per_area": 2,
            "areas": [{"key": "game", "name": "게임", "queries": [{"q": "x", "stars": 100}, {"q": "y"}]},
                      {"key": "video", "name": "영상", "queries": [{"q": "z"}]}],
            "known": {"in_use": ["Known/One"], "rejected": [], "held": []}}


def test_verdict():
    assert r.verdict("MIT")[0] == "OK"
    assert r.verdict("AGPL-3.0")[0] == "NO"
    assert r.verdict("GPL-3.0")[0] == "조건"
    assert r.verdict("NOASSERTION")[0] == "확인"
    assert r.verdict(None)[0] == "확인"


def test_query_has_filters():
    q = r.build_query("topic:threejs", 200, dt.date(2026, 11, 1))
    assert "stars:>=200" in q and "pushed:>=2026-11-01" in q and "fork:false" in q and "archived:false" in q


def test_collect_skips_known_and_survives_errors():
    calls = []

    def fake(q, n, token):
        calls.append(q)
        if q.startswith("y"):
            raise RuntimeError("boom")
        if q.startswith("z"):
            return [item("Vid/A", spdx="AGPL-3.0"), item("Vid/B")]
        return [item("Known/One"), item("Game/Big", 9000, created="2020-01-01"), item("Game/Young", 800, created="2026-12-10")]

    found, stats = r.collect(cfg(), TODAY, "t", search=fake, sleep=lambda s: None)
    assert stats == {"queries": 3, "errors": 1, "known": 1}
    assert [i["full_name"] for i in found["game"]][0] == "Game/Young"  # 젊고 빨리 큰 것 먼저
    assert found["video"][-1]["full_name"] == "Vid/A"  # AGPL 은 뒤로


def test_pick_seen_and_dedupe():
    found = {"game": [item("A/a"), item("B/b"), item("C/c")], "video": [item("A/a"), item("D/d")]}
    picked, skipped = r.pick(found, {"b/b": "2026-12-14"}, 2)
    assert [i["full_name"] for i in picked["game"]] == ["A/a", "C/c"]
    assert [i["full_name"] for i in picked["video"]] == ["D/d"]
    assert skipped == 1


def test_prune_seen():
    s = r.prune_seen({"old/x": "2026-10-01", "new/y": "2026-12-14", "bad/z": "x"}, TODAY)
    assert s == {"new/y": "2026-12-14"}


def test_render_escapes_pipes():
    md = r.render(TODAY, cfg(), {"game": [item("A/a")], "video": []}, {"queries": 3, "errors": 0, "known": 0}, 0)
    assert "a / b c" in md and "새 후보 없음" in md and "| OK | [A/a]" in md


def test_config_is_valid():
    c = json.loads(pathlib.Path("config/oss_radar.json").read_text(encoding="utf-8"))
    assert all(a["queries"] for a in c["areas"])
    assert len(r.known_set(c)) > 20
