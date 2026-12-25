/**
 * Pure, DOM-free logic for the ANC Safety Brief, shared by anc.js and unit tests.
 *
 * Loaded in the browser via <script src="src/anc-logic.js"> (exposes the global
 * `AncLogic`) and in Node via require() for tests. Keep this file free of DOM,
 * fetch, and Leaflet so it stays testable and reusable.
 *
 * These selectors decide what data a commissioner sees for their ward and what
 * the generated resolution draft asserts, so the editorial caveats are baked into
 * buildDraft() and guarded by tests/. Ward totals come from the ward-grain
 * crash-summary; per-corridor counts come from the crashes↔HIN spatial join
 * (data/hotspots.geojson) — the draft labels each accordingly.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / tests
  } else {
    root.AncLogic = api; // browser global
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Recent-window ward row (label like "2024-present"); falls back to all-time.
  // Returns null when the summary has no usable window or the ward is absent.
  function wardRow(summary, n) {
    const windows = summary && summary.windows;
    const win = windows && (windows["2024"] || windows.all);
    if (!win || !Array.isArray(win.wards)) return null;
    const row = win.wards.find((w) => w.ward === `Ward ${n}`);
    return row ? { ...row, _label: win.label || "recent", _since: win.since } : null;
  }

  // Corridors whose `ward` string names Ward n, ordered by rank. The word-boundary
  // match keeps "Ward 7" from also matching "Ward 7" inside a longer number.
  // (Used for the citywide top-8 GeoJSON; the ANC page uses the fuller selector below.)
  function corridorsForWard(geojson, n) {
    const feats = geojson && Array.isArray(geojson.features) ? geojson.features : [];
    return feats
      .map((f) => f && f.properties)
      .filter((p) => p && typeof p.ward === "string" && new RegExp(`\\bWard ${n}\\b`).test(p.ward))
      .sort((a, b) => (a.rank || 99) - (b.rank || 99));
  }

  // The ANC inventory: ALL HIN corridors with joined crashes in Ward n (from the full
  // data/hin-corridors.json), ranked by ward-local KSI when ward_metrics is available — not just the few
  // that crack the citywide top 8. Returns objects shaped like the GeoJSON
  // properties the renderer/draft consume, with interventions resolved from the
  // doc's shared intervention_catalog and a ward-local rank assigned.
  function corridorsForWardFromHin(hinDoc, n, opts) {
    opts = opts || {};
    const corridors = hinDoc && Array.isArray(hinDoc.corridors) ? hinDoc.corridors : [];
    const catalog = (hinDoc && hinDoc.intervention_catalog) || {};
    const period = (hinDoc && hinDoc.period) || "";
    const wardLabel = "Ward " + n;
    const metrics = (c) => c.ward_metrics ? c.ward_metrics[wardLabel] : c;
    const mapped = corridors
      .filter((c) => metrics(c) && (metrics(c).crashes || 0) > 0 && (c.ward_metrics || (c.wards || []).includes(wardLabel)))
      .sort(
        (a, b) =>
          (metrics(b).ksi || 0) - (metrics(a).ksi || 0) ||
          (metrics(b).crashes || 0) - (metrics(a).crashes || 0) ||
          String(a.corridor_name || "").localeCompare(String(b.corridor_name || ""))
      )
      .map((c, i) => ({
        corridor_id: c.corridor_id,
        metric_scope: c.ward_metrics ? `Joined crashes in ${wardLabel} only` : "Whole-corridor counts; ward allocation unavailable",
        corridor_name: c.corridor_name || c.route_name,
        location_scope: c.location_scope || "",
        ward: (c.wards || []).join(", "),
        rank: i + 1, // ward-local rank (this ward's #1, #2, …), not the citywide rank
        priority: i < 2 || c.tier === 1 ? "URGENT" : "HIGH",
        severity: {
          injuries: metrics(c).injuries,
          major_injuries: metrics(c).major_injuries,
          fatalities: metrics(c).fatalities,
          ksi: metrics(c).ksi,
          crashes: metrics(c).crashes,
          period: period,
        },
        recommended_interventions: (c.recommended_interventions || []).map((r) => ({
          id: r.id,
          name: (catalog[r.id] && catalog[r.id].name) || r.id,
          effect: (catalog[r.id] && catalog[r.id].effect) || "",
          trigger: r.trigger || "",
        })),
      }));
    return opts.limit ? mapped.slice(0, opts.limit) : mapped;
  }

  // Split recommendations into those that name the ward explicitly and citywide/
  // programmatic ones that also apply. A rec is only counted once (ward wins).
  function recsForWard(recsDoc, n) {
    const all = recsDoc && Array.isArray(recsDoc.recommendations) ? recsDoc.recommendations : [];
    const wardRe = new RegExp(`ward[s]?\\b[^.]*\\b${n}\\b`, "i");
    const cityRe = /citywide|programmatic|network|all dc|district-wide/i;
    const ward = [];
    const citywide = [];
    for (const r of all) {
      const scope = `${r.location_scope || ""} ${r.problem || ""}`;
      if (wardRe.test(scope)) ward.push(r);
      else if (cityRe.test(r.location_scope || "")) citywide.push(r);
    }
    return { ward, citywide };
  }

  // Build the editable resolution draft as plain text. `stats` may be null (no
  // ward snapshot); corridors/groups come from the selectors above. Every figure
  // is tagged with its preliminary/ward-grain provenance.
  function buildDraft(n, stats, corridors, groups, selection) {
    corridors = corridors || [];
    groups = groups || { ward: [], citywide: [] };
    const lines = [];
    lines.push(`DRAFT RESOLUTION — Traffic safety in Ward ${n}`);
    lines.push(`(Advisory Neighborhood Commission ___ , Single-Member District ___)`);
    lines.push("");

    if (stats) {
      lines.push(
        `WHEREAS, open police-reported crash data show approximately ${stats.ksi} people killed or ` +
          `seriously injured and ${stats.fatalities} traffic deaths in Ward ${n} (${stats.label}; figures are ` +
          `preliminary and ward-grain, via Open Data DC's "Crashes in DC");`
      );
      lines.push("");
    }

    if (corridors.length) {
      lines.push(`WHEREAS, the following corridors have joined crash records associated with Ward ${n}:`);
      corridors.forEach((p) => {
        const sev = p.severity || {};
        const bits = [];
        // Lead with KSI (the ranking basis), make its composition explicit, then
        // total injured for context.
        if (Number.isFinite(sev.ksi)) {
          const comp = [];
          if (Number.isFinite(sev.fatalities)) comp.push(`${sev.fatalities} killed`);
          if (Number.isFinite(sev.major_injuries)) comp.push(`${sev.major_injuries} seriously injured`);
          bits.push(`${sev.ksi} killed or seriously injured${comp.length ? ` (${comp.join(", ")})` : ""}`);
        } else if (Number.isFinite(sev.fatalities)) {
          bits.push(`${sev.fatalities} deaths`);
        }
        if (Number.isFinite(sev.injuries)) bits.push(`${sev.injuries} total injured`);
        const detail = bits.join("; ") + (sev.period ? `, ${sev.period}` : "");
        lines.push(
          `  - ${p.corridor_name}${p.location_scope ? ` (${p.location_scope})` : ""}: ${detail} ` +
            `[${p.metric_scope || "Whole-corridor counts; ward allocation unavailable"}; crashes within 25 m of the DDOT High Injury Network];`
        );
      });
      lines.push("");
    }

    const recs = groups.ward.length ? groups.ward : groups.citywide;
    if (recs.length) {
      lines.push(`WHEREAS, evidence-backed countermeasures can reduce this harm, including:`);
      recs.slice(0, 4).forEach((r) => {
        lines.push(`  - ${r.title} (evidence confidence: ${r.confidence || "see source"});`);
      });
      lines.push("");
    }

    lines.push(`NOW, THEREFORE, BE IT RESOLVED that the Commission:`);
    let i = 1;
    if (corridors.length) {
      const top = corridors[0];
      const fix = selection && selection.review_confirmed === true &&
        (top.recommended_interventions || []).find((candidate) => candidate.id === selection.intervention_id);
      lines.push(
        `  ${i++}. Requests a DDOT briefing on ${top.corridor_name}, including site conditions, existing treatments and feasible engineering options` +
          (fix ? `; asks DDOT to assess ${fix.name.toLowerCase()} as an author-selected candidate, subject to site and equity review;` : ";")
      );
    }
    if (recs.length) {
      lines.push(
        `  ${i++}. Supports the evidence-backed interventions listed above, led by engineering and ` +
          `speed management rather than enforcement alone;`
      );
    }
    lines.push(`  ${i++}. Requests a DDOT briefing on Vision Zero progress and planned capital projects in Ward ${n};`);
    lines.push(`  ${i++}. Asks that these figures be confirmed against DDOT's curated crash records before final action.`);
    lines.push("");
    lines.push(
      `Sources: "Crashes in DC" and the DDOT High Injury Network (Open Data DC); DC Vision Zero ` +
        `(visionzero.dc.gov). Per-corridor counts are crashes within 25 m of the HIN centerline (2022-present); ` +
        `ward totals are preliminary and ward-grain. Both come from open police-reported data and may differ ` +
        `from DDOT's curated figures.`
    );
    return lines.join("\n");
  }

  return { wardRow, corridorsForWard, corridorsForWardFromHin, recsForWard, buildDraft };
});
