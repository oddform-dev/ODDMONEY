'use strict';
const $ = (id) => document.getElementById(id);
const { t: translate, categoryName, billName } = Locale;
// Replace the ruble placeholder only in our own translated UI strings; never rewrite user data.
const currentCurrency = () => currencyOf(db);
const symbol = (code = currentCurrency()) => currencySymbols[code] || currencySymbols.RUB;
const t = (source) => String(translate(source) ?? '').replaceAll('₽', symbol());
const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const fmt = (x) => Locale.formatNumber(x);
const money = (x, code = currentCurrency()) => {
  const sign = symbol(code);
  const prefix = Locale.language() === 'en' &&
    ['USD','EUR','GBP','CNY','JPY','CAD','AUD','INR','SGD','MXN','BRL','KRW'].includes(code);
  return prefix ? sign + fmt(x) : fmt(x) + ' ' + sign;
};
const ruDate = (x) => x.split('-').reverse().join('.');
const displayDate = (x) => Locale.date(x);
const names = ['Основной доход', 'Дополнительный доход']; // Stable CSV type identifiers.
const input = (n) => {
  const s = n.trim().replace(/[   ]/g, '').replace(',', '.');
  return /^\d{1,12}(\.\d{1,2})?$/.test(s) ? Number(s) : null;
};
const field = (id, label, v, type = 'text') =>
  '<label>' +
  label +
  '<input id="' +
  id +
  '" ' +
  (type === 'cash' ? 'inputmode="decimal"' : 'type="' + type + '"') +
  ' maxlength="80" value="' +
  esc(v) +
  '"></label>';
const button = (id, label, style = 'pill') =>
  '<button type="button" class="' + style + '" id="' + id + '">' + label + '</button>';
const key = 'oddmoney-v2';
let db,
  raw,
  recovery = false,
  mode = 0,
  editing = null,
  invalid = false,
  month = today().slice(0, 7),
  filter = '',
  limit = 30;
const draft = () => editing?.draft || db.drafts[mode];
function notice(message) {
  $('notice').hidden = false;
  $('notice').textContent = message;
}
function failure(e) {
  const msg =
    e.name === 'QuotaExceededError' ? t('Место закончилось. Экспортируй копию перед очисткой.') : t(e.message);
  if ($('modal').open) $('msg').textContent = msg;
  notice(msg);
}
// A snapshot replaces a single key. Never write on pagehide, reload or storage events.
function commit(next = db, restoring = false) {
  try {
    check(!recovery || restoring, t('Восстанови данные из корректной копии. Автосохранение остановлено.'));
    check(
      localStorage.getItem(key) === raw,
      t('В другой вкладке есть изменения. Экспортируй текущий вариант и перезагрузи страницу.'),
    );
    const value = JSON.stringify(validate(next));
    localStorage.setItem(key, value);
    raw = value;
    db = next;
    recovery = false;
    $('notice').hidden = true;
    return true;
  } catch (e) {
    failure(e);
    return false;
  }
}
function transact(change) {
  const next = clone(db);
  change(next);
  return commit(next);
}
function modal(title, body) {
  $('modalName').textContent = title;
  $('inside').innerHTML = body;
  $('msg').textContent = '';
  if (!$('modal').open) $('modal').showModal();
  $('modal').scrollTop = 0;
}
function form(title, body, save, label = t('Применить')) {
  modal(
    title,
    '<form id="form" class="fields">' + body + '<button class="primary">' + label + '</button></form>',
  );
  $('form').onsubmit = (e) => {
    e.preventDefault();
    try {
      save();
    } catch (err) {
      $('msg').textContent = t(err.message);
    }
  };
}
function closeModal() {
  $('modal').close();
}
$('x').onclick = closeModal;
function select(i) {
  mode = i;
  applyLanguage();
  invalid = false;
  const d = draft();
  $('income').value = d.amount ? fmt(d.amount) : '';
  $('income').placeholder = '0';
  $('date').value = d.date;
  $('regular').setAttribute('aria-pressed', !i);
  $('extra').setAttribute('aria-pressed', !!i);
  $('regular').disabled = $('extra').disabled = !!editing;
  $('fixed').hidden = !!i;
  document.documentElement.classList.toggle('dark', db.dark);
  $('theme').setAttribute('aria-pressed', db.dark);
  paint();
}
function changed() {
  const d = draft();
  if (d.saved) {
    const prev = db.records.find((r) => r.id === d.saved)?.plan;
    const next = { ...d };
    delete next.saved;
    if (JSON.stringify(prev) !== JSON.stringify(next)) delete d.saved;
  }
  if (!editing) commit();
  paint();
}
function errors(d, c) {
  if (invalid || !d.amount) return t('Введи положительную сумму, до двух знаков после запятой.');
  if (!validDate($('date').value)) return t('Укажи дату поступления.');
  if (c.rem < 0) return t('Для платежей не хватает ') + money(-c.rem) + '.';
  if (c.pct !== 100)
    return (
      (c.pct < 100 ? t('Осталось распределить ') : t('Сверх бюджета ')) +
      money(Math.abs(c.diff)) +
      ' (' +
      fmt(Math.abs(100 - c.pct)) +
      t('%). Измени долю категории.')
    );
  return '';
}
function summary() {
  const g = db.goal,
    p = g.target ? Math.min(100, Math.floor((g.saved / g.target) * 100)) : 0;
  $('goalInfo').textContent = g.target
    ? (g.name || t('Моя цель')) +
      ' · ' +
      money(g.saved) +
      t(' из ') +
      money(g.target) +
      ' · ' +
      p +
      '%' +
      (g.saved >= g.target ? t(' · Цель достигнута') : t(' · Осталось ') + money(round(g.target - g.saved)))
    : t('Укажи цель и отмечай переводы');
  $('progress').value = p;
  $('progress').hidden = !g.target;
  $('recentText').textContent = stats(db.records.filter((r) => r.date.startsWith(today().slice(0, 7))));
}
function stats(rows, code = currentCurrency()) {
  const amount = (x) => money(x, code);
  return rows.length
    ? t('Основной доход ') +
        amount(
          total(
            rows.filter((r) => !r.mode),
            (r) => r.amount,
          ),
        ) +
        t(' · Дополнительный ') +
        amount(
          total(
            rows.filter((r) => r.mode),
            (r) => r.amount,
          ),
        ) +
        t(' · Платежи ') +
        amount(total(rows, (r) => r.fixed)) +
        t(' · К распределению ') +
        amount(total(rows, (r) => r.rem)) +
        t(' · Записей ') +
        rows.length
    : t('За этот период записей нет.');
}
function paint() {
  const d = draft(),
    c = calculate(d),
    err = errors(d, c);
  $('fixedVal').textContent = fmt(c.fixed);
  $('remaining').textContent = invalid ? '…' : money(Math.abs(c.rem));
  $('remaining').classList.toggle('err', c.rem < 0);
  $('leftLabel').textContent = c.rem < 0 ? t('Не хватает') : t('К распределению');
  $('balance').classList.toggle('err', !!err);
  $('balance').textContent = err ? (c.pct !== 100 ? fmt(c.pct) + '%' : '') : '✓ 100%';
  $('equal').textContent = d.equal ? t('Вернуть доли') : t('Поровну');
  $('bar').innerHTML =
    d.cats
      .map((cat) =>
        d.equal || cat.pct
          ? '<span style="flex:' + (d.equal ? 1 : cat.pct) + ';background:' + cat.color + '"></span>'
          : '',
      )
      .join('') +
    (c.pct < 100 ? '<span style="flex:' + (100 - c.pct) + ';background:var(--line)"></span>' : '');
  if (c.pct > 100)
    $('bar').innerHTML =
      '<span style="flex:100;background:var(--line)"></span><span style="flex:' +
      (c.pct - 100) +
      ';background:var(--warn)"></span>';
  $('rows').innerHTML = d.cats
    .map(
      (cat, i) =>
        '<button class="row" data-index="' +
        i +
        '"><i style="background:' +
        cat.color +
        '"></i><span class="name">' +
        esc(categoryName(cat)) +
        '</span><span class="rate">' +
        (d.equal ? '1/' + d.cats.length : fmt(cat.pct) + '%') +
        '</span><strong>' +
        (invalid || c.rem < 0 ? '…' : money(c.amounts[i])) +
        '</strong></button>',
    )
    .join('');
  $('alert').hidden = (!err || (!d.amount && !invalid)) && !d.saved && !editing;
  $('alert').className = err ? 'alert' : 'ok';
  $('alert').textContent =
    err ||
    (editing
      ? t('Редактирование записи от ') + displayDate(editing.date)
      : t('Сохранено в истории · ') + money(d.amount));
  $('save').disabled = !!err || !!d.saved;
  $('copy').disabled = !!err;
  $('save').textContent = d.saved ? t('Сохранено ✓') : editing ? t('Обновить запись') : t('Сохранить в историю');
  $('under').innerHTML = editing
    ? button('cancelEdit', t('Отменить правки'), 'link')
    : d.saved
      ? '<div class="between">' +
        button('undo', t('Отменить запись'), 'link') +
        button('next', t('Ещё выплата'), 'link') +
        '</div>'
      : d.equal
        ? t('Поровну с точным распределением')
        : t('Нажми на категорию, чтобы изменить долю');
  if (editing)
    $('cancelEdit').onclick = () => {
      editing = null;
      select(mode);
    };
  else if (d.saved) {
    $('undo').onclick = () => remove(d.saved);
    $('next').onclick = () => startNew(false);
  }
  summary();
}
function applyLanguage() {
  document.documentElement.lang = Locale.language();
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
}
function currencyName(code) {
  try {
    return new Intl.DisplayNames([Locale.language()], { type: 'currency' }).of(code) || code;
  } catch {
    return code;
  }
}
function settings() {
  const selectedLanguage = Locale.language();
  const selectedCurrency = currentCurrency();
  const options = Object.keys(currencySymbols).map((code) =>
    '<option value="' + code + '"' + (code === selectedCurrency ? ' selected' : '') + '>' +
    esc(code + ' · ' + currencyName(code) + ' (' + symbol(code) + ')') + '</option>'
  ).join('');
  form(
    t('Настройки'),
    '<div class="settings-group"><label for="settingLanguage">' + t('Язык интерфейса') + '</label>' +
      '<select id="settingLanguage"><option value="ru"' + (selectedLanguage === 'ru' ? ' selected' : '') + '>Русский</option>' +
      '<option value="en"' + (selectedLanguage === 'en' ? ' selected' : '') + '>English</option></select></div>' +
    '<div class="settings-group"><label for="settingCurrency">' + t('Валюта бюджета') + '</label>' +
      '<select id="settingCurrency">' + options + '</select></div>' +
    '<p class="sub settings-hint">' + t('Одна валюта для всех доходов, категорий, истории и цели. Курсы валют не используются.') + '</p>',
    () => {
      const language = $('settingLanguage').value;
      const currency = $('settingCurrency').value;
      check(validCurrency(currency), t('Неизвестная валюта бюджета'));
      if (currency !== selectedCurrency) {
        const hasAmounts = db.records.length || db.goal.target || db.goal.saved ||
          db.drafts.some((d) => d.amount || d.bills.some((b) => b.amount)) ||
          (editing && (editing.draft.amount || editing.draft.bills.some((b) => b.amount)));
        if (hasAmounts && !confirm(t('Смена валюты заменит обозначение всех сумм, включая историю и цель. Числа не будут пересчитаны. Продолжить?'))) return;
        if (!transact((n) => { n.currency = currency; })) return;
      }
      const previous = Locale.language();
      Locale.setLanguage(language);
      const noticeText = $('notice').firstChild;
      if (noticeText?.nodeType === Node.TEXT_NODE)
        noticeText.nodeValue = Locale.translateNotice(noticeText.nodeValue, previous);
      closeModal();
      applyLanguage();
      if (!invalid && draft().amount) $('income').value = fmt(draft().amount);
      paint();
    },
    t('Сохранить настройки'),
  );
}
$('settings').onclick = settings;
$('regular').onclick = () => select(0);
$('extra').onclick = () => select(1);
$('theme').onclick = () => {
  if (transact((n) => (n.dark = !n.dark))) {
    document.documentElement.classList.toggle('dark', db.dark);
    $('theme').setAttribute('aria-pressed', db.dark);
  }
};
$('income').onfocus = () => $('income').select();
$('income').oninput = (e) => {
  const n = input(e.target.value);
  invalid = n === null && e.target.value !== '';
  if (invalid) {
    paint();
    return;
  }
  draft().amount = n || 0;
  changed();
};
$('income').onblur = () => {
  if (!invalid && draft().amount) $('income').value = fmt(draft().amount);
};
function refreshBills(d) {
  for (const b of d.bills) {
    if (!b.repeat) continue;
    const m = d.date.slice(0, 7);
    b.skip = db.records.some(
      (r) =>
        r.id !== editing?.id && r.date.startsWith(m) && r.plan?.bills.some((x) => x.id === b.id && !x.skip),
    );
    if (b.due && !b.due.startsWith(m)) {
      const last = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
      b.due = m + '-' + String(Math.min(last, +b.due.slice(-2))).padStart(2, '0');
      b.paid = false;
    }
  }
}
$('date').onchange = (e) => {
  if (validDate(e.target.value)) {
    draft().date = e.target.value;
    refreshBills(draft());
    changed();
  } else paint();
};
$('equal').onclick = () => {
  draft().equal = !draft().equal;
  changed();
};
function startNew(confirmReset) {
  if (editing) {
    notice(t('Заверши редактирование записи.'));
    return;
  }
  if (
    confirmReset &&
    !confirm(t('Начать новый расчёт с текущими категориями и повторяемыми платежами? История сохранится.'))
  )
    return;
  const d = clone(draft());
  d.amount = 0;
  d.date = today();
  delete d.saved;
  d.bills = d.bills.filter((b) => b.repeat);
  refreshBills(d);
  if (transact((n) => (n.drafts[mode] = d))) {
    select(mode);
    $('income').focus();
  }
}
$('reset').onclick = () => startNew(true);
$('save').onclick = () => {
  const d = draft(),
    c = calculate(d);
  if (d.saved || errors(d, c)) return;
  const record = {
    id: editing?.id || uid(),
    mode,
    date: d.date,
    amount: d.amount,
    fixed: c.fixed,
    rem: c.rem,
    plan: clone(d),
    items: d.cats.map((cat, i) => ({
      name: cat.name,
      pct: d.equal ? 100 / d.cats.length : cat.pct,
      amount: c.amounts[i],
    })),
  };
  if (
    transact((n) => {
      if (editing) n.records[n.records.findIndex((r) => r.id === record.id)] = record;
      else n.records.unshift(record);
      if (!editing || n.drafts[mode].saved === record.id)
        n.drafts[mode] = { ...clone(d), saved: record.id };
    })
  ) {
    editing = null;
    select(mode);
    $('alert').hidden = false;
    $('alert').className = 'ok';
    $('alert').textContent = t('Запись сохранена · ') + money(record.amount);
  }
};
$('copy').onclick = async () => {
  const d = draft(),
    c = calculate(d);
  if (errors(d, c)) return;
  const text = [
    'ODDMONEY · ' + currentCurrency() + ' · ' + displayDate(d.date),
    t(names[mode]) + ' ' + money(d.amount),
    t('Платежи ') + money(c.fixed),
    t('К распределению ') + money(c.rem),
    ...d.cats.map(
      (cat, i) =>
        categoryName(cat) +
        ' · ' +
        money(c.amounts[i]) +
        ' (' +
        (d.equal ? '1/' + d.cats.length : fmt(cat.pct) + '%') +
        ')',
    ),
  ].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    $('copy').textContent = t('Скопировано ✓');
    setTimeout(() => ($('copy').textContent = t('Скопировать план')), 1300);
  } catch {
    prompt(t('Скопируй план'), text);
  }
};
function category(i) {
  const d = draft(),
    old = d.cats[i],
    rest = round(
      100 -
        total(
          d.cats.filter((_, k) => k !== i),
          (c) => c.pct,
        ),
    );
  form(
    old ? t('Категория') : t('Новая категория'),
    field('catName', t('Название'), old ? categoryName(old) : '') +
      field('share', t('Доля, %'), old?.pct ?? Math.max(0, rest), 'cash') +
      (rest >= 0 ? button('fill', t('Довести итог до 100% · ') + fmt(rest) + '%') : '') +
      (d.equal ? t('<p class="sub">Изменение доли отключит режим «Поровну».</p>') : '') +
      (old && d.cats.length > 1 ? button('deleteCat', t('Удалить категорию'), 'link err') : ''),
    () => {
      let name = $('catName').value.trim();
      if (old && name === categoryName(old)) name = old.name;
      const pct = input($('share').value);
      check(name && pct !== null && pct <= 100, t('Укажи название и долю от 0 до 100%.'));
      d.cats[i] = { id: old?.id || uid(), name, pct, color: old?.color || palette[i % palette.length] };
      if (old?.pct !== pct) d.equal = false;
      closeModal();
      changed();
    },
  );
  if ($('fill')) $('fill').onclick = () => ($('share').value = rest);
  if ($('deleteCat'))
    $('deleteCat').onclick = () => {
      if (confirm(t('Удалить «') + categoryName(old) + '»?')) {
        d.cats.splice(i, 1);
        closeModal();
        changed();
      }
    };
}
$('add').onclick = () => category(draft().cats.length);
$('rows').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) category(+b.dataset.index);
};
$('fixed').onclick = () => {
  const bills = clone(draft().bills);
  form(
    t('Обязательные платежи'),
    t('<p class="sub">Повторяемые платежи переносятся в новый расчёт. Уже учтённые в этом месяце отключаются. Отметка об оплате сохраняется в плане.</p><div id="bills"></div>') +
      button('addBill', t('＋ Добавить платёж')),
    () => {
      const list = [...$('bills').children].map((el) => {
        const get = (k) => el.querySelector('.' + k),
          amount = input(get('sum').value),
          displayName = get('title').value.trim(),
          previous = bills.find((b) => b.id === el.dataset.id),
          name = previous && displayName === billName(previous) ? previous.name : displayName;
        check(name && amount !== null, t('Проверь название и сумму платежа.'));
        return {
          id: el.dataset.id,
          name,
          amount,
          due: get('due').value,
          skip: !get('include').checked,
          paid: get('paid').checked,
          repeat: get('repeat').checked,
        };
      });
      draft().bills = list;
      closeModal();
      changed();
    },
  );
  function add(b) {
    const el = document.createElement('div');
    el.className = 'bill';
    el.dataset.id = b.id;
    el.innerHTML =
      t('<label>Название<input class="title" maxlength="60" value="') +
      esc(billName(b)) +
      t('"></label><label>Сумма, ₽<input class="sum" inputmode="decimal" value="') +
      b.amount +
      t('"></label><label>Срок<input class="due" type="date" value="') +
      (b.due || '') +
      '"></label>' +
      [
        ['include', t('Вычесть сейчас'), !b.skip],
        ['repeat', t('Каждый месяц'), b.repeat],
        ['paid', t('Оплачено'), b.paid],
      ]
        .map(
          ([k, l, on]) =>
            '<label><input type="checkbox" class="' +
            k +
            '" ' +
            (on ? 'checked' : '') +
            '>' +
            l +
            '</label>',
        )
        .join('') +
      t('<button type="button" class="link err">Убрать</button>');
    el.querySelector('button').onclick = () => el.remove();
    $('bills').append(el);
  }
  bills.forEach(add);
  $('addBill').onclick = () => {
    add({ id: uid(), name: '', amount: 0, repeat: true });
    $('bills').lastChild.querySelector('input').focus();
  };
};
$('plans').onclick = () => {
  form(
    t('Шаблоны'),
    t('<p class="sub">В шаблон входят категории и доли для выбранного типа дохода.</p><div id="templates"></div>') +
      field('planName', t('Название шаблона'), '') +
      button('defaults', t('Вернуть стартовые категории'), 'link'),
    () => {
      const name = $('planName').value.trim();
      check(name, t('Укажи название'));
      if (transact((n) => n.plans.push({ name, mode, cats: clone(draft().cats), equal: draft().equal })))
        closeModal();
    },
    t('Сохранить шаблон'),
  );
  const apply = (plan) => {
    draft().cats = clone(plan.cats);
    draft().equal = plan.equal;
    closeModal();
    changed();
  };
  $('defaults').onclick = () => {
    if (confirm(t('Заменить текущие категории стартовыми?'))) apply(fresh(mode));
  };
  db.plans.forEach((p, i) => {
    if (p.mode !== mode) return;
    const el = document.createElement('div');
    el.className = 'between';
    el.innerHTML = button('use' + i, esc(p.name), 'link') + button('del' + i, t('Удалить'), 'link err');
    $('templates').append(el);
    el.firstChild.onclick = () => apply(p);
    el.lastChild.onclick = () => {
      if (confirm(t('Удалить шаблон?')) && transact((n) => n.plans.splice(i, 1))) $('plans').click();
    };
  });
};
$('goal').onclick = () => {
  const g = db.goal,
    options = new Map(db.drafts.flatMap((d) => d.cats.map((c) => [c.id, categoryName(c)])));
  if (!options.has(g.link)) options.set(g.link, t('Прежняя категория'));
  const d = draft(),
    i = d.cats.findIndex((c) => c.id === g.link),
    amount = calculate(d).amounts[i] || 0;
  form(
    t('Цель накоплений'),
    field('goalName', t('На что копим'), g.name) +
      field('target', t('Цель, ₽'), g.target, 'cash') +
      field('saved', t('Уже накоплено, ₽'), g.saved, 'cash') +
      t('<label>Категория <select id="linked">') +
      [...options]
        .map(
          ([id, name]) =>
            '<option value="' +
            id +
            '" ' +
            (g.link === id ? 'selected' : '') +
            '>' +
            esc(name) +
            '</option>',
        )
        .join('') +
      '</select></label><p class="sub" id="progressText"></p>' +
      field('contribution', t('Фактически переведено сейчас, ₽'), 0, 'cash') +
      (amount && !invalid ? button('suggest', t('Подставить из плана · ') + money(amount)) : '') +
      t('<p class="sub">Сохранение плана не увеличивает накопления. Чтобы отменить взнос, измени накопленную сумму.</p>'),
    () => {
      const target = input($('target').value),
        saved = input($('saved').value),
        plus = input($('contribution').value);
      check(target !== null && saved !== null && plus !== null, t('Проверь суммы'));
      if (
        transact(
          (n) =>
            (n.goal = {
              name: $('goalName').value.trim(),
              target,
              saved: round(saved + plus),
              link: $('linked').value,
            }),
        )
      ) {
        closeModal();
        summary();
      }
    },
    t('Сохранить цель и взнос'),
  );
  const preview = () => {
    const target = input($('target').value),
      sum = round(input($('saved').value) + input($('contribution').value));
    $('progressText').textContent =
      t('После сохранения ') +
      money(sum) +
      (target ? ' · ' + Math.min(100, Math.floor((sum / target) * 100)) + '%' : '');
    if ($('suggest')) $('suggest').hidden = $('linked').value !== g.link;
  };
  $('form').oninput = preview;
  if ($('suggest'))
    $('suggest').onclick = () => {
      $('contribution').value = amount;
      preview();
    };
  preview();
};
function remove(id) {
  if (!confirm(t('Удалить запись? Взносы в цель останутся без изменений.'))) return;
  const prev = db.records.find((r) => r.id === id);
  if (
    transact((n) => {
      n.records = n.records.filter((r) => r.id !== id);
      for (const d of n.drafts) if (d.saved === id) delete d.saved;
    })
  ) {
    closeModal();
    select(mode);
    notice(t('Запись удалена. '));
    const b = document.createElement('button');
    b.textContent = t('Вернуть');
    b.dataset.i18n = 'Вернуть';
    b.onclick = () => {
      if (
        transact((n) => {
          n.records.unshift(prev);
          if (JSON.stringify(n.drafts[prev.mode]) === JSON.stringify(prev.plan))
            n.drafts[prev.mode].saved = id;
        })
      )
        select(mode);
    };
    $('notice').append(b);
  }
}
function planOf(r) {
  if (r.plan) return clone(r.plan);
  const d = fresh(r.mode);
  d.amount = r.amount;
  d.date = r.date;
  if (r.fixed)
    d.bills = [
      { name: 'Обязательные расходы', id: uid(), amount: r.fixed, paid: false, skip: false, repeat: false },
    ];
  if (r.items.length)
    d.cats = r.items.map((it, i) => ({
      name: it.name,
      id: uid(),
      color: palette[i % palette.length],
      pct: it.pct,
    }));
  return d;
}
function historyView() {
  if (editing) {
    notice(t('Заверши редактирование записи.'));
    return;
  }
  const rows = db.records
    .filter((r) => (!month || r.date.startsWith(month)) && (!filter || r.mode === +filter))
    .sort((a, b) => b.date.localeCompare(a.date));
  modal(
    t('История и статистика'),
    t('<div class="fields"><div class="between"><input aria-label="Месяц" id="month" type="month" value="') +
      esc(month) +
      '">' +
      button('all', t('За всё время')) +
      t('<select id="filter" aria-label="Тип"><option value="">Все доходы</option><option value="0">Основной</option><option value="1">Дополнительный</option></select></div><p class="sub">') +
      stats(rows) +
      '</p><div id="records"></div>' +
      (rows.length > limit ? button('more', t('Показать ещё')) : '') +
      (rows.length ? button('clear', t('Удалить выбранные записи (') + rows.length + ')', 'link err') : '') +
      '</div>',
  );
  $('filter').value = filter;
  $('filter').onchange = (e) => {
    filter = e.target.value;
    limit = 30;
    historyView();
  };
  $('month').onchange = (e) => {
    month = e.target.value;
    limit = 30;
    historyView();
  };
  $('all').onclick = () => {
    month = '';
    historyView();
  };
  if ($('more'))
    $('more').onclick = () => {
      const scroll = $('modal').scrollTop;
      limit += 30;
      historyView();
      $('modal').scrollTop = scroll;
    };
  if ($('clear'))
    $('clear').onclick = () => {
      const ids = new Set(rows.map((r) => r.id));
      if (
        confirm(
          t('Удалить все записи по фильтру (') +
            ids.size +
            t('), включая скрытые? Рекомендуется предварительно экспортировать JSON.'),
        ) &&
        transact((n) => {
          n.records = n.records.filter((r) => !ids.has(r.id));
          for (const d of n.drafts) if (ids.has(d.saved)) delete d.saved;
        })
      ) {
        paint();
        historyView();
      }
    };
  for (const r of rows.slice(0, limit)) {
    const el = document.createElement('details');
    el.innerHTML =
      '<summary><span>' +
      money(r.amount) +
      '</span>' +
      displayDate(r.date) +
      '</summary><p>' +
      t(names[r.mode]) +
      t('</p><p class="sub">Платежи ') +
      money(r.fixed) +
      t(' · Остаток ') +
      money(r.rem) +
      '</p>' +
      (r.plan?.bills || [])
        .filter((b) => !b.skip)
        .map(
          (b) =>
            '<p class="sub">' +
            esc(billName(b)) +
            ' · ' +
            money(b.amount) +
            (b.paid ? t(' · оплачено') : t(' · резерв')) +
            (b.due ? ' · ' + displayDate(b.due) : '') +
            '</p>',
        )
        .join('') +
      r.items
        .map(
          (it, i) =>
            '<div class="between">' +
            esc(r.plan?.cats[i]?.name === it.name ? categoryName(r.plan.cats[i]) : it.name) +
            ' · ' +
            fmt(it.pct) +
            '% <b>' +
            money(it.amount) +
            '</b></div>',
        )
        .join('') +
      t('<div class="between"><button class="link editRow">Изменить</button><button class="link repeat">Повторить план</button><button class="link err del">Удалить</button></div>');
    $('records').append(el);
    el.querySelector('.editRow').onclick = () => {
      editing = { id: r.id, date: r.date, draft: planOf(r) };
      closeModal();
      select(r.mode);
      scrollTo(0, 0);
    };
    el.querySelector('.repeat').onclick = () => {
      if (!confirm(t('Заменить категории текущего плана для этого вида дохода?'))) return;
      const plan = planOf(r);
      closeModal();
      select(r.mode);
      if (draft().saved) startNew(false);
      draft().cats = plan.cats;
      draft().equal = plan.equal;
      changed();
      scrollTo(0, 0);
    };
    el.querySelector('.del').onclick = () => remove(r.id);
  }
}
$('show').onclick = $('historyBtn').onclick = historyView;
function download(data, ext, label) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([data], { type: ext === 'json' ? 'application/json' : 'text/csv;charset=utf-8' }),
  );
  a.download = 'ODDMONEY-' + label + '-' + today() + '.' + ext;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function backup() {
  if (recovery) {
    try {
      download(
        raw ||
          JSON.stringify({
            app: 'kuda-babki',
            version: 1,
            data: Object.fromEntries(
              Object.keys(localStorage)
                .filter((k) => k.startsWith('kudaBabki'))
                .map((k) => [k, localStorage.getItem(k)]),
            ),
          }),
        'json',
        'recovery',
      );
    } catch (e) {
      failure(e);
    }
    return;
  }
  download(
    JSON.stringify(
      { app: 'oddmoney', version: 3, exportedAt: new Date().toISOString(), data: { ...db, currency: currentCurrency() } },
      null,
      2,
    ),
    'json',
    'backup',
  );
}
function csv(detail) {
  const rows = [
    detail
      ? ['ID', t('Категория'), t('Процент'), t('Сумма'), t('Валюта')]
      : ['ID', ...['Дата', 'Тип', 'Доход', 'Платежи', 'Остаток', 'Категории JSON', 'Валюта'].map(t)],
  ];
  for (const r of db.records) {
    if (detail) for (const it of r.items) rows.push([r.id, it.name, it.pct, it.amount, currentCurrency()]);
    else rows.push([r.id, r.date, t(names[r.mode]), r.amount, r.fixed, r.rem, JSON.stringify(r.items), currentCurrency()]);
  }
  const quote = (v) => '"' + (/^[=+@\-\t\r]/.test(v) ? "'" : '') + String(v).replaceAll('"', '""') + '"';
  download(
    '\uFEFF' + rows.map((row) => row.map(quote).join(';')).join('\r\n'),
    'csv',
    detail ? 'categories' : 'history',
  );
}
function parseCSV(text) {
  const rows = [];
  let row = [],
    value = '',
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === ';' || c === '\n')) {
      row.push(value);
      value = '';
      if (c === '\n') {
        rows.push(row);
        row = [];
      }
    } else value += c;
  }
  check(!quoted);
  return rows;
}
function importCSV(text) {
  const [header, ...rows] = parseCSV(
    text
      .replace(/^\uFEFF/, '')
      .trim()
      .replace(/\r\n?/g, '\n') + '\n',
  );
  check(rows.length, t('Нет записей'));
  const list = [];
  const oldHeaders = ['ID;Дата;Тип;Доход;Платежи;Остаток;Категории JSON', 'ID;Date;Type;Income;Payments;Remaining;Categories JSON'];
  const headerText = header.join(';');
  const hasCurrency = [oldHeaders[0] + ';Валюта', oldHeaders[1] + ';Currency'].includes(headerText);
  const mismatch = t('Валюта CSV не совпадает с валютой бюджета. Используй историю в той же валюте или полную копию JSON.');
  if (hasCurrency || oldHeaders.includes(headerText)) {
    for (const [id, date, type, a, b, c, items, code] of rows) {
      check((hasCurrency ? code : 'RUB') === currentCurrency(), mismatch);
      check(!hasCurrency || validCurrency(code), t('Неизвестная валюта бюджета'));
      const amount = input(a),
        fixed = input(b),
        rem = input(c);
      check(number(amount) && number(fixed) && number(rem) && round(amount - fixed) === rem);
      list.push({ id, date, mode: Locale.incomeMode(type), amount, fixed, rem, items: JSON.parse(items) });
    }
  } else {
    check(
      header.join(';') === 'Дата;Основной доход;Обязательные платежи;Остаток;Категория;Процент;Сумма',
      t('Нужен CSV истории ODDMONEY. Детализация категорий отдельно не восстанавливает выплаты.'),
    );
    check(currentCurrency() === 'RUB', mismatch);
    let current = null,
      pct = 0;
    for (const [date, a, b, c, name, p, v] of rows) {
      if (
        !current ||
        (pct === 100 &&
          (input(p) !== 0 ||
            ruDate(current.date) !== date ||
            current.amount !== input(a) ||
            current.fixed !== input(b)))
      ) {
        current = oldRecord({ date, salary: input(a), fixed: input(b), remaining: input(c) }, 0);
        list.push(current);
        pct = 0;
      }
      check(
        ruDate(current.date) === date &&
          current.amount === input(a) &&
          current.fixed === input(b) &&
          current.rem === input(c) &&
          name &&
          number(input(p)) &&
          number(input(v)),
        t('Не удалось разделить выплаты в CSV'),
      );
      current.items.push({ name, pct: input(p), amount: input(v) });
      pct = round(pct + input(p));
      check(pct <= 100);
    }
    check(pct === 100, t('Неполная запись CSV'));
  }
  const sig = (r) =>
    JSON.stringify([r.date, r.mode, r.amount, r.fixed, r.rem, r.items.map((i) => [i.name, i.amount])]);
  const seen = new Map();
  for (const r of db.records) seen.set(sig(r), (seen.get(sig(r)) || 0) + 1);
  const result = list.filter((r) => {
    if (db.records.some((x) => x.id === r.id)) return false;
    const s = sig(r);
    if (!seen.get(s)) return true;
    seen.set(s, seen.get(s) - 1);
    return false;
  });
  check(result.length, t('Эти записи уже есть в истории.'));
  return validate({ ...db, records: [...result, ...db.records] });
}
function tools() {
  if (editing) {
    notice(t('Заверши редактирование перед импортом.'));
    return;
  }
  modal(
    t('Копия и перенос'),
    t('<div class="fields"><p class="sub">JSON содержит оба дохода, историю, категории, цель, шаблоны и настройки бюджета, включая валюту. Язык интерфейса хранится в браузере отдельно. Храни файл в надёжном месте.</p>') +
      button('export', t('Сохранить копию JSON'), 'primary') +
      t('<label class="pill" for="file">Импортировать JSON или CSV</label><input id="file" type="file" accept=".json,.csv,application/json,text/csv">') +
      t('<p class="sub">JSON заменяет данные и валюту после подтверждения. CSV истории добавляет выплаты только в той же валюте. Старые CSV без валюты считаются рублёвыми. Отдельная таблица категорий предназначена для анализа.</p>') +
      button('csv', t('Экспорт истории CSV')) +
      button('details', t('Экспорт категорий CSV')) +
      '</div>',
  );
  $('export').onclick = backup;
  $('csv').onclick = () => csv(false);
  $('details').onclick = () => csv(true);
  $('file').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    $('msg').textContent = t('Проверяю файл…');
    try {
      const text = await file.text(),
        isCSV =
          /\.csv$/i.test(file.name) || (!text.trimStart().startsWith('{') && !/\.json$/i.test(file.name));
      if (!$('modal').open || e.target !== $('file')) return;
      check(!recovery || !isCSV, t('Для восстановления нужна полная копия JSON'));
      const next = isCSV ? importCSV(text) : decode(text);
      if (!isCSV && next.records.length === 0 && db.records.length > 0)
        check(confirm(t('В копии нет записей. Продолжить замену истории?')), t('Импорт отменён'));
      if (!$('modal').open || e.target !== $('file')) return;
      const report = isCSV
        ? t('Будет добавлено записей · ') + (next.records.length - db.records.length)
        : t('Текущие данные будут заменены. Сначала сохрани копию, если они нужны.');
      modal(
        t('Проверка импорта'),
        '<div class="fields"><p>' +
          report +
          t('</p><p class="sub">После импорта</p><p>') +
          stats(next.records, currencyOf(next)) +
          t('</p><p>Цель · ') +
          esc(next.goal.name || t('без названия')) +
          ' · ' +
          money(next.goal.saved, currencyOf(next)) +
          '</p><p class="sub">' + t('После импорта валюта бюджета · ') + esc(currencyOf(next)) + '</p>' +
          button('before', t('Сохранить текущие данные JSON')) +
          button('apply', t('Подтвердить импорт'), 'primary') +
          button('cancel', t('Отмена'), 'link') +
          '</div>',
      );
      $('before').onclick = backup;
      $('cancel').onclick = closeModal;
      $('apply').onclick = () => {
        if (commit(next, true)) {
          closeModal();
          month = '';
          filter = '';
          select(0);
          scrollTo(0, 0);
          notice(t('Импорт завершён. Записей в истории · ') + db.records.length + ' ');
          const b = document.createElement('button');
          b.textContent = 'OK';
          b.onclick = () => ($('notice').hidden = true);
          $('notice').append(b);
        }
      };
    } catch (err) {
      $('msg').textContent = t('Импорт отменён. Данные не изменены. ') + t(err.message);
    }
  };
}
$('tools').onclick = $('backup').onclick = tools;
try {
  raw = localStorage.getItem(key);
  db = raw === null ? legacy(localStorage) : validate(JSON.parse(raw));
  select(0);
  if (raw === null && Object.keys(localStorage).some((k) => k.startsWith('kudaBabki'))) commit();
} catch (err) {
  db = legacy({});
  recovery = true;
  select(0);
  notice(t('Не удалось прочитать данные. Хранилище не изменено. ') + t(err.message));
}
window.addEventListener('storage', (e) => {
  if ((e.key === key || !e.key) && localStorage.getItem(key) !== raw)
    notice(
      t('Данные изменились в другой вкладке. Перед продолжением перезагрузи страницу. Черновик можно экспортировать.'),
    );
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(async () => {
      if (await caches.match('./app.js')) {
        $('offline').hidden = false;
        $('offline').dataset.i18nTitle = 'Доступно без интернета';
        $('offline').title = t('Доступно без интернета');
      }
    })
    .catch(() => {});
}
