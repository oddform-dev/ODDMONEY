const test = require('node:test');
const assert = require('node:assert/strict');
const { allocate, legacy, decode, validate } = require('./budget.js');
test('целые суммы всегда сходятся, включая деление поровну', () => {
  for (let i = 0; i < 10000; i++) {
    const n = (i * 997) % 999983,
      a = (i * 131) % 101,
      b = (i * 67) % (101 - a);
    const parts = allocate(
      n,
      [a, b, 100 - a - b].map((pct) => ({ pct })),
      false,
    );
    assert.equal(
      parts.reduce((v, p) => v + p, 0),
      n,
    );
    assert(parts.every((x) => Number.isSafeInteger(x) && x >= 0));
  }
  assert.deepEqual(allocate(73000, Array(6).fill({}), true), [12167, 12167, 12167, 12167, 12166, 12166]);
  assert.deepEqual(allocate(0.03, [{ pct: 50 }, { pct: 50 }], false), [0.02, 0.01]);
});
test('старые и новые резервные копии, без ограничения в 100 записей', () => {
  const data = {
    kudaBabkiHistory: JSON.stringify(
      Array(101).fill({ salary: 80000, fixed: 7000, remaining: 73000, date: '30.12.2026' }),
    ),
    kudaBabkiGoal: JSON.stringify({ name: 'Поездка', target: 100000, saved: 5000 }),
  };
  const state = decode(JSON.stringify({ app: 'kuda-babki', version: 1, data }));
  assert.equal(state.records.length, 101);
  assert.equal(state.goal.saved, 5000);
  assert.deepEqual(decode(JSON.stringify({ app: 'oddmoney', version: 2, data: state })), state);
});
test('отказ при неверном формате', () => {
  for (const data of [
    '{}',
    '{',
    '{"app":"oddmoney","version":3}',
    '{"app":"kuda-babki","version":1,"data":{}}',
  ])
    assert.throws(() => decode(data));
  const state = legacy({});
  state.drafts[0].cats[0].pct = -1;
  assert.throws(() => validate(state));
});
