# Tests

Browser tests (Playwright) and quick static checks. They run on every push in GitHub Actions
(`.github/workflows/tests.yml`): MariaDB service, PHP built-in server, Chromium.

| File | What it covers |
|---|---|
| `checks.sh` | PHP syntax, migration order (`DB_REQUIRED`, `db_versija`), UTF-8 BOM in PowerShell scripts, no `config.php` in git |
| `engine/*.test.mjs` | Budo engine without a browser (`node --experimental-vm-modules --test tests/engine/*.test.mjs`): seeded draw and club separation, elimination bracket with byes, bronze bout, WKF repechage, round robin, judge scores (1-2 rounds), places, finished, auto-lock (#182); `modules.test.mjs` - every `assets/varzybos/` module parses and links |
| `e2e/01-scenarios.spec.js` | Main flows on demo data: parent → coach/admin → member → guest (notifications, invitations and deadlines, chat, comments, XP, attendance, broadcast, settings) |
| `e2e/02-two-factor.spec.js` | Login with an e-mail code: enabling, trusted devices, attempt and resend limits |
| `e2e/03-cancellations.spec.js` | Cancelled trainings and holidays: dashboard, attendance page, member notice, delete restores |
| `e2e/04-backups.spec.js` | Database backup: created, downloadable, complete; admin only |
| `e2e/05-lessons.spec.js` | Lessons: kyu and dan folders in belt colors, kata video in each belt folder, photo without a title, subfolders, what a member sees |
| `e2e/06-app.spec.js` | Installable phone app: manifest, icons, service worker, offline page without personal data |
| `e2e/06d-renginiai-xp-gyvai.spec.js` | Past event attendance on the training page, XP for several and +XP; competition bout panel (kumite points, timer), live viewer link and tatami screen, club registration link (one club field, parent phone, consents), editable score, schedule and viewer open any group, tatami screen group list, no-photo badge, one-click DB update |
| `e2e/06e-varzybos-testai-renginiai.spec.js` | Taika club contacts, 6 judges, Enter through judge scores; registration for Karateka with one row; LTKF clubs and judges; quiz form keeps input, Enter to next answer, import from text, bulk delete, guest link; event attachment; kids schedule on phone |
| `e2e/06f-taika-meniu-live.spec.js` | Taika home with all competitions and partners, competition switcher, menu order, live schedule (current category, delay on competition day, run panel with next), manage from categories; guest quiz with optional email; categories structure (edit in place, drag people and blocks, redistribute, copy discipline, filters); live schedule fixed time, rename, participants, simple bout view, detached window; history restore, reset from a round, themes and menu customization |
| `e2e/06g-egzamino-protokolas.spec.js` | Exam protocol: numbering, autosave, pass/fail, deleted number not reused, header defaults, CSV, results |
| `e2e/06h-atsiliepimai-nuotraukos.spec.js` | Feedback widget on all sites: autosave, paste many images, Enter for next, edit earlier, LTKF, admin images, API key and endpoints, image privacy |
| `e2e/06i-taika-tatamis-apdovanojimai.spec.js` | My tatami (one control), bottom list, next group, send to awards, awards tablet grey/green and finish, kata scores 75→7.5, kata per round, semi+final total, time presets, sort direction, phone screen no jump, test link without account |
| `e2e/06j-svetaine-denio-pastabos.spec.js` | Coaches vs assistant instructors, Kontaktai with map links, privacy text, live chat without reload, exam signup pop-up for coaches, contacts/protocol/club contacts as Excel |
| `e2e/06k-taika-tempimas-prisegimas.spec.js` | Drag a name onto another to swap (mouse and touch), drag performance order, pinned category window (pin, move, minimise, close, open), phone layout (participants as cards, ⋯ inside the card, no sideways scroll), themes on karateka.lt and Taika, EN/RU translation of Taika and LTKF |
| `e2e/06l-denio-atsiliepimai-diplomai-tinklai.spec.js` | Delete a member from the quick view, remove tatami only for admin, + for an open year bound, age category template for all events, open category and back, Draws tab and for spectators, printable diplomas and filled Excel from a template (one sheet per diploma) |
| `e2e/06m-renginiai-kalendorius-temos.spec.js` | Event registration button (link from the event form or found in the description), events calendar month grid and phone subscription (.ics), new themes (dunes, dojo, aurora) |
| `e2e/06n-zaidimas.spec.js` | Admin mode switch (staff see the site as members), My dojo: hero editor, test panel, gift box, equipment, scenery, pet, mystical hero, collection; arena bot fight, quick fight, four in a row, kata rhythm; invite and accept; English |
| `e2e/06o-denio-atsiliepimai-31-36.spec.js` | XP: „+XP“ right in the ranking list; Taika bout: timer starts at 0:10, no 2:00 preset, Enbu counts up from 0; on a phone +1 keeps the scroll and the window scrolls to the very bottom; AKA rows fully red; kata final order from the lowest semi-final score |
| `e2e/06p-denio-atsiliepimai-37-43.spec.js` | Taika systems named by event, medals as a separate setting, team kata final stays with flags, simple view: who is preparing, winner buttons with flags, dark text in inputs, redraw clears awards; registration by district; LTKF review link; quick new member + invite link that connects the registering person |
| `e2e/06q-sekretoriatas.spec.js` | Secretariat link for a competition: name (surname optional), only that competition, no member data, changes are saved; admin preview as secretariat; turning the link off ends access |
| `e2e/06r-denio-atsiliepimai-45-53.spec.js` | Instructors listed on the home page can edit it; new group from Training; feedback replies folded; one Admin control with “view as”; exam protocol: decimal, live counts, editable columns, club, Federation register with permanent numbers |
| `e2e/07-pages.spec.js` | Every page for every role at desktop and phone width: no PHP/JS errors, no horizontal scroll |
| `e2e/07zn-visos-nuorodos.spec.js` | Every link from menus and pages for each role (2 levels): no HTTP errors, PHP or JS errors, empty links, links that are not a page (v2.16: `href="Valdymas → …"` - the PHP test server answers 200 there, a real server 404) |
| `e2e/07zu-ux-standartas.spec.js` | UX standard (docs/standartai.md 8 and 11.4) on every page each role finds, at 375 / 768 / 1280 / 1440 / 2560: no sideways scroll, nothing `hidden` shown, no floating button over a main button, form fields 16 px on phones, contrast ≥ 3:1, names for buttons and fields, no broken images, no „undefined“. The check itself: `e2e/ux-audit.js`. Touch targets < 44 px, contrast < 4.5:1, header height and several floating buttons are only reported (CI log), they wait for a design decision |
| `ekranai/visi-puslapiai.spec.js` | Not a test: one picture per page (1440 and 375 side by side) + facts and the UX check for the project report. Actions → „Ekrano nuotraukos“, spec `ekranai/visi-puslapiai.spec.js` → artifact `ekranai/visi/` |
| `e2e/08-test-data.spec.js` | One-time purge of old demo data (real people and content stay, backup first), test people generator, admin view switch (parent / child, belt), deleting test people and members (runs last) |

## Running locally

Needs PHP 8, MariaDB/MySQL client and Node.js. The reset script **drops and recreates** the database `DB_NAME`.

```bash
cp tests/setup/config.ci.php public_html/config.php   # or your own local config (env => local)
php -S 127.0.0.1:8088 -t public_html &
cd tests
npm ci && npx playwright install chromium
DB_HOST=127.0.0.1 DB_USER=root DB_PASS=root npm run test:clean
```

`npm test` runs the tests without resetting the database (the scenarios expect fresh demo data).

## Greitas rinkinys (smoke, ~2 min)
`bash tests/smoke.sh` - greitos patikros, švari testų duomenų bazė ir svarbiausi scenarijai (prisijungimas su kodu,
v1.53-v1.54 naujovės, pranešimai, egzamino nuorodos, testų peržiūra). Pilnas rinkinys (~20 min) - prieš įkėlimą.

## Vaizdinė apsauga (C4, prieš CSS darbus)
`bash tests/visual.sh update` - 15 puslapių nuotraukos 375 / 768 / 1440 px (Valdymas ir Budo - dar 1280 ir 2560) į `tests/visual/__baseline__/`
(į git nekeliamos). Pakeitus CSS - `bash tests/visual.sh`: palygina, skirtumai matomi `tests/visual-report/index.html`.
Abu kartus - ta pati duomenų bazė ir ta pati diena (kitaip skiriasi datos ir skaičiai). Dizaino žetonai - `public_html/assets/tokens.css`.
