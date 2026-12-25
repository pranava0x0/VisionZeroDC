/* A small reviewed commitment inventory, separate from enacted law and outcomes. */
(async function() {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const label = (v) => String(v || 'unknown').replaceAll('_', ' ');
  const get = async (url) => { const r = await fetch(url, {cache:'no-cache'}); if (!r.ok) throw new Error(`HTTP ${r.status}: ${url}`); return r.json(); };
  let doc;
  function render() {
    const rows = CommitmentsLogic.filter(doc, $('commitment-class').value, $('commitment-search').value);
    $('commitment-count').textContent = `${rows.length} of ${doc.commitments.length} commitments`;
    $('commitment-grid').innerHTML = rows.length ? rows.map(c => `<article class="law-card" id="${esc(c.id)}">
      <div class="law-card-head"><h2><a href="#${esc(c.id)}">${esc(c.title)}</a></h2><span class="law-tag">${esc(c.source_class)} promise</span></div>
      <p>${esc(c.location)}</p><p class="promise-summary">${esc(c.promise)}</p>
      <p><strong>Delivery:</strong> ${esc(label(c.delivery_stage))} · <strong>Funding:</strong> ${esc(label(c.funding_status))} · <strong>Outcomes:</strong> ${esc(label(c.outcome_status))}</p>
      <p>Evidence: ${esc(c.evidence_strength)}. Reviewed ${esc(c.last_reviewed)}.</p>

      <p><strong>Next question:</strong> ${esc(c.next_question)}</p><p class="panel-note">${esc(c.uncertainty)}</p>
      ${c.evidence_timeline ? `<details><summary>Florida Avenue evidence timeline</summary>
      <p>${esc(c.evidence_timeline.scope_note)}</p><p>${esc(c.evidence_timeline.dependency)} <a href="${esc(c.evidence_timeline.dependency_source_url)}" target="_blank" rel="noopener noreferrer">DDOT dependency record</a></p>
      <p class="panel-note">${esc(c.evidence_timeline.coverage_note)}</p>
      <ol>${c.evidence_timeline.entries.map(e => `<li><strong>${esc(e.stage)}: ${esc(label(e.status))}</strong><p>Event date: ${esc(e.date || 'unknown')}; observed ${esc(e.observed_at)}. ${esc(e.summary)} ${e.source_url ? `<a href="${esc(e.source_url)}" target="_blank" rel="noopener noreferrer">Supporting record</a>` : ''}</p></li>`).join('')}</ol></details>` : ''}
      <details><summary>Agency context and source history</summary>      <dl><dt>Accountable institution</dt><dd>${esc(c.owner)}</dd><dt>Delivery agency</dt><dd>${esc(c.delivery_agency || 'Not verified')}</dd>
      <dt>Announced timeframe</dt><dd>${esc(c.announced_timeframe)}</dd><dt>Government deadline</dt><dd>${esc(c.deadline || 'Not verified')}</dd>
      <dt>Inherited project status</dt><dd>${esc(label(c.inherited_status))}</dd><dt>Next editorial review</dt><dd>${esc(c.next_review)} (our review date)</dd></dl><ul>${c.history.map(e => `<li>${esc(e.date || 'Publication date unknown')} — ${esc(e.event)}; reviewed ${esc(e.reviewed_at)}</li>`).join('')}</ul>
      ${c.sources.map(s => `<p><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a> · source excerpt: “${esc(s.excerpt)}” · published ${esc(s.published_at || 'date not established')}; captured ${esc(s.captured_at)}; reviewed ${esc(s.reviewed_at)}${s.availability_note ? ` · ${esc(s.availability_note)}` : ''}</p>`).join('')}</details>
      <button type="button" data-brief="${esc(c.id)}">Prepare evidence brief</button>
    </article>`).join('') : '<p>No commitments match these filters.</p>';
  }
  $('commitment-grid').addEventListener('click', e => {
    const id = e.target.closest('[data-brief]')?.dataset.brief;
    const row = doc?.commitments.find(c => c.id === id);
    if (!row) return;
    $('commitment-brief').value = CommitmentsLogic.brief(row);
    $('brief-print').textContent = $('commitment-brief').value;
    $('brief-panel').hidden = false;
    $('commitment-brief').focus();
  });
  $('copy-brief').onclick = async () => {
    try { await navigator.clipboard.writeText($('commitment-brief').value); $('brief-status').textContent = 'Copied.'; }
    catch { $('brief-status').textContent = 'Select the brief and use your keyboard copy command.'; }
  };
  $('commitment-brief').oninput = () => { $('brief-print').textContent = $('commitment-brief').value; };
  $('print-brief').onclick = () => window.print();
  try {
    doc = await get('data/commitments.json');
    const errors = CommitmentsLogic.validate(doc); if (errors.length) throw new Error(errors.join('; '));
    $('commitment-note').textContent = `${doc.caveat} Review owner: ${doc.review_owner}. Last source review: ${doc.reviewed_at}. ${doc.review_cadence}`;
    $('commitment-class').onchange = render;
    $('commitment-search').oninput = render;
    render();
    const id = decodeURIComponent(location.hash.slice(1));
    if (doc.commitments.some(c => c.id === id)) document.getElementById(id)?.scrollIntoView();
  } catch (e) { $('commitment-grid').textContent = `Commitment inventory unavailable: ${e.message}`; $('commitment-count').textContent = 'Inventory unavailable'; }
  try {
    const path = 'data/baselines/2026-12-22-pre-transition/';
    const m = await get(path + 'manifest.json');
    $('baseline-note').textContent = `${m.status}. Source capture: ${m.source_captures['crash-summary.json']}. Archived: ${m.archived_at}. ${m.caveat} Citywide latest event date: ${m.citywide_event_covered_through || 'unknown'}. HIN joined records through ${m.hin_joined_event_covered_through || 'unknown'}.`;
    $('baseline-files').innerHTML = m.files.map(f => `<li><a href="${path + esc(f.path)}">${esc(f.path)}</a><details><summary>Integrity hash</summary><code>${esc(f.sha256)}</code></details></li>`).join('');
    $('baseline-figures').textContent = `Archived preliminary 2026 counts: ${m.citywide_2026.crashes.toLocaleString()} reported crashes; ${m.citywide_2026.fatalities} killed; ${m.citywide_2026.major_injuries} seriously injured. Snapshot is not a complete calendar year.`;
  } catch (e) { $('baseline-note').textContent = `Baseline unavailable: ${e.message}`; }
})();
