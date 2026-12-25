"""Archive creation is append-only and rejects mixed capture days."""
from pathlib import Path
import json
import sys
import tempfile
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'pipeline'))
import baseline


class BaselineTests(unittest.TestCase):
    def test_archive_never_overwrites_and_has_content_hashes(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            data=Path(directory)
            for name in baseline.FILES:
                (data/name).write_bytes((baseline.ROOT/'data/baselines/2026-12-22-pre-transition'/name).read_bytes())
            out=baseline.freeze(data,'test-release')
            before=(out/'manifest.json').read_bytes()
            with self.assertRaises(FileExistsError):
                baseline.freeze(data,'test-release')
            self.assertEqual(before,(out/'manifest.json').read_bytes())
            self.assertEqual(len(json.loads(before)['files']),3)
            summary=json.loads((data/'crash-summary.json').read_text())
            summary['captured_at']='2025-01-01T00:00:00Z'
            (data/'crash-summary.json').write_text(json.dumps(summary))
            with self.assertRaises(ValueError):
                baseline.freeze(data,'mixed-release')
            self.assertFalse((data/'baselines/mixed-release').exists())


if __name__=='__main__':
    unittest.main()
