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
      `Question: ${c.next_question}`, `Uncertainty: ${c.uncertainty}`, ...c.sources.map(s => `Source: ${s.url}`)].join('\n');
  }
  return { validate, filter, brief, SOURCE_CLASSES, STAGES };
});
