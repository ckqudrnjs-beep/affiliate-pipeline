import json
import pathlib
import unittest

from pipeline import raksil_special


class RaksilSpecialTest(unittest.TestCase):
    def test_all_specials_load(self):
        for p in sorted(raksil_special.DIR.glob("*.json")):
            meta = raksil_special.load(p.stem)
            self.assertNotEqual(meta["key"], meta["date"])
            self.assertLessEqual(len(meta["title"]), 100)

    def test_keys_unique(self):
        keys = [json.loads(p.read_text(encoding="utf-8"))["key"] for p in raksil_special.DIR.glob("*.json")]
        self.assertEqual(len(keys), len(set(keys)))


if __name__ == "__main__":
    unittest.main()
