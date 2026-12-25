import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (name) => JSON.parse(readFileSync(new URL('../data/' + name, import.meta.url), 'utf8'));
const summary = read('crash-summary.json');
const hin = read('hin-corridors.json');
const geo = read('hotspots.geojson');
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);

test('snapshot windows reconcile ward, citywide and travel-mode severity totals', () => {
  for (const win of Object.values(summary.windows)) {
    assert.equal(new Set(win.wards.map((r) => r.ward)).size, win.wards.length);
    for (const key of Object.keys(win.citywide)) assert.equal(sum(win.wards, key), win.citywide[key], key);
    for (const key of ['fatalities', 'major_injuries']) assert.equal(sum(win.ksi_by_mode, key), win.citywide[key], key);
    for (const row of win.wards) {
      for (const key of Object.keys(win.citywide)) assert.ok(Number.isFinite(row[key]) && row[key] >= 0);
    }
  }
});

test('corridor coverage, identifiers, audit dates and top features reconcile', () => {
  // DDOT uses one CORRIDORID across distinct source segments (e.g. Georgia Ave).
  // Preserve those rows: uniqueness belongs to top-feature IDs, not this source field.
  assert.ok(hin.corridors.every((c) => typeof c.corridor_id === 'string' && c.corridor_id));
  assert.equal(hin.corridors.length, hin.totals.hin_corridors);
  assert.equal(sum(hin.corridors, 'crashes'), hin.totals.crashes_joined_to_corridor);
  assert.equal(hin.totals.crashes_geocoded + hin.totals.crashes_ungeocoded, hin.totals.crashes_fetched);
  assert.equal(hin.totals.crashes_joined_to_corridor + hin.totals.crashes_excluded_off_network, hin.totals.crashes_geocoded);
  const ids = new Set();
  for (const c of hin.corridors) {
    assert.equal(c.ksi, c.fatalities + c.major_injuries);
    assert.equal(c.ksi, Object.values(c.mode_ksi).reduce((a, b) => a + b, 0));
    assert.equal(c.injuries, c.major_injuries + c.minor_injuries);
    const [lo, hi] = c.audit.date_range;
    if (c.crashes) {
      assert.ok(lo >= '2022-01-01' && hi >= lo && hi <= hin.captured_at.slice(0, 10));
      assert.ok(c.audit.max_join_distance_m <= hin.buffer_m);
    }
    for (const id of c.audit.sample_record_ids) {
      assert.ok(!ids.has(id), 'duplicate audit sample ID: ' + id);
      ids.add(id);
    }
  }
  assert.equal(hin.captured_at, geo.metadata.captured_at);
  assert.equal(hin.captured_at.slice(0, 10), summary.captured_at.slice(0, 10));
  for (const f of geo.features) {
    const c = hin.corridors.find((c) => 'hin_' + c.corridor_id === f.id);
    assert.ok(c);
    for (const key of ['crashes', 'fatalities', 'major_injuries', 'injuries', 'ksi']) assert.equal(f.properties.severity[key], c[key]);
  }
});


test('logical corridor ward allocations conserve all severity totals', () => {
  assert.equal(new Set(hin.corridors.map(c => c.corridor_id)).size, hin.corridors.length);
  const sourceIds = hin.corridors.flatMap(c => c.source_feature_ids);
  assert.equal(new Set(sourceIds).size, sourceIds.length);
  for (const c of hin.corridors) {
    for (const key of ['crashes','fatalities','major_injuries','minor_injuries','injuries','ksi']) {
      assert.equal(sum(Object.values(c.ward_metrics),key),c[key],`${c.corridor_id}: ${key}`);
    }
    for (const candidate of c.recommended_interventions) {
      assert.equal(candidate.review_status,'unreviewed');
      assert.equal(candidate.confidence,'low');
      assert.ok(c.ksi>0);
    }
  }
});
