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
test('UI locale keeps custom names and canonical data intact', () => {
  const Locale = require('./i18n.js');
  const state = legacy({});
  const original = JSON.stringify(state);
  assert.equal(Locale.choose(null, 'ru-RU'), 'ru');
  assert.equal(Locale.choose(null, 'en-US'), 'en');
  assert.equal(Locale.choose('en', 'ru-RU'), 'en');
  Locale.setLanguage('en');
  assert.equal(Locale.t('Сохранить в историю'), 'Save to history');
  assert.equal(Locale.categoryName(state.drafts[0].cats[0]), 'Housing and bills');
  assert.equal(Locale.categoryName({id:'home',name:'Custom home'}), 'Custom home');
  assert.equal(Locale.categoryName({id:'custom',name:'Жильё и счета'}), 'Жильё и счета');
  assert.equal(Locale.date('2027-01-01'), '01/01/2027');
  assert.equal(Locale.formatNumber(130000.25), '130\u202f000.25');
  assert.equal(Locale.incomeMode('Дополнительный доход'), 1);
  assert.equal(Locale.incomeMode('Additional income'), 1);
  assert.equal(Locale.translateNotice('Запись удалена. ', 'ru'), 'Record deleted. ');
  Locale.setLanguage('ru');
  assert.equal(Locale.categoryName(state.drafts[0].cats[0]), 'Жильё и счета');
  assert.equal(Locale.date('2027-01-01'), '01.01.2027');
  assert.equal(JSON.stringify(state), original);
});
test('currency-aware v3 backups preserve legacy RUB amounts and reject unknown currency', () => {
  const { currencyOf, currencySymbols } = require('./budget.js');
  const state = legacy({});
  state.drafts[0].amount = 12345.67;
  state.goal.target = 90000;
  assert.equal(currencyOf(state), 'RUB');
  assert.equal(Object.keys(currencySymbols).length, 24);
  const old = decode(JSON.stringify({app:'oddmoney',version:2,data:state}));
  assert.equal(currencyOf(old), 'RUB');
  const eur = decode(JSON.stringify({app:'oddmoney',version:3,data:{...state,currency:'EUR'}}));
  assert.equal(eur.currency, 'EUR');
  assert.equal(eur.drafts[0].amount, 12345.67);
  assert.equal(eur.goal.target, 90000);
  assert.throws(() => decode(JSON.stringify({app:'oddmoney',version:3,data:state})));
  assert.throws(() => validate({...state,currency:'XYZ'}));
});
