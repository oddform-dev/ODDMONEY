'use strict';
const uid = () =>
  globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
const clone = (o) => JSON.parse(JSON.stringify(o));
const today = () => {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const round = (n) => Math.round(n * 100) / 100;
const total = (rows, get) => round(rows.reduce((n, r) => n + get(r), 0));
const number = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1e12;
const validDate = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().startsWith(d);
const check = (v, msg = 'Повреждены данные файла') => {
  if (!v) throw Error(msg);
};
// A budget has a single accounting currency. Historical data without a currency is RUB.
const currencySymbols = Object.freeze({
  RUB:'₽', USD:'$', EUR:'€', GBP:'£', CNY:'CN¥', JPY:'JP¥', KZT:'₸', BYN:'Br',
  UAH:'₴', TRY:'₺', CHF:'CHF', CAD:'CA$', AUD:'A$', INR:'₹', PLN:'zł', CZK:'Kč',
  SEK:'SEK', NOK:'NOK', DKK:'DKK', AED:'AED', SGD:'S$', MXN:'MX$', BRL:'R$', KRW:'₩'
});
const validCurrency = (code) => typeof code === 'string' && Object.hasOwn(currencySymbols, code);
const currencyOf = (state) => validCurrency(state?.currency) ? state.currency : 'RUB';
const palette = ['#9d77ee', '#f0a755', '#3eb893', '#5694e1', '#e87d98', '#8b9db2', '#ea86da', '#35adbf'];
function fresh(mode) {
  const names = [
    'Жильё и счета',
    'Повседневные расходы',
    'Накопления',
    'Транспорт',
    'Личные расходы',
    'Резерв',
  ];
  const ids = ['home', 'daily', 'savings', 'transport', 'personal', 'reserve'];
  const cats = (mode ? [1, 2, 0, 5] : [0, 1, 2, 3, 4, 5]).map((k, i) => ({
    name: names[k],
    id: ids[k],
    color: palette[k],
    pct: (mode ? [40, 25, 20, 15] : [35, 25, 15, 10, 10, 5])[i],
  }));
  return { cats, bills: [], amount: 0, date: today(), equal: false };
}
function allocate(rem, cats, equal) {
  const factor = Number.isInteger(rem) ? 1 : 100;
  const units = Math.round(rem * factor);
  const parts = cats.map((c, i) => {
    const raw = units * (equal ? 1 / cats.length : c.pct / 100);
    return { i, amount: Math.floor(raw), fraction: raw - Math.floor(raw) };
  });
  const target = equal ? units : Math.round((units * cats.reduce((sum, c) => sum + c.pct, 0)) / 100);
  const left = target - total(parts, (x) => x.amount);
  [...parts]
    .sort((a, b) => b.fraction - a.fraction)
    .slice(0, left)
    .forEach((p) => p.amount++);
  return parts.map((p) => p.amount / factor);
}
function calculate(d) {
  const fixed = total(
    d.bills.filter((b) => !b.skip),
    (b) => b.amount,
  );
  const rem = round(d.amount - fixed),
    pct = d.equal ? 100 : total(d.cats, (c) => c.pct);
  const amounts = allocate(Math.max(0, rem), d.cats, d.equal);
  return { fixed, rem, pct, amounts, diff: round(rem - total(amounts, (n) => n)) };
}
function validate(db) {
  const str = (s) => typeof s === 'string';
  const validId = (s) => str(s) && /^[\w-]{1,120}$/.test(s);
  function categories(cats) {
    check(Array.isArray(cats) && cats.length && new Set(cats.map((c) => c.id)).size === cats.length);
    for (const c of cats)
      check(
        validId(c.id) &&
          str(c.name) &&
          number(c.pct) &&
          c.pct <= 100 &&
          str(c.color) &&
          /^#[0-9a-f]{6}$/i.test(c.color),
      );
  }
  function draft(d) {
    categories(d.cats);
    check(number(d.amount) && validDate(d.date) && typeof d.equal === 'boolean' && Array.isArray(d.bills));
    for (const b of d.bills)
      check(
        validId(b.id) &&
          number(b.amount) &&
          str(b.name) &&
          (!b.due || validDate(b.due)) &&
          typeof b.repeat === 'boolean' &&
          typeof b.skip === 'boolean' &&
          typeof b.paid === 'boolean',
      );
    if (d.saved) check(validId(d.saved));
  }
  check(
    Array.isArray(db.drafts) &&
      db.drafts.length === 2 &&
      Array.isArray(db.records) &&
      Array.isArray(db.plans),
  );
  db.drafts.forEach(draft);
  check(new Set(db.records.map((r) => r.id)).size === db.records.length);
  for (const r of db.records) {
    check(
      validId(r.id) &&
        [0, 1].includes(r.mode) &&
        validDate(r.date) &&
        number(r.amount) &&
        number(r.fixed) &&
        number(r.rem) &&
        Array.isArray(r.items),
    );
    for (const i of r.items) check(str(i.name) && number(i.amount) && number(i.pct));
    if (r.plan) draft(r.plan);
  }
  for (const plan of db.plans) {
    check(str(plan.name) && typeof plan.equal === 'boolean' && [0, 1].includes(plan.mode));
    categories(plan.cats);
  }
  check(db.currency === undefined || validCurrency(db.currency), 'Неизвестная валюта бюджета');
  const g = db.goal;
  check(
    str(g.name) && number(g.target) && number(g.saved) && validId(g.link) && typeof db.dark === 'boolean',
  );
  return db;
}
function oldRecord(h, mode) {
  const date = validDate(h.date)
    ? h.date
    : h.date
        .split('.')
        .reverse()
        .map((v) => v.padStart(2, '0'))
        .join('-');
  const amount = mode ? h.amount : h.salary;
  const fixed = mode ? 0 : (h.fixed ?? 0);
  check(number(amount) && number(fixed) && amount >= fixed);
  return {
    id: uid(),
    mode,
    date,
    amount,
    fixed,
    rem: mode ? amount : (h.remaining ?? round(amount - fixed)),
    items: (h.items || []).map((i) => ({ name: i.name, pct: i.pct, amount: i.amount })),
  };
}
// Legacy keys are read only. Keep the original data intact for rollback.
function legacy(data) {
  const read = (k, f) => (data['kudaBabki' + k] == null ? f : JSON.parse(data['kudaBabki' + k]));
  const a = fresh(0),
    b = fresh(1),
    s = read('State', null),
    goal = read('Goal', {});
  if (s !== null) {
    a.amount = s.salary;
    a.cats = s.allocations;
    a.bills = ['credit', 'mortgage', 'other'].map((id, i) => ({
      id,
      name: ['Кредит', 'Ипотечный резерв', 'Другие расходы'][i],
      amount: s[id] ?? 0,
      repeat: true,
      skip: false,
      paid: false,
    }));
  }
  b.cats = read('AdvanceAllocations', b.cats);
  b.amount = Number(data.kudaBabkiAdvanceAmount || 0);
  for (const d of [a, b]) {
    for (const cat of d.cats) {
      if (!cat.color) cat.color = palette[d.cats.indexOf(cat) % palette.length];
    }
  }
  const records = ['History', 'AdvanceHistory'].flatMap((key, mode) =>
    read(key, []).map((h) => oldRecord(h, mode)),
  );
  return validate({
    drafts: [a, b],
    records,
    plans: [],
    dark: data['oddmoney-theme'] === 'dark',
    goal: { name: goal.name ?? '', target: goal.target ?? 0, saved: goal.saved ?? 0, link: 'savings' },
  });
}
function decode(text) {
  const f = JSON.parse(text.replace(/^\uFEFF/, ''));
  if (f?.app === 'oddmoney' && f.version === 2) return validate(f.data);
  if (f?.app === 'oddmoney' && f.version === 3) {
    check(validCurrency(f.data?.currency), 'Неизвестная валюта бюджета');
    return validate(f.data);
  }
  check(
    f?.app === 'kuda-babki' && f.version === 1 && f.data && typeof f.data === 'object',
    'Нужна резервная копия ODDMONEY версии 1, 2 или 3',
  );
  const keys = Object.keys(f.data);
  check(
    keys.length &&
      keys.every(
        (k) =>
          typeof f.data[k] === 'string' &&
          /^kudaBabki(State|Goal|History|AdvanceAmount|AdvanceAllocations|AdvanceHistory)$/.test(k),
      ),
    'Пустая или неизвестная копия',
  );
  check(
    Object.values(f.data).every((v) => v !== 'null'),
    'Пустой раздел копии',
  );
  return legacy(f.data);
}
if (typeof module !== 'undefined')
  module.exports = { allocate, calculate, fresh, legacy, decode, validate, currencySymbols, validCurrency, currencyOf };
