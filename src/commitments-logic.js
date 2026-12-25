/* Shared validation and portable evidence briefs. Unknown never implies failure. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CommitmentsLogic = api;
})(typeof self !== 'undefined' ? self : this, function() {
  'use strict';
  const SOURCE_CLASSES = ['transition', 'campaign'];
  const STAGES = ['not_assessed', 'announced', 'funded', 'in_design', 'in_procurement', 'in_construction', 'delivered'];
  function validate(doc) {
    const errors = [];
    if (doc?.schema_version !== 1 || !doc.reviewed_at || !doc.review_owner) errors.push('Missing document provenance');
    if (!Array.isArray(doc?.commitments) || !doc.commitments.length) return [...errors, 'No commitments'];
    const ids = new Set();
    for (const c of doc.commitments) {
      if (!/^[a-z0-9-]+$/.test(c.id || '') || ids.has(c.id)) errors.push('Invalid or duplicate commitment ID');
      ids.add(c.id);
      for (const field of ['title', 'promise', 'owner', 'last_reviewed', 'next_question', 'uncertainty', 'evidence_strength']) {
        if (!c[field]) errors.push(`${c.id}: missing ${field}`);
      }
      if (!SOURCE_CLASSES.includes(c.source_class)) errors.push(`${c.id}: invalid source class`);
      if (!STAGES.includes(c.delivery_stage)) errors.push(`${c.id}: invalid stage`);
      if (c.deadline !== null && !/^\d{4}-\d{2}-\d{2}$/.test(c.deadline || '')) errors.push(`${c.id}: invalid deadline`);
      const sources = Array.isArray(c.sources) ? c.sources : [];
      if (c.deadline && !sources.some(s => s.supports_deadline === c.deadline)) errors.push(`${c.id}: deadline lacks evidence`);
      if (c.delivery_agency && !sources.some(s => s.supports_agency === c.delivery_agency)) errors.push(`${c.id}: delivery agency lacks evidence`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(c.last_reviewed || '') || c.last_reviewed > doc.reviewed_at) errors.push(`${c.id}: invalid review date`);
      if (sources.some(s => s.captured_at > doc.reviewed_at || s.reviewed_at > doc.reviewed_at || (s.published_at && s.published_at > s.captured_at))) errors.push(`${c.id}: inconsistent source dates`);
      if (!Array.isArray(c.sources) || !c.sources.length || c.sources.some(s => !/^https:\/\//.test(s.url || '') || !s.captured_at || !s.reviewed_at || !s.excerpt)) errors.push(`${c.id}: missing source evidence`);
      if (!Array.isArray(c.history) || !c.history.length || c.history.some(e => !sources.some(s => s.url === e.source_url))) errors.push(`${c.id}: invalid history`);
      if (c.evidence_timeline) {
        const t = c.evidence_timeline;
        const linked = url => sources.some(s => s.url === url);
        if (!t.scope_note || !t.dependency || !t.coverage_note || !linked(t.dependency_source_url) || !Array.isArray(t.entries) || !t.entries.length) errors.push(`${c.id}: incomplete evidence timeline`);
        for (const e of Array.isArray(t.entries) ? t.entries : []) {
          if (!e || typeof e !== 'object') { errors.push(`${c.id}: invalid timeline evidence`); continue; }
          if (!e.stage || !e.summary || !['documented', 'not_established'].includes(e.status) ||
              !/^\d{4}-\d{2}-\d{2}$/.test(e.observed_at || '') || e.observed_at > c.last_reviewed ||
              (e.date !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '') || e.date > e.observed_at)) ||
              (e.status === 'documented' && !linked(e.source_url)) ||
              (e.status === 'not_established' && (e.date !== null || e.source_url !== null))) errors.push(`${c.id}: invalid timeline evidence`);
        }
      }
      if (c.delivery_stage !== 'not_assessed' && c.delivery_stage !== 'announced' && !sources.some(s => s.supports_stage === c.delivery_stage)) errors.push(`${c.id}: stage lacks evidence`);
      if (c.funding_status !== 'unknown' && !sources.some(s => s.supports_funding === c.funding_status)) errors.push(`${c.id}: funding lacks evidence`);
      if (c.outcome_status !== 'not_assessed' && !sources.some(s => s.supports_outcome === c.outcome_status)) errors.push(`${c.id}: outcome lacks evidence`);
    }
    return errors;
  }
  function filter(doc, sourceClass, query) {
    const q = String(query || '').trim().toLowerCase();
    return doc.commitments.filter(c => (!sourceClass || sourceClass === 'all' || c.source_class === sourceClass) && `${c.title} ${c.location}`.toLowerCase().includes(q));
  }
  function brief(c) {
    return [c.title, `Source class: ${c.source_class}; reviewed ${c.last_reviewed}`, `Promise summary: ${c.promise}`,
      `Location: ${c.location}`, `Accountable institution: ${c.owner}`, `Delivery agency: ${c.delivery_agency || 'not verified'}`,
      `Timeframe: ${c.announced_timeframe}`, `Government deadline: ${c.deadline || 'not verified'}`,
      `Funding: ${c.funding_status}; delivery: ${c.delivery_stage}; outcomes: ${c.outcome_status}`,
      `Question: ${c.next_question}`, `Uncertainty: ${c.uncertainty}`,
      ...(c.evidence_timeline ? [c.evidence_timeline.scope_note, c.evidence_timeline.dependency,
        c.evidence_timeline.coverage_note, ...c.evidence_timeline.entries.map(e =>
          `${e.stage}: ${e.status.replaceAll('_', ' ')}; event date ${e.date || 'unknown'}; observed ${e.observed_at}. ${e.summary}${e.source_url ? ` Source: ${e.source_url}` : ''}`)] : []),
      ...c.sources.map(s => `Source: ${s.url}${s.availability_note ? ` (${s.availability_note})` : ''}`)].join('\n');
  }
  return { validate, filter, brief, SOURCE_CLASSES, STAGES };
});
