import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tasksFor, pendingTasks, progress, nextAction, EMPTY_REQUIREMENTS } from '../../src/lib/requirements.ts';
import { FINANCE, RULES } from '../../src/lib/defaults.ts';

// Minimal settings shape used by the task engine (no DB needed).
const S = { finance: FINANCE, rules: RULES };

function exhibitor(overrides = {}) {
  return {
    _id: 'x', email: 'e@x.com', company: 'Acme', contactName: 'Jo', phone: '1', country: 'Nepal',
    address: '', website: '', iec: '', gst: '', pan: '',
    scheme: null, area: 0, stalls: [], active: true,
    r: structuredClone(EMPTY_REQUIREMENTS), approval: 'Pending', payment: 'Pending', remarks: '',
    createdAt: new Date(), updatedAt: new Date(), history: [], ...overrides,
  };
}

test('unallocated exhibitor only sees profile + allocation (allocation blocked)', () => {
  const t = tasksFor(exhibitor(), S);
  assert.deepEqual(t.map((x) => x.key), ['profile', 'allocation']);
  assert.equal(t.find((x) => x.key === 'allocation').blocked, true);
});

test('shell exhibitor sees fascia; bare does not; bare sees design', () => {
  const shell = tasksFor(exhibitor({ scheme: 'Shell', area: 9, stalls: [{ hall: 'A', stall: '1' }] }), S).map((x) => x.key);
  assert.ok(shell.includes('fascia'));
  assert.ok(!shell.includes('design'));
  const bare = tasksFor(exhibitor({ scheme: 'Bare', area: 36, stalls: [{ hall: 'B', stall: '1' }] }), S).map((x) => x.key);
  assert.ok(!bare.includes('fascia'));
  assert.ok(bare.includes('design'));
});

test('progress reaches 100% when a shell exhibitor completes every task', () => {
  const e = exhibitor({
    scheme: 'Shell', area: 9, stalls: [{ hall: 'A', stall: '1' }],
    r: { ...EMPTY_REQUIREMENTS, fascia: 'ACME', extraChoice: 'no', powerChoice: 'no', brandChoice: 'no', agree: true },
  });
  assert.equal(pendingTasks(e, S).length, 0);
  assert.equal(progress(e, S).pct, 100);
  assert.equal(nextAction(e, S), null);
});

test('nextAction prefers an actionable (non-blocked) task', () => {
  const e = exhibitor({ scheme: 'Shell', area: 9, stalls: [{ hall: 'A', stall: '1' }] });
  const na = nextAction(e, S);
  assert.ok(na);
  assert.equal(na.blocked ?? false, false);
});

test('Form B supports separate phases for build-up and show power, with legacy fallback', () => {
  const e = exhibitor({ scheme:'Shell', stalls:[{hall:'A',stall:'1'}] });
  Object.assign(e.r,{powerChoice:'yes',buildKw:2,showKw:3,phase:'single'});
  const done=()=>tasksFor(e,S).find(t=>t.key==='power').done;
  assert.equal(done(),true);
  Object.assign(e.r,{buildPhase:'single',showPhase:'three'});
  assert.equal(done(),true);
  e.r.showPhase='';assert.equal(done(),false);
});

test('generator-only Form B requires no electrical phase for zero kW loads',()=>{
  const e=exhibitor({scheme:'Bare',stalls:[{hall:'A',stall:'2'}]});
  Object.assign(e.r,{powerChoice:'yes',generator:'gen_15kva'});
  assert.equal(tasksFor(e,S).find(t=>t.key==='power').done,true);
});

test('Drive layout drawing can satisfy the Bare design attachment requirement',()=>{
  const e=exhibitor({scheme:'Bare',stalls:[{hall:'A',stall:'2'}]});
  Object.assign(e.r.fabricator,{name:'Vendor',phone:'123',onsiteManager:'Manager'});
  e.r.designLink='https://drive.google.com/file/d/abc123/view';
  assert.equal(tasksFor(e,S).find(t=>t.key==='design').done,true);
  assert.equal(tasksFor(e,S).find(t=>t.key==='approval').done,false);
});
