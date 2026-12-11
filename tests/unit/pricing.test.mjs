import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quote, inclusionsForArea } from '../../src/lib/pricing.ts';
import { EXTRAS, BRANDING, GENERATORS, POWER, FINANCE, INCLUSIONS } from '../../src/lib/defaults.ts';

const S = { extras: EXTRAS, branding: BRANDING, generators: GENERATORS, power: POWER, finance: FINANCE };

const base = {
  fascia: '', extraChoice: '', extras: {}, powerChoice: '', phase: '', buildKw: 0, showKw: 0,
  generator: 'none', lightingConnections: 0, fabricator: {}, materials: '', heightM: 0,
  designId: '', electricalId: '', brandChoice: '', branding: {}, artworkIds: [], team: '', depositPaid: false, agree: false,
};

test('inclusions map stall area to the correct band', () => {
  assert.equal(inclusionsForArea(6, INCLUSIONS).chairs, 1);
  assert.equal(inclusionsForArea(20, INCLUSIONS).chairs, 4); // 18-21 band
  assert.equal(inclusionsForArea(63, INCLUSIONS).chairs, 14);
  assert.equal(inclusionsForArea(200, INCLUSIONS).chairs, 14); // clamps to largest band
  assert.equal(inclusionsForArea(0, INCLUSIONS), null);
});

test('quote totals match source rates with 15% tax', () => {
  const r = {
    ...base,
    extraChoice: 'yes', extras: { leather_chair: 2, flex_with_frame: 10 }, // 2*500 + 10*90 = 1900
    powerChoice: 'yes', phase: 'three', buildKw: 5, showKw: 10, generator: 'gen_20kva', // 5*2500 + 10*3500 + 20000 = 67500
    brandChoice: 'yes', branding: { main_road: 1 }, // 10000
  };
  const q = quote(r, S);
  assert.equal(q.subtotalINR, 1900 + 67500 + 10000); // 79400
  assert.equal(q.taxINR, Math.round(79400 * 0.15)); // 11910
  assert.equal(q.totalINR, 79400 + 11910);
});

test('power and generator are excluded when powerChoice is not yes (no double counting)', () => {
  const r = { ...base, powerChoice: 'no', buildKw: 5, showKw: 10, generator: 'gen_30kva', extraChoice: 'no' };
  const q = quote(r, S);
  assert.equal(q.subtotalINR, 0);
  assert.equal(q.lines.length, 0);
});

test('extras excluded when extraChoice is no even if quantities present', () => {
  const r = { ...base, extraChoice: 'no', extras: { tv_with_stand: 3 } };
  assert.equal(quote(r, S).subtotalINR, 0);
});

test('negative / invalid quantities never reduce the total', () => {
  const r = { ...base, extraChoice: 'yes', extras: { leather_chair: -5, shelf: 2 } };
  const q = quote(r, S);
  assert.equal(q.subtotalINR, 2 * 800); // negative ignored, shelf counted
});
