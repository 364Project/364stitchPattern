import test from 'node:test';
import assert from 'node:assert/strict';
import { hitung } from '../src/inti/ekspresi.js';

test('aritmetika dan prioritas operator', () => {
  assert.equal(hitung('2+3*4', {}), 14);
  assert.equal(hitung('(2+3)*4', {}), 20);
  assert.equal(hitung('-2^2', {}), -4);
  assert.equal(hitung('10/4', {}), 2.5);
});
test('variabel dan titik bertitik', () => {
  assert.equal(hitung('panggul/4+2.5', { panggul: 98 }), 27);
  assert.equal(hitung('A1.x-B.x', { 'A1.x': 5, 'B.x': 2 }), 3);
});
test('fungsi', () => {
  assert.equal(hitung('hypot(3,4)', {}), 5);
  assert.equal(hitung('max(1,min(5,3))', {}), 3);
  assert.ok(Math.abs(hitung('sin(90)', {}) - 1) < 1e-12);
});
test('galat jelas', () => {
  assert.throws(() => hitung('a+', { a: 1 }), /berakhir/);
  assert.throws(() => hitung('x*2', {}), /"x" belum punya nilai/);
  assert.throws(() => hitung('foo(1)', {}), /tidak dikenal/);
  assert.throws(() => hitung('1 $ 2', {}), /tidak terbaca/);
  assert.throws(() => hitung('(1+2', {}), /kurung/);
});
test('tidak mengeksekusi kode', () => {
  assert.throws(() => hitung('process.exit()', {}));
  assert.throws(() => hitung('constructor.constructor("return 1")()', {}));
});
