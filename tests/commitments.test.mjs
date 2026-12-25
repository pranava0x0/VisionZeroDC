import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require = createRequire(import.meta.url);
const C = require('../src/commitments-logic.js');
const doc = JSON.parse(readFileSync(new URL('../data/commitments.json',import.meta.url),'utf8'));

test('pilot separates primary promises from unknown delivery and funding',()=>{
  assert.deepEqual(C.validate(doc),[]);
  assert.equal(doc.commitments.length,5);
  for(const c of doc.commitments){
    assert.equal(c.delivery_stage,'not_assessed');
    assert.equal(c.funding_status,'unknown');
    assert.equal(c.deadline,null);
    assert.equal(c.delivery_agency,null);
    assert.ok(c.sources[0].excerpt && c.promise);
    assert.ok(c.sources[0].url.startsWith('https://'));
    assert.ok(c.history.some(e=>e.source_url===c.sources[0].url));
  }
});
test('unsupported completion, funding and outcome claims are rejected',()=>{
  for(const [field,value] of [['delivery_stage','delivered'],['funding_status','appropriated'],['outcome_status','improved']]){
    const bad=structuredClone(doc);bad.commitments[0][field]=value;
    assert.ok(C.validate(bad).some(e=>/evidence/.test(e)));
  }
  const bad=structuredClone(doc);bad.commitments[0].sources=[];
  assert.ok(C.validate(bad).length);
});
test('filters combine and empty results are explicit',()=>{
  assert.equal(C.filter(doc,'transition','').length,3);
  assert.equal(C.filter(doc,'campaign','trail').length,1);
  assert.equal(C.filter(doc,'transition','trail').length,0);
});
test('brief preserves source class, unknowns and authoritative source links',()=>{
  const brief=C.brief(doc.commitments[0]);
  assert.match(brief,/Government deadline: not verified/);
  assert.match(brief,/delivery: not_assessed/);
  assert.ok(brief.includes(doc.commitments[0].sources[0].url));
});
test('immutable transition release bytes match the original reviewed December 22 files',()=>{
  const base=new URL('../data/baselines/2026-12-22-pre-transition/',import.meta.url);
  const manifest=JSON.parse(readFileSync(new URL('manifest.json',base),'utf8'));
  assert.equal(manifest.citywide_event_covered_through,null);
  for(const f of manifest.files){
    const raw=readFileSync(new URL(f.path,base));
    assert.equal(createHash('sha256').update(raw).digest('hex'),f.sha256);
    assert.equal(raw.length,f.bytes);
  }
  const old=JSON.parse(readFileSync(new URL('hin-corridors.json',base),'utf8'));
  assert.equal(old.schema_version,1);
  assert.equal(old.corridors.length,77);
  assert.equal(manifest.citywide_2026.crashes,17289);
});


test('invented deadlines, agency assignments and future reviews fail validation',()=>{
  for(const [field,value] of [['deadline','2027-04-01'],['delivery_agency','DDOT'],['last_reviewed','2099-01-01']]){
    const bad=structuredClone(doc);bad.commitments[0][field]=value;
    assert.ok(C.validate(bad).length);
  }
});
