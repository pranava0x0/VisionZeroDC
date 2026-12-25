"""Preserve a named, immutable pre-transition release; never overwrite an archive."""
from __future__ import annotations
import argparse
import datetime as dt
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = ('crash-summary.json', 'hin-corridors.json', 'hotspots.geojson')


def freeze(data_dir: Path, release: str) -> Path:
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]+', release):
        raise ValueError('Use a stable lowercase release name')
    destination = data_dir / 'baselines' / release
    if destination.exists():
        raise FileExistsError('Baseline already exists; create a new release, never overwrite')
    payloads = {name: (data_dir / name).read_bytes() for name in FILES}
    summary = json.loads(payloads['crash-summary.json'])
    hin = json.loads(payloads['hin-corridors.json'])
    captures = [summary['captured_at'], hin['captured_at'], json.loads(payloads['hotspots.geojson'])['metadata']['captured_at']]
    if any(value[:10] != captures[0][:10] for value in captures):
        raise ValueError('Baseline inputs must describe the same capture day')
    manifest = {
        'schema_version': 1, 'release_id': release,
        'archived_at': dt.datetime.now(dt.timezone.utc).isoformat(),
        'administration_start': '2027-01-02', 'status': 'provisional pre-inauguration snapshot',
        'caveat': 'Incomplete 2026 police-reported data; not final annual totals or evidence of an administration effect. Historical geography/method is preserved unchanged. Missing coverage dates remain unknown.',
        'files': [{'path': name, 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw)} for name, raw in payloads.items()],
        'source_captures': dict(zip(FILES, captures)),
        'citywide_event_covered_through': None,
        'hin_joined_event_covered_through': max((c['audit']['date_range'][1] or '' for c in hin['corridors']), default='') or None,
        'citywide_2026': summary['windows']['2026']['citywide'],
        'source_urls': [summary['sources']['crashes']['query_url'], hin['sources']['hin']['query_url']],
    }
    destination.mkdir(parents=True)
    for name, raw in payloads.items():
        (destination / name).write_bytes(raw)
    (destination / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    return destination


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('release')
    args = parser.parse_args()
    freeze(ROOT / 'data', args.release)
