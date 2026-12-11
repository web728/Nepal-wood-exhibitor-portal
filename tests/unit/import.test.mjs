import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, parseImportCsv, importTemplateCsv } from '../../src/lib/import.ts';

test('CSV parser handles quoted fields with commas and newlines', () => {
  const grid = parseCsv('a,b\n"x,y","line1\nline2"\n');
  assert.deepEqual(grid, [['a', 'b'], ['x,y', 'line1\nline2']]);
});

test('import maps header aliases to canonical columns', () => {
  const rows = parseImportCsv('Company Name,E-mail,Contact Person,Mobile\nAcme,JO@X.COM,Jo,99\n');
  assert.equal(rows[0].company, 'Acme');
  assert.equal(rows[0].email, 'JO@X.COM');
  assert.equal(rows[0].contactName, 'Jo');
  assert.equal(rows[0].phone, '99');
});

test('blank lines are skipped', () => {
  const rows = parseImportCsv('email\n\na@b.com\n\n');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].email, 'a@b.com');
});

test('template has the expected header', () => {
  assert.ok(importTemplateCsv().startsWith('email,company,contactName'));
});
