'use strict';
// UI locale is independent of budget data. Russian keys keep legacy data/CSV compatible.
const Locale = (() => {
  const dictionary = {
  "Основной доход": "Primary income",
  "Дополнительный доход": "Additional income",
  "Дополнительный": "Additional",
  "Место закончилось. Экспортируй копию перед очисткой.": "Storage is full. Export a backup before clearing data.",
  "Восстанови данные из корректной копии. Автосохранение остановлено.": "Restore your data from a valid backup. Autosave is paused.",
  "В другой вкладке есть изменения. Экспортируй текущий вариант и перезагрузи страницу.": "Another tab has changes. Export the current version and reload the page.",
  "Применить": "Apply",
  "Введи положительную сумму, до двух знаков после запятой.": "Enter a positive amount with up to two decimal places.",
  "Укажи дату поступления.": "Enter an income date.",
  "Для платежей не хватает ": "Payments exceed income by ",
  "Осталось распределить ": "Still to allocate ",
  "Сверх бюджета ": "Over budget by ",
  "%). Измени долю категории.": "%). Adjust the category share.",
  "Моя цель": "My goal",
  " из ": " of ",
  " · Цель достигнута": " · Goal reached",
  " · Осталось ": " · Remaining ",
  "Укажи цель и отмечай переводы": "Set a goal and record contributions",
  "Основной доход ": "Primary income ",
  " · Дополнительный ": " · Additional ",
  " · Платежи ": " · Payments ",
  " · К распределению ": " · To allocate ",
  " · Записей ": " · Records ",
  "За этот период записей нет.": "No records for this period.",
  "Не хватает": "Shortfall",
  "К распределению": "To allocate",
  "Вернуть доли": "Restore shares",
  "Поровну": "Split equally",
  "Редактирование записи от ": "Editing record from ",
  "Сохранено в истории · ": "Saved in history · ",
  "Сохранено ✓": "Saved ✓",
  "Обновить запись": "Update record",
  "Сохранить в историю": "Save to history",
  "Отменить правки": "Cancel edits",
  "Отменить запись": "Undo record",
  "Ещё выплата": "Another payment",
  "Поровну с точностью до рубля": "Split equally, rounded to the ruble",
  "Нажми на категорию, чтобы изменить долю": "Tap a category to edit its share",
  "Заверши редактирование записи.": "Finish editing the record first.",
  "Начать новый расчёт с текущими категориями и повторяемыми платежами? История сохранится.": "Start a new budget with the current categories and recurring payments? Your history will be kept.",
  "Запись сохранена · ": "Record saved · ",
  "Платежи ": "Payments ",
  "К распределению ": "To allocate ",
  "Скопировано ✓": "Copied ✓",
  "Скопировать план": "Copy plan",
  "Скопируй план": "Copy the plan",
  "Категория": "Category",
  "Новая категория": "New category",
  "Название": "Name",
  "Доля, %": "Share, %",
  "Довести итог до 100% · ": "Make the total 100% · ",
  "<p class=\"sub\">Изменение доли отключит режим «Поровну».</p>": "<p class=\"sub\">Changing the share will turn off equal splitting.</p>",
  "Удалить категорию": "Delete category",
  "Укажи название и долю от 0 до 100%.": "Enter a name and a share from 0 to 100%.",
  "Удалить «": "Delete «",
  "Обязательные платежи": "Required payments",
  "<p class=\"sub\">Повторяемые платежи переносятся в новый расчёт. Уже учтённые в этом месяце отключаются. Отметка об оплате сохраняется в плане.</p><div id=\"bills\"></div>": "<p class=\"sub\">Recurring payments carry over to a new budget. Payments already included this month are skipped. The paid status is saved in the plan.</p><div id=\"bills\"></div>",
  "＋ Добавить платёж": "＋ Add payment",
  "Проверь название и сумму платежа.": "Check the payment name and amount.",
  "<label>Название<input class=\"title\" maxlength=\"60\" value=\"": "<label>Name<input class=\"title\" maxlength=\"60\" value=\"",
  "\"></label><label>Сумма, ₽<input class=\"sum\" inputmode=\"decimal\" value=\"": "\"></label><label>Amount, ₽<input class=\"sum\" inputmode=\"decimal\" value=\"",
  "\"></label><label>Срок<input class=\"due\" type=\"date\" value=\"": "\"></label><label>Due date<input class=\"due\" type=\"date\" value=\"",
  "Вычесть сейчас": "Include now",
  "Каждый месяц": "Every month",
  "Оплачено": "Paid",
  "<button type=\"button\" class=\"link err\">Убрать</button>": "<button type=\"button\" class=\"link err\">Remove</button>",
  "Шаблоны": "Templates",
  "<p class=\"sub\">В шаблон входят категории и доли для выбранного типа дохода.</p><div id=\"templates\"></div>": "<p class=\"sub\">A template saves the categories and shares for the selected income type.</p><div id=\"templates\"></div>",
  "Название шаблона": "Template name",
  "Вернуть стартовые категории": "Restore default categories",
  "Укажи название": "Enter a name",
  "Сохранить шаблон": "Save template",
  "Заменить текущие категории стартовыми?": "Replace the current categories with defaults?",
  "Удалить": "Delete",
  "Удалить шаблон?": "Delete the template?",
  "Прежняя категория": "Previous category",
  "Цель накоплений": "Savings goal",
  "На что копим": "What are you saving for?",
  "Цель, ₽": "Target, ₽",
  "Уже накоплено, ₽": "Already saved, ₽",
  "<label>Категория <select id=\"linked\">": "<label>Category <select id=\"linked\">",
  "Фактически переведено сейчас, ₽": "Actual contribution now, ₽",
  "Подставить из плана · ": "Use planned amount · ",
  "<p class=\"sub\">Сохранение плана не увеличивает накопления. Чтобы отменить взнос, измени накопленную сумму.</p>": "<p class=\"sub\">Saving a plan does not increase your savings. To undo a contribution, edit the saved amount.</p>",
  "Проверь суммы": "Check the amounts",
  "Сохранить цель и взнос": "Save goal and contribution",
  "После сохранения ": "After saving ",
  "Удалить запись? Взносы в цель останутся без изменений.": "Delete this record? Savings contributions will stay unchanged.",
  "Запись удалена. ": "Record deleted. ",
  "Вернуть": "Undo",
  "Обязательные расходы": "Required expenses",
  "История и статистика": "History and statistics",
  "<div class=\"fields\"><div class=\"between\"><input aria-label=\"Месяц\" id=\"month\" type=\"month\" value=\"": "<div class=\"fields\"><div class=\"between\"><input aria-label=\"Month\" id=\"month\" type=\"month\" value=\"",
  "За всё время": "All time",
  "<select id=\"filter\" aria-label=\"Тип\"><option value=\"\">Все доходы</option><option value=\"0\">Основной</option><option value=\"1\">Дополнительный</option></select></div><p class=\"sub\">": "<select id=\"filter\" aria-label=\"Income type\"><option value=\"\">All income</option><option value=\"0\">Primary</option><option value=\"1\">Additional</option></select></div><p class=\"sub\">",
  "Показать ещё": "Show more",
  "Удалить выбранные записи (": "Delete selected records (",
  "Удалить все записи по фильтру (": "Delete all records matching the filter (",
  "), включая скрытые? Рекомендуется предварительно экспортировать JSON.": "), including hidden items? Export a JSON backup first.",
  "</p><p class=\"sub\">Платежи ": "</p><p class=\"sub\">Payments ",
  " · Остаток ": " · Remaining ",
  " · оплачено": " · paid",
  " · резерв": " · reserved",
  "<div class=\"between\"><button class=\"link editRow\">Изменить</button><button class=\"link repeat\">Повторить план</button><button class=\"link err del\">Удалить</button></div>": "<div class=\"between\"><button class=\"link editRow\">Edit</button><button class=\"link repeat\">Reuse plan</button><button class=\"link err del\">Delete</button></div>",
  "Заменить категории текущего плана для этого вида дохода?": "Replace the current plan categories for this income type?",
  "Процент": "Percent",
  "Сумма": "Amount",
  "Дата": "Date",
  "Тип": "Type",
  "Доход": "Income",
  "Платежи": "Payments",
  "Остаток": "Remaining",
  "Категории JSON": "Categories JSON",
  "Нет записей": "No records",
  "Нужен CSV истории ODDMONEY. Детализация категорий отдельно не восстанавливает выплаты.": "Use an ODDMONEY history CSV. The category detail export cannot restore payments on its own.",
  "Не удалось разделить выплаты в CSV": "Could not separate payments in the CSV",
  "Неполная запись CSV": "Incomplete CSV record",
  "Эти записи уже есть в истории.": "These records are already in your history.",
  "Заверши редактирование перед импортом.": "Finish editing before importing.",
  "Копия и перенос": "Backup and transfer",
  "<div class=\"fields\"><p class=\"sub\">JSON содержит оба дохода, историю, категории, цель, шаблоны и настройки бюджета, включая валюту. Язык интерфейса хранится в браузере отдельно. Храни файл в надёжном месте.</p>": "<div class=\"fields\"><p class=\"sub\">JSON includes both income types, history, categories, savings goal, templates and budget settings, including currency. The interface language is stored separately in the browser. Keep the file in a safe place.</p>",
  "Сохранить копию JSON": "Save JSON backup",
  "<label class=\"pill\" for=\"file\">Импортировать JSON или CSV</label><input id=\"file\" type=\"file\" accept=\".json,.csv,application/json,text/csv\">": "<label class=\"pill\" for=\"file\">Import JSON or CSV</label><input id=\"file\" type=\"file\" accept=\".json,.csv,application/json,text/csv\">",
  "Экспорт истории CSV": "Export history CSV",
  "Экспорт категорий CSV": "Export categories CSV",
  "Проверяю файл…": "Checking file…",
  "Для восстановления нужна полная копия JSON": "A complete JSON backup is required for recovery",
  "В копии нет записей. Продолжить замену истории?": "The backup has no records. Continue replacing your history?",
  "Импорт отменён": "Import cancelled",
  "Будет добавлено записей · ": "Records to add · ",
  "Текущие данные будут заменены. Сначала сохрани копию, если они нужны.": "Your current data will be replaced. Save a backup first if you need it.",
  "Проверка импорта": "Review import",
  "</p><p class=\"sub\">После импорта</p><p>": "</p><p class=\"sub\">After import</p><p>",
  "</p><p>Цель · ": "</p><p>Goal · ",
  "без названия": "untitled",
  "Сохранить текущие данные JSON": "Save current data as JSON",
  "Подтвердить импорт": "Confirm import",
  "Отмена": "Cancel",
  "Импорт завершён. Записей в истории · ": "Import complete. Records in history · ",
  "Импорт отменён. Данные не изменены. ": "Import cancelled. Your data is unchanged. ",
  "Не удалось прочитать данные. Хранилище не изменено. ": "Could not read the data. Storage is unchanged. ",
  "Данные изменились в другой вкладке. Перед продолжением перезагрузи страницу. Черновик можно экспортировать.": "Data changed in another tab. Reload the page before continuing. You can export the draft.",
  "Доступно без интернета": "Available offline",
  "Повреждены данные файла": "The file contains invalid data",
  "Нужна резервная копия ODDMONEY версии 1 или 2": "An ODDMONEY version 1 or 2 backup is required",
  "Пустая или неизвестная копия": "Empty or unknown backup",
  "Пустой раздел копии": "Empty backup section",
  "Без сети ✓": "Offline ✓",
  "Резервная копия и импорт": "Backup and import",
  "История": "History",
  "Сменить тему": "Change theme",
  "Вид дохода": "Income type",
  "Доход, ₽": "Income, ₽",
  "Платежи, ₽": "Payments, ₽",
  "Дата поступления": "Income date",
  "За месяц": "This month",
  "По категориям": "By category",
  "Добавить категорию": "Add category",
  "Данные хранятся только в этом браузере": "Data is stored only in this browser",
  "Новый расчёт": "New budget",
  "Закрыть": "Close",
  "Язык интерфейса": "Interface language",
  "Жильё и счета": "Housing and bills",
  "Повседневные расходы": "Daily expenses",
  "Накопления": "Savings",
  "Транспорт": "Transport",
  "Личные расходы": "Personal expenses",
  "Резерв": "Reserve",
  "Кредит": "Loan",
  "Ипотечный резерв": "Mortgage reserve",
  "Другие расходы": "Other expenses",
  "Настройки": "Settings",
  "Валюта бюджета": "Budget currency",
  "Одна валюта для всех доходов, категорий, истории и цели. Курсы валют не используются.": "One currency for all income, categories, history and the savings goal. No exchange rates are used.",
  "Смена валюты заменит обозначение всех сумм, включая историю и цель. Числа не будут пересчитаны. Продолжить?": "Changing currency will relabel every amount, including history and savings. Numbers will not be converted. Continue?",
  "Сохранить настройки": "Save settings",
  "Настройки сохранены.": "Settings saved.",
  "Валюта": "Currency",
  "Неизвестная валюта бюджета": "Unknown budget currency",
  "Валюта CSV не совпадает с валютой бюджета. Используй историю в той же валюте или полную копию JSON.": "The CSV currency does not match your budget. Use a history file in the same currency or a full JSON backup.",
  "Поровну с точным распределением": "Equal split with exact allocation",
  "Нужна резервная копия ODDMONEY версии 1, 2 или 3": "An ODDMONEY version 1, 2 or 3 backup is required",
  "После импорта валюта бюджета · ": "Budget currency after import · ",
  "Проверь валюту и язык. Существующие суммы не конвертируются.": "Review currency and language. Existing amounts will not be converted.",
  "<p class=\"sub\">JSON заменяет данные и валюту после подтверждения. CSV истории добавляет выплаты только в той же валюте. Старые CSV без валюты считаются рублёвыми. Отдельная таблица категорий предназначена для анализа.</p>": "<p class=\"sub\">JSON replaces data and currency after confirmation. A history CSV adds payments only in the same currency. Older CSV files without a currency are treated as RUB. The category detail export is for analysis.</p>"
};
  const storageKey = 'oddmoney-language';
  const choose = (saved, preferred) => saved === 'ru' || saved === 'en' ? saved : /^ru(?:-|$)/i.test(preferred || '') ? 'ru' : 'en';
  let lang;
  try {
    const store = globalThis.localStorage;
    const existing = store && (store.getItem('oddmoney-v2') !== null || Object.keys(store).some((key) => key.startsWith('kudaBabki')));
    const saved = store?.getItem(storageKey);
    lang = choose(saved, existing ? 'ru' : globalThis.navigator?.language || 'ru');
    // Keep the first-run locale when the first budget is autosaved.
    if (!existing && saved !== 'ru' && saved !== 'en') {
      try { store?.setItem(storageKey, lang); } catch { /* works for this session */ }
    }
  }
  catch { lang = choose(null, globalThis.navigator?.language || 'ru'); }
  const language = () => lang;
  function setLanguage(next) {
    if (next !== 'ru' && next !== 'en') return;
    lang = next;
    try { globalThis.localStorage?.setItem(storageKey, lang); } catch { /* works for this session */ }
  }
  const t = (source) => lang === 'en' && Object.hasOwn(dictionary, source) ? dictionary[source] : source;
  // Notices can remain visible during a language change; translate their known message prefix only.
  const noticeKeys = [
    'Место закончилось. Экспортируй копию перед очисткой.',
    'Восстанови данные из корректной копии. Автосохранение остановлено.',
    'В другой вкладке есть изменения. Экспортируй текущий вариант и перезагрузи страницу.',
    'Заверши редактирование записи.', 'Заверши редактирование перед импортом.',
    'Запись удалена. ', 'Импорт завершён. Записей в истории · ', 'Настройки сохранены.',
    'Не удалось прочитать данные. Хранилище не изменено. ',
    'Данные изменились в другой вкладке. Перед продолжением перезагрузи страницу. Черновик можно экспортировать.',
  ];
  function translateNotice(message, previous) {
    for (const key of noticeKeys) {
      const prefix = previous === 'en' ? dictionary[key] : key;
      if (message.startsWith(prefix)) return t(key) + message.slice(prefix.length);
    }
    return previous === 'ru' ? t(message) : (Object.keys(dictionary).find((key) => dictionary[key] === message) || message);
  }
  const defaults = {home:'Жильё и счета', daily:'Повседневные расходы', savings:'Накопления', transport:'Транспорт', personal:'Личные расходы', reserve:'Резерв'};
  const defaultBills = {credit:'Кредит', mortgage:'Ипотечный резерв', other:'Другие расходы'};
  const builtInName = (item, names) => Object.hasOwn(names, item.id) && names[item.id] === item.name ? t(item.name) : item.name;
  const categoryName = (cat) => builtInName(cat, defaults);
  const billName = (bill) => builtInName(bill, defaultBills);
  // Space-grouped digits keep decimal input unambiguous in both locales.
  const formatNumber = (x) => x.toLocaleString(lang === 'en' ? 'en-GB' : 'ru-RU', {maximumFractionDigits:2}).replaceAll(lang === 'en' ? ',' : ' ', ' ');
  const date = (x) => x.split('-').reverse().join(lang === 'en' ? '/' : '.');
  function incomeMode(value) {
    if (value === 'Основной доход' || value === 'Primary income') return 0;
    if (value === 'Дополнительный доход' || value === 'Additional income') return 1;
    return -1;
  }
  return { choose, language, setLanguage, t, translateNotice, categoryName, billName, formatNumber, date, incomeMode };
})();
if (typeof module !== 'undefined') module.exports = Locale;
