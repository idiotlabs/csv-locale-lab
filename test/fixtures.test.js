import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeCsv, parseCsv, loadFixtures } from 'csv-locale-lab';

const fixtures = new URL('../fixtures/', import.meta.url);
const cases = JSON.parse(readFileSync(new URL('manifest.json', fixtures), 'utf8'));
assert.ok(cases.length >= 12);
test('loads bytes and expectations from the public API', async () => {
  const loaded = await loadFixtures();
  assert.equal(loaded.length, cases.length);
  for (const fixture of loaded) assert.deepEqual(parseCsv(fixture.bytes, fixture), fixture.expected);
});
for (const c of cases) {
  test(`${c.id} decodes and parses`, () => {
    const source = readFileSync(new URL(c.source, fixtures));
    const expected = JSON.parse(readFileSync(new URL(c.expected, fixtures), 'utf8'));
    assert.deepEqual(parseCsv(source, c), expected);
  });
}
test('rejects malformed bytes and unsupported encodings', () => {
  assert.throws(() => decodeCsv(Uint8Array.of(0xff), 'utf-8'));
  assert.throws(() => decodeCsv(Uint8Array.of(1), 'guess'), RangeError);
  assert.throws(() => decodeCsv('text', 'utf-8'), TypeError);
});
test('handles empty input, trailing cells and quotes', () => {
  const parse = text => parseCsv(new TextEncoder().encode(text), { encoding: 'utf-8' });
  assert.deepEqual(parse(''), []);
  assert.deepEqual(parse('a,b,\r\n'), [['a', 'b', '']]);
  assert.deepEqual(parse('"a""b",c'), [['a"b', 'c']]);
  assert.throws(() => parse('"a'), SyntaxError);
  assert.throws(() => parse('a"b'), SyntaxError);
  assert.throws(() => parse('"a"b'), SyntaxError);
  assert.throws(() => parseCsv(new Uint8Array(), { encoding: 'utf-8', delimiter: '"' }), RangeError);
});
