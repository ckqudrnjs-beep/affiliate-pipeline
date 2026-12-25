"""numpy 같은 무거운 의존성은 쇼츠 워크플로에만 설치된다.
daily·youtube 등 가벼운 워크플로도 같은 테스트 전체를 돌리므로, numpy 를 쓰는 테스트는
반드시 skipUnless 로 감싸야 한다 (안 그러면 그 워크플로가 통째로 실패한다. 2026-11-19 사례)."""
import ast
import pathlib
import unittest

HEAVY = {"numpy", "PIL"}  # 2026-11-23: PIL 도 (test_yt_extras 사례)


def _imports_heavy(fn):
    for n in ast.walk(fn):
        if isinstance(n, ast.Import) and any(a.name.split(".")[0] in HEAVY for a in n.names):
            return True
        if isinstance(n, ast.ImportFrom) and (n.module or "").split(".")[0] in HEAVY:
            return True
    return False


def _guarded(decos):
    return any("skip" in ast.unparse(d) or "NEED_" in ast.unparse(d) for d in decos)


class HeavyDepsGuardTest(unittest.TestCase):
    def test_numpy_tests_are_guarded(self):
        bad = []
        for f in sorted(pathlib.Path(__file__).parent.glob("test_*.py")):
            tree = ast.parse(f.read_text(encoding="utf-8"))
            for cls in [n for n in tree.body if isinstance(n, ast.ClassDef)]:
                if _guarded(cls.decorator_list):
                    continue
                for fn in cls.body:
                    if isinstance(fn, ast.FunctionDef) and _imports_heavy(fn) and not _guarded(fn.decorator_list):
                        bad.append(f"{f.name}::{cls.name}.{fn.name}")
        self.assertEqual(bad, [], "numpy·PIL 을 쓰는 테스트에 @NEED_RENDER 또는 @unittest.skipUnless(...) 를 붙이세요")

    def test_no_pytest_import(self):
        """가벼운 워크플로에는 pytest 가 없다. import 하면 그 파일이 통째로 오류가 되고,
        함수식 테스트는 unittest discover 가 돌리지도 않는다 (2026-12-25 할머니 텃밭 사례)."""
        bad = []
        for f in sorted(pathlib.Path(__file__).parent.glob("test_*.py")):
            for n in ast.walk(ast.parse(f.read_text(encoding="utf-8"))):
                if (isinstance(n, ast.Import) and any(a.name.split(".")[0] == "pytest" for a in n.names)) or \
                        (isinstance(n, ast.ImportFrom) and (n.module or "").split(".")[0] == "pytest"):
                    bad.append(f.name)
                    break
        self.assertEqual(bad, [], "테스트는 unittest.TestCase 로 쓰세요 (pytest import 금지)")


if __name__ == "__main__":
    unittest.main()
