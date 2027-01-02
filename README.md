# ODDMONEY 💸

**English** · [Русский](README.ru.md)

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

<p align="center">
  <img src="icons/icon-192.png" width="96" alt="ODDMONEY app icon"><br>
  <strong>Personal budgeting without spreadsheets, accounts or bank connections.</strong><br>
  Give every incoming payment a plan.
</p>

<p align="center">
  <a href="https://oddform-dev.github.io/ODDMONEY/"><strong>🚀 Open ODDMONEY</strong></a> ·
  <a href="https://github.com/oddform-dev/ODDMONEY/issues">Feedback and issues</a>
</p>

![PWA](https://img.shields.io/badge/PWA-installable-cc68e8?style=flat-square) ![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-25242c?style=flat-square) ![Storage](https://img.shields.io/badge/storage-local-9b82ef?style=flat-square)

## Overview

ODDMONEY is a lightweight personal and household budgeting application. It helps people allocate primary and additional income, account for mandatory payments, organize money into custom categories and track savings goals without linking bank accounts.

## Interface preview

The English interface in light and dark themes. All amounts and categories in these previews are sample data.

<p align="center">
  <img src="screenshots/en-main-dark.png" width="300" alt="English budget overview in dark theme">
  <img src="screenshots/en-main-light.png" width="300" alt="English budget overview in light theme">
</p>
<p align="center">
  <img src="screenshots/en-goal-dark.png" width="300" alt="English savings goal in dark theme">
  <img src="screenshots/en-goal-light.png" width="300" alt="English savings goal in light theme">
</p>

[View Russian interface previews](README.ru.md#интерфейс-приложения).

## Mission and community value

ODDMONEY aims to make financial literacy and thoughtful money management accessible to everyone. Rather than focusing solely on tracking past expenses, it encourages proactive planning: decide where income should go before spending it, account for obligations, and build sustainable budgeting and savings habits.

- **Financial literacy:** understand how income, commitments and savings fit together.
- **Financial discipline:** plan allocations and review past decisions.
- **Accessibility:** no account or bank connection is required.
- **Privacy:** budget data stays in local browser storage.
- **Open source:** anyone can inspect the code, propose improvements and adapt the software under its license.

The long-term goal is to develop an accessible mobile personal finance application with transparent, community-driven development.

## Features

- Separate budgeting flows for primary and additional income.
- Mandatory payments, due dates and recurring payments for primary income.
- Custom categories, percentage-based allocation, equal distribution and reusable templates.
- Budget visualization, validation, draft autosave, editable distribution history and statistics.
- Savings goal tracking based on actual amounts set aside.
- JSON backup and restore, including legacy kuda-babki v1, ODDMONEY v2, and currency-aware v3 backups.
- Currency-aware CSV history import and export, with duplicate detection on import. CSV imports must match the budget currency.
- Russian and English interfaces, light and dark themes, responsive layout and offline support after initial loading.
- Open Settings (gear icon) to choose the interface language and one of 24 budget currencies. Custom names and saved numerical amounts remain unchanged.

## Project status and roadmap

ODDMONEY is under active development. The current version is an installable progressive web app (PWA) with Russian and English interfaces. The January 1, 2027 update adds language and currency settings, bilingual history CSV support and offline cache v57, while preserving existing budget data. The January 2 maintenance update preserves the automatically selected language after the first draft is saved (offline cache v58).

A dedicated mobile application is planned for the future. Release dates and target platforms have not yet been announced. The existing PWA is the currently available product.

## Getting started

1. Select primary or additional income, enter the amount and date, and configure mandatory payments when applicable.
2. Edit category names and allocation percentages. Use equal distribution or save reusable category templates.
3. Save the allocation to history. Start a new payment or edit an existing entry when needed.
4. Record the amount actually saved in the savings goal section. Saving a budget plan does not automatically increase savings.

### Install the PWA

- **Desktop:** use the installation option in a compatible browser.
- **iPhone / iPad:** open in Safari, select Share, then Add to Home Screen.
- **Android:** choose Install app or Add to Home Screen in a compatible browser.

## Privacy and data portability

ODDMONEY does not connect to banks or send budget data to its own server. Settings, calculations and history are stored locally in the browser.

Data is not automatically synchronized across devices. Clearing browser or site data can remove saved information.

One budget uses one currency. Changing it relabels all amounts, including history and savings, without converting them. Existing budgets and older backups without currency are treated as RUB.

To migrate to another device, export a JSON backup, import it on the new device, review the summary and confirm. JSON import replaces the current budget; keep a copy of existing data and retain the original backup until the restored data has been verified after restarting the app.

Legacy storage keys are read without deletion during migration. Use the same browser or installed PWA when updating, and close old tabs before upgrading. CSV history import adds records and skips duplicates; legacy CSV files contain primary income only. Category CSV files are intended for analysis. Use JSON for a full budget backup including the currency, theme and savings goal. The interface language is stored separately in each browser and is not included in the backup.

## Development

The application is built with HTML, CSS and vanilla JavaScript. No dependency installation or build step is required.

```bash
git clone https://github.com/oddform-dev/ODDMONEY.git
cd ODDMONEY
python -m http.server 8000
```

Open http://localhost:8000. Use a local HTTP server rather than opening index.html directly to test Service Worker and PWA functionality.

Run calculation and backup compatibility tests with Node.js:

```bash
node --test tests.cjs
```

When modifying application shell files, update the cache version in sw.js.

### Architecture

| File | Purpose |
| --- | --- |
| index.html | User interface and styles |
| budget.js | Budget calculation and data logic |
| i18n.js | Russian/English interface localization |
| app.js | Application interface and state handling |
| tests.cjs | Automated tests |
| manifest.webmanifest | PWA metadata |
| sw.js | Service Worker and offline caching |

Deployment: GitHub Pages.

## Feedback and contributions

Report bugs or propose improvements through [GitHub Issues](https://github.com/oddform-dev/ODDMONEY/issues). Code changes can be discussed through issues and proposed through pull requests, subject to the repository owner's review and applicable permissions.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for the development history in Russian.

## License

ODDMONEY is licensed under the [GNU General Public License v3.0](LICENSE) (GPL-3.0-only). You may use, study, modify and redistribute the software under its terms. Distributed covered derivative works must comply with the GPL, including its source-code requirements.

---

<p align="center"><strong>Give your money a plan.</strong><br>ODDMONEY · Personal finance without the noise 💜</p>
