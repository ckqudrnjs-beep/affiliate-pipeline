"""얼음! 인형가게 로컬 검수용 서버: 빌드한 사이트 폴더를 열고 /api/ 를 흉내 낸다.

  PG_SHOW_DOWN=1 PG_NO_STATS=1 python playground/build.py /tmp/site
  python tools/dollshop/serve_local.py /tmp/site 8770

/api/score 는 이 서버가 켜져 있는 동안만 기억한다(시험으로 올린 기록이 그날 순위에 보이는지 확인용).
다른 /api/ 주소는 빈 JSON 을 돌려준다. 실제 서버 규칙(점수 상한·별명 검사)은 흉내 내지 않는다.
"""
import json
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

SCORES = {}  # (game, day) -> {nick: score}


class H(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _json(self, o, code=200):
        b = json.dumps(o, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("content-type", "application/json; charset=utf-8")
        self.send_header("content-length", str(len(b)))
        self.send_header("cache-control", "no-store")
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/score":
            q = parse_qs(u.query)
            d = SCORES.get((q.get("game", [""])[0], q.get("day", [""])[0]), {})
            return self._json([{"nick": n, "score": s} for n, s in sorted(d.items(), key=lambda x: -x[1])[:10]])
        if u.path.startswith("/api/"):
            return self._json({})
        if "." not in u.path.rsplit("/", 1)[-1] and not u.path.endswith("/"):
            self.path = u.path + ".html" + ("?" + u.query if u.query else "")  # Cloudflare Pages 처럼 /games/x → x.html
        return super().do_GET()

    def do_POST(self):
        n = int(self.headers.get("content-length") or 0)
        try:
            b = json.loads(self.rfile.read(n) or b"{}")
        except ValueError:
            b = {}
        if urlparse(self.path).path == "/api/score" and b.get("game") and b.get("nick"):
            d = SCORES.setdefault((b["game"], b.get("day", "")), {})
            d[b["nick"]] = max(d.get(b["nick"], 0), int(b.get("score") or 0))
            return self._json({"ok": True, "best": d[b["nick"]]})
        return self._json({})


if __name__ == "__main__":
    root, port = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 8770
    ThreadingHTTPServer(("127.0.0.1", port), partial(H, directory=root)).serve_forever()
