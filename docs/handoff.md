# Handoff

## 2026-12-31 · 2.55 · codex/dojo-2-23

The floating Dojo counts completed mini-game attempts individually toward the existing three-game weekly box. Repeats count. The other styles still count three distinct mini-games as a single game. The existing per-hero ISO week key prevents repeat claims. No schema change. Check 07zy, 07zzr and 07zzs before updating test.

The centre dock keeps level, play and activities separate. Use Studio to compare the rail, split and stacked controls. A single inspector tracks the area between the equipment slots while clicks still reach battle controls. The shared wisp has three full rows at the belt and retains the original lower motion. Its height and the battle pin use the same canvas dimensions. For a replacement backdrop, measure the clasp relative to the chest hotspot in both orientations in the mounts table. The visible card overlaps the clasp while the lid stays interactive.

## 2026-12-29 · 2.46 · codex/dojo-2-23

Dojo Studio lives at admin/dojo-studio.php, gated by the test/local host allowlist, active administrator permissions and the floating game. Drafts are scoped by review_marks revision dojo_studio_v1, account and actor:pet:room. No migration. Writes require CSRF and compare the prior revision. Never send these rows to the shared art review queue. Studio uses the shipped rigs, 28 tail frames and the 88-step training timeline. The Try link sends only the layout and three bounded visual values to the admin's own Dojo. Art drafts and notes never go in the link. Five alternatives plus classic, with dock the default.

Shared wisp width is 25.5% of the drawing scale. Keep battle alignment, hero size and arrival scale in sync. Arena crops vary in size, keep the full width and height in game-spirit-weather.js and the independent source registration check in 07zzr. Regenerate by extracting [left,0,width,height] without rescaling from r50/rooms. Run 07zzs-dojo-studio and 07zzr-spirit-dojo plus package checks before updating test.

## 2026-12-29 · 2.45 · codex/dojo-2-23

Test only. The floating roster still uses the original r27 layers and 28 tail frames. Fifteen locations share the SPIRIT_ROOMS keys and the r50 folder with rooms, phone, edge, thumb and scenic/battle PNGs. The edge samples extend the camera colours into the UI. Keep scene IDs in sync with game-spirit-weather.js, terraces and portrait anchors in game-spirits.js, the palette aliases in temos.css and the existing audio themes. The room picker uses the personal theme scope. Check saved names, souvenirs and the two perspectives of a split match with 07zzr-spirit-dojo.

GT_KIT adds starter items by key. GT_START_HANDS presets use gt_gear_put twice in memory and save together. The original slot, combo, ownership and damage calculations still apply. No schema migration. Check combat, access, inventory and board regressions with 07zzf, 07zzc, 07zzh, 07zzb and 07zw. The private preview workspace and its notes are outside the web root.

## 2026-12-26 · 2.44 · codex/dojo-2-23

Test only. Five active themes use r46 scenery. Rebuild all 20 views from r44 with `node tools/zaidimo-stilius/dojo-depth.cjs` after installing the tests' Playwright and Chromium. Each portrait has its own depth map. The duel uses the corresponding panorama crop. Fighter detail is 94 with the tail join protected. Hand motion stays independent in meditation. No database or preference changes.

## 2026-12-25 · 2.43 · codex/dojo-2-23

Test only. Five selectable spirit themes use the r44 terrain plates. Resolve archived preferences and duel snapshots with spirit_theme at display time. Keep stored keys for reactivation. Hero, companion and ground positions share a registered surface on desktop and phone. Reselecting a different theme is voluntary. No migration.

## 2026-12-24 · 2.40 · codex/dojo-2-23

R30 is test-only. Opt in locally with dojo.php?spirits=1 and the tusas style. The 10 room IDs are personal themes on account pages. Existing hero preferences are left in place for older matches. Invites and bot matches snapshot each participant's chosen landscape for the duel and souvenir. No schema change. Design review remains in the admin Dojo, under the same review scope as 2.39.

The original room plates, ultrawide landscapes and phone paintings share a reflected view. Edit anchors in game-spirits.js alongside scene framing in spirit-themes.css. The home reflects only scenery. Game controls, text and local fighter stay upright. The 07zzr-spirit-dojo test exercises layout, personal themes, review and battle entry. Production stays on the older path.

## 2026-12-24 · 2.39 · codex/dojo-2-23

R29 is test-only. Local Dojo opt-in is still dojo.php?spirits=1 with the tusas style. The 31 active designs reuse the R27 layers and 28-step wisp. SPIRIT_RETIRED redirects display without rewriting the saved hero. K08 (toad) and K16 (frog) are the two designs awaiting review. R29/rooms uses a 544 × 272 grid. When replacing room art check all three hit areas, the resting position and both halves of a duel. The same renderer supplies mirror thumbnails, players, pets and opponents.

Admin feedback uses review_marks under the spirits29 revision. Personal likes do not change the curated approved list. No migrations. The focused checks cover the home, catalog, review permissions and persistence, filter navigation, and a match in 07zzr-spirit-dojo. Do not copy review text into release notes.

## 2026-12-24 · 2.38 · codex/dojo-2-23

Test Dojo uses the R27 floating roster and ten rooms. Local preview via dojo.php?spirits=1, revert locally with ?spirits=0. Existing access controls remain in effect. The room key lives under home.spiritRoom, independently from account theme, bg item and decor. No schema changes. The spirit roster keeps historic keys for powers, outfits and unlocks. Old octo records display as the same health perk starter without rewriting the saved species. Admin checks are for design review only. Pets keep their existing art pending review.

## 2026-12-23 · 2.37 · codex/dojo-2-23

Family context uses a session key per account. Resolve only against account members or the current account's hero list. In Dojo, m is a match ID. Keep menu permissions, hidden entries and user ordering when changing the default groups. Test membership, staff, role separation and the two-admin flow with 07zzp, 07zi, 06x, 07n-b8 and 07zzq. No schema changes since 2.36. The separate pixel art study is local.

## 2026-12-23 · 2.36 · codex/dojo-2-23

Test only. Check 069_idejos.sql at first admin login. The planning page, illustrations and writes use the testing permission. No new public file links or private member data. Keep item IDs stable. Each account owns its choices and one editable note per item. The offline checklist is independent. Use 07zzq-idejos for the two-admin workflow and guest, member, coach and tester access checks.

## 2026-12-23 · 2.35 · codex/dojo-2-23

Test only. The first administrator with backup access should verify the backup and 068_mokejimai.sql under admin/kopijos.php. Start with admin/parengtis.php. Keep production, real payment details, member files and outgoing mail out of rehearsals.

- New invoices have an explicit family link. Review older invoices and paid, delivered or cancelled shop orders before exposing balances. Record transfers manually or with the sample CSV. No bank feed or online payment gateway. Verify the actual bank export format and agree on fees, missed sessions and discounts before launch.
- Use a blank A4 certificate design with an opaque flattened preview (8-bit RGB PSD with raw or PackBits composite, or PNG/JPG). The club needs to verify one printed proof. The result transfer leaves belt changes for manual review.
- Focused browser coverage in 07zzp-klubas includes a synthetic PSD, role checks, family selection, payment matching and duplicate imports. Verify the actual test host after the deployment workflow runs.

## 2026-12-19 · 2.34 · codex/dojo-2-23

Test site only, not released. The R17 batch (assets/game-cels.js, assets/game-k25.js, cels motion.json) brings fight frames closer to the inventory pictures:
- inventory heads for K02 and K03, the K04 far horn and K17 antlers;
- K06 arms and shoulder, K08 feet and sleeve slot, K15 belt ends and both ankles;
- tails and trunks for K07, K11, K22, K23 (also attached during the kick) and K35;
- K28 sleeves and trouser mountains, the K32 badge;
- K25: no second muzzle in the lying frame D4, and kick-frame trouser stripes dimmed toward their edges (y 300–430, G1 G2 G3 E2 B2 B3).

The admin mirror now shows „Baigta“ 4/35 (K02, K03, K21, K29). K06, K15, K25 and K37 are back to „Tobulinama“ until fast movement is reviewed again. Only the label changed. New tests: 07zzq, 07zzr, 07zzrc–07zzri; 07zzo and 07zzrg updated. No database change. The 2.33 GitHub full suite was cancelled after 120 min with other failures.

R17I2 changes:
- The K25 stripe taper no longer touches the feet: G2 and G3 raised feet, G1 rear foot, E2 foot.
- The D4 cut is now one smooth underjaw curve with a concave join to the throat (x 454–503, down to y 324).

Status: targeted 07zzrg, 07zzo and 07zzp passed; full local checks are pending.

R17I2 check: 07zzri passed.

R17J (game-cels.js, reviewed on renders: K06 better, a 6 px corner below the occiput is kept; K15 line down to a 1 × 4 px bump):
- K06 k1–k6: the neck under the jaw no longer ends in a hard horizontal line. In the neck columns (s0 x 366–401) the bottom 10 px of the pasted face fade into the frame's own neck (SEAM). The neck is not erased; antennae and arms are unchanged.
- K15 b1–b4: the front foot part starts 2 px lower between x 434 and 458 (INSTEP). This removes the protruding 2 px dark line at x 435–455, y 435–436. The toes are unchanged.

R17J2 (game-cels.js, not yet checked):
- K37 c7: the measured stage path `M536 370 C551 370 567 372 571 359 L577 359 L577 376.7 L536 376.7Z` is erased in MEND.K37. c7 is redrawn on the stage at high quality, cut in stage px (rows from y 377 untouched) and kept as a stage-size picture like the other mended frames. It is skipped if the c7 head point is more than 1 px from 505.35, 366.23. This is the sheet frame only; the current Dojo sleep for K37 uses a different drawing. c0 and c2–c4 are unchanged.
- K15 b1–b4: ANKLE fills x 444–460, y 429–437 under the front leg and foot with s0 trouser texture taken 8 px right and 10 px up. It shows only in the wedge the leg and foot leave open.

Open:
- K37: the chin step in c0 and c2–c4 (c7 cut in R17J2).
- K25 kicking-leg stripes above y 300 (outside this scope);
- the fast-movement review of the four moved fighters.

## 2026-12-19 · 2.33 · codex/dojo-2-23

Test site only. The Dojo mirror lists eight reviewed fighters for the test admin. K06, K25 and K37 join the previous five. K24 retains the inventory coat and shoulder mark but still needs a stance review. The inventory originals are unchanged. Check the kick transitions with `07zzp-dojo-r16` and the admin-only filter with `07zzo-dojo-anim-busena`. No database change. The full 2.32 run timed out at 322 of 343, with earlier failures in legacy motion, inventory, combat and mobile Dojo. Check the 2.33 run before any release decision.

## Earlier handoff
Updated: 2026-12-16 evening · version v2.22 is ready on branch `gpt-darbas` (25 redrawn fighters, readable fight, calmer Dojo, design review); main and test have v2.21 until it is moved there

## Pending asks (answer these first)
| Asked | By | What | Status |
|---|---|---|---|
| 2026-12-16 | Dev → Deividas | Trading: today a friend is found only by the exact game name („Jonas P.“) and only if that friend switched trading on. He also asked for „see all players“. Recommended: keep the exact name - a list of all children would show members' data to everyone | waiting |
| 2026-12-16 | Dev → Deividas | Two fighters from the same place: he asked for a „special chance bonus“. Today it is beauty only (one picture, one light, a short show). Recommended: keep it so - the child with more places would win more | waiting |
| 2026-12-16 | Dev → Deividas | Bonus XP for the small games (training, meditation, sleep): built, **off**. Numbers: `docs/dojo-progresija.md`. Recommended: 0, at most 1 a week | waiting |
| 2026-12-16 | Dev → Deividas | Budo as a separate system: plan only, nothing moved. Waits for his „taip“ | waiting |
| 2026-12-15 | Dev → Deividas | v2.20: try the Dojo, the three games and the new Budo bar on the test site (phone and computer) and write what is wrong in 💡 | waiting |
| 2026-12-15 | Dev → Deividas | v2.19: the private pages „Dojo sistema“ and „Svetainės peržiūra“ | closed: he answered in the chat instead; all his points went into v2.20 (the pages show the older pictures) |
| 2026-12-15 | Dev → Deividas | Voice recording with the 39 answers: it is in the session „LTKF domeno perkėlimas“, not transcribed yet (that session waits for his click). When the text is there, apply the answers | waiting |
| 2026-12-15 | Dev → Deividas | Turn on the Budo address: `docs/domenai.md` → „Įjungti Budo šiuo adresu“ (two small files, one field in Nustatymai) | **stop, do not upload yet** (2026-12-16): `deploy/budo/index.php` gives out files from `uploads/` (except `kopijos/`) without signing in, e.g. excuse letters. First the file is repaired, then the address. If it is already uploaded: empty „Budo adresas“ in Nustatymai, then delete both files |
| 2026-12-15 | Dev → Deividas | Launch questions: `docs/paleidimo-patikra.md` part D (copy the test database or start empty; Dojo, SMS and 💡 on launch day; old site's database; @ltkf.lt mail; only approved competitions on LTKF) | waiting |
| 2026-12-15 | Dev → Deividas | OK to delete unused files? `assets/game-tusas.js`, `pirstines-*`, `kojos-*` | answered 2026-12-15 („gali istrint nenaudojamus failus“) - deleted in v2.20 |
| 2026-12-15 | Dev → Deividas | More files that nothing uses after v2.20 - delete too? `img/temos/kalva-*.webp` (6) and `tusas-*.webp` (7), the old 3-pose fighters `img/zaidimas/veikejai/<key>-1\|2\|3(-d).webp` (126 files), `img/temos/*.svg` that only the old pixel style uses, old cutting tools `tools/fonas/kalva.py`, `peizazai.py`, `tools/zaidimo-stilius/kirpti.py`, `i-svetaine.py`. The pixel style itself (`game_style` = `pikseliai`): keep or remove? | waiting |
| 2026-12-15 | Dev → Deividas | `docs/privatumo-papildymai.md`: what the privacy page does not say yet (shop, invoices, exam link, LTKF registers, stream). Only facts; the „Neaišku“ column needs the club | waiting |
| 2026-12-14 | Dev → Deividas | Drawing style: of 10 stickman dragons (`tools/zaidimo-stilius/drakonas.html`) he chose to focus on **ink brush**. Now 8 ink dragons and 12 ink animals / creatures, moving: `tools/zaidimo-stilius/tusas.html`, still picture `tusas-20.png`. Pick favourites and what to change. This is style A (Tušas) of the 2026-12-01 question, drawn much better. Nothing in the game changed | waiting |
| 2026-12-14 | Dev → Deividas | Golden legendary fox, pixel art: pick 1 of 5 foxes and 1 of 5 backgrounds - `tools/pikseliai/auksine-lape/out/` (`apzvalga-lapes.png`, `apzvalga-fonai.png`, `langas-*.png`). 7 tails = the 7 belt colours in `app/belts.php`. Nothing in the game changed. This is pixel art, so it also bears on the game style question (2026-12-01) | waiting |
| 2026-12-06, updated 2026-12-15 | Dev → Deividas | Domains: steps in docs/domenai.md, rewritten for DirectAdmin (the old ones were cPanel). ltkf.lt is registered at Interneto vizija (login klientams.iv.lt) and stays there; only its A records move. The plan allows one domain only (panel: Domenai 1 / 1), so ltkf.lt needs another plan or an alias: 1) Deividas writes to domenai.lt (letter in the doc), no payment yet; 2) does anyone use @ltkf.lt e-mail (MX records exist, the site is only „Jau greitai!“)? 3) subdomain `budo.karateka.lt` created 2026-12-15 (empty), SSL works (checked on all four names). DNS is switched last: after the new karateka.lt is live and D6 part 4. His screenshots of the login were not found in the PC chats | waiting |
| 2026-12-06 | Dev → Denis | v2.18 Budo follow: on the spectators link „Rask save“ → „☆ Sekti“ (one or several kids), or type a club → „☆ Sekti visus“ (coach). ⭐ Mano shows for each person: next start, tatami, opponent, bouts left („Kovų iki starto: 3“ / „Ruoškis - tavo kova kita!“ / „Dabar ant tatamio!“). „🔗 Siųsti sąrašą“ moves the list to another phone. Try it on a phone: is it clear, what is missing? | waiting |
| 2026-12-06 | Dev → Deividas | Accounts for participants: recommend no (public data; other clubs' parents would not register before a bout; the list stays on the phone and moves by link; no passwords, e-mail or GDPR work). Possible later without accounts: a phone notice „your bout soon“ (web push; iPhone only when the page is added to the home screen). Members with a karateka.lt account could see their own starts in Paskyra. Notice now or after the first real competition? | waiting |
| 2026-12-01 | Dev → Deividas | „į main“ for branch `claude/ux-testai` (UX fixes + new tests, see Last session) | answered 2026-12-15 („update the website i main“) - in main with v2.19 |
| 2026-12-01 | Dev → Deividas | Game style: A Tušas / B Gi linija (recommended, with A effects for legendary) / C Karpinys / D Šešėlis - `docs/zaidimo-dizainas.md`, `tools/zaidimo-stilius/variantai.html`, project report „Žaidimas“. Replaces the pixel-art decision when picked | answered 2026-12-15: A Tušas is the main look; some fighters in origami and two other styles (v2.19) |
| 2026-12-01 | Dev → Deividas, Denis | Budo „Grupė baigta“ card (#99) floats bottom-right on ≥1100 px and can cover the group's own buttons (Naujame lange ↗, Kita →, toolbar) - CI hit it twice (07zh, 06f). The open ↺ menu is now above it. Options: (A) fold the card by itself while the group header is on screen, (B) lower max height (now up to the screen height - 200 px), (C) keep as is (▾ folds it) | waiting |
| 2026-12-01 | Dev → Deividas | Touch targets: standard says 44 px, most buttons are 40 px (07zu reports ~90 components). Make all 44 px on phones (visible change)? And Valdymas shows 3 floating buttons on a phone (💡, 🔔, 💬) - B4 agreed one: which stay? | waiting |
| 2026-12-01 | Dev → Deividas | v2.16 (examiners, shop, invoices) was started in a cloud session from the phone; its transcript is not visible on the PC. Did Denis's list have more items? | answered by the cloud session: the list had 4 items (examiners average, protocol to LTKF, shop, invoices) - all done in v2.16 |
| 2026-12-06 | Dev → Denis | v2.17 Budo spectators page redone after kumitetechnology / tg-app (numbers on top, tabs Dabar / Kategorijos / Rezultatai, ⭐ Mano on the phone, group full screen with a bracket tree and lines, 🔗 link to one group). Try it on a phone at the next competition: what is missing or in the way? Video replay with score marks (Kumite Technology) is still a separate decision (Next) | waiting |
| 2026-12-01 | Dev → Denis | Invoices are written without VAT („Sąskaita faktūra“). Is the club a VAT payer (then „PVM sąskaita faktūra“ with VAT lines)? Also: address for the invoice, series (now „KA“), first number, payment term (now 14 d.) - Valdymas → Sąskaitos → Rekvizitai | waiting |
| 2026-12-01 | Dev → Denis | Exam average: shown with 2 decimals (6.45) - or round to 0.1? Red ≤ 6.3 is checked on the average; „Išlaikė / Neišlaikė“ stays a manual click. A new examiner starts at 6.4 for everyone (#166); a cleared cell is left out of the average. OK? | waiting |
| 2026-12-01 | Dev → Denis | Examiners from other clubs (no account): a secret tablet link to score (like the secretariat link)? Today only logged-in staff score | waiting |
| 2026-12-01 | Dev → Denis | LTKF protocol copy is staff-only (Valdymas → Federacijos registrai → 📄 Protokolai). Anything on the public ltkf.lt? (kids' names and birth dates - better not) | waiting |
| 2026-12-01 | Dev → Denis | Shop: the real item list (names, prices, sizes, photos); how people pay (transfer / cash at training) = the text on top of the shop; who gets the order notice (now all real admins); how long orders are kept (privacy page does not mention the shop yet). The shop is closed to visitors until „Parduotuvė atidaryta lankytojams“ is ticked | waiting |
| 2026-12-01 | Dev | Shop and invoices are admin-only (`shop`, `invoices`). Should coaches or testers see orders / write invoices? | waiting |
| 2026-12-01 | Denis | #187 Budo team kumite: 3 bouts per match, a 4th member = reserve - done in v2.16. Asked in 💡 (status „Reikia atsakymo“): 1) a tie after 3 bouts (now the secretary presses „Laimėjo AKA / SHIRO“) 2) when flags count instead of points | waiting |
| 2026-12-01 | Dev → Deividas | Shop: send the real item list (names, prices, sizes, photos). On test there are 9 sample items without prices (Valdymas → Parduotuvė) | waiting |
| 2026-11-27 | Dev | Reply to 💡 #186 „Padaryta (v2.15)“ + click path | done 2026-12-01 (posted, status Pataisyta) |
| 2026-11-26 | Dev → Denis | Recording the Budo camera: (A) YouTube - already works: the phone streams with the YouTube app („Transliuoti“), the link goes into Budo → Tvarkaraštis → 📹 at the tatami; YouTube keeps the video (the score bar is only on our page). (B) a „⏺ Įrašyti“ button on our phone camera page (vdo.ninja `&record`): the file stays in the phone's downloads. Which? | answered 2026-11-26 („select the battle … timestamp … if this does not answer, do both“): both - v2.13 🎬 |
| 2026-11-25 | Dev | Delete the unused setting `xp_per_level` (db/021, replaced in v1.96)? Only it makes 07v fail („Nežinomi nustatymai“) | answered 2026-11-26 („can delete“): db/063, v2.12 |
| 2026-11-25 | Dev (C1) | Testers: give them the Atsiliepimai page and „Žiūrėti kaip“ (the standartai table says ✔, today they do not have them)? | waiting |
| 2026-11-25 | Dev (C1) | Excuse letters: while `just_notify` is unset, recipients = admins named Denis (a choice by name). Keep, or one chosen account? | waiting |
| 2026-11-25 | Dev (C5) | Extra CSS widths 1099, 860, 900, 1400, 520, 400, 1101-1280 → the standard four? (visible change at those widths) | waiting |
| 2026-11-25 | Dev (D3) → Denis | Budo rule (not changed, not invented): round robin - same wins → both 1st even if A beat B; elimination group with 1 participant never gets 1st / never finished. Intended? | waiting |
| 2026-11-25 | Dev | D1 done - pick the system that stays (D2): `docs/varzybos-palyginimas.md` | answered 2026-11-25: Budo stays. Varžybos code saved on branch `varzybos-kodas` (43 files, no config/.env/.sql). Next: Denis picks features to port (table in the doc), OK to remove the bridge |
| 2026-11-25 | Dev | Fixing agent in the cloud (routine „Karateka: Peržiūros eilė (kas valandą)“, trig_01KwSq8HaCyBeQzfAB2Wxmvg, disabled): Deividas puts the API key into the cloud environment „karateka“ as `KARATEKA_API_KEY` and allows network to `test.karateka.lt`, then it is switched on. Every 15 min is not possible in the cloud (minimum 1 hour) - now every hour 07-23; or every 15 min on the PC while the app is open? | waiting |
| 2026-11-25 | Dev | „okay darom kad 15 min dabar, bet jeigu …“ - the sentence was cut off | waiting |
| 2026-11-25 | Dev → Denis | Feedback questions on test: #179 delete only empty protocols? #181 delete „4 kyu“ protocol with its 1 participant? #184 Budo top bar default A light / B Budo red / C soft blue-grey (picture: side-session notes `ui-perziura/5-184-budo-virsus-variantai.png`) | waiting |
| 2026-11-25 | Denis | #182 Budo: auto-lock a category's draw when all its bouts are done (Budo files were locked by the streaming session) | planned |
| 2026-11-25 | Dev | Dojo: a new character every 10 levels - which are free at the start, chosen or random? | answered 2026-11-25: every 5 levels, random, gift with animation - done in v1.96 (start = Kitsunė, developer's pick) |
| 2026-11-25 | Denis | OBS bar „link does not work“ (it worked, but was empty without a bout) | answered: help + idle bar + „Pavyzdys“ - done in v1.96, Denis to try on test |
| 2026-11-24 | Dev | D8 pixel concept: mark existing art „Gerai / Netinka“ on the private review page (claude.ai artifact „Dojo pikselių dizainas“, marks saved in its db `zymos`, group notes `pastabos`) + 4 questions: style OK for all characters? how 3 pets help (every turn or chance)? does the bot have pets? whole Dojo at once or backpack + battle first? | waiting |
| 2026-11-20 | Denis | #30 and #147: messages cut off - ask Denis to write them again | waiting |
| 2026-11-22 | Dev | Pick variants: menu on a computer A1/A2/A3, phone menu B1/B2/B3, Budo video C1 (done) + C2 tablet / C3 hall TV (screenshots sent in chat) | waiting |
| 2026-11-22 | Dev | „į main“ for v1.85-v1.93 (main = v1.84) | answered 2026-11-24 („į main viską“) - main = v1.94 |
| 2026-11-24 | Deividas | Pick fonts and themes with 👍 (Aa and 🎨 at the top) - read them from diegimas-api.php `design_likes` | waiting |
| 2026-11-24 | Dev | Excuse letters: the club's Word template (upload in Valdymas → Pateisinimai) | waiting (answer: both Word and PDF - own final file upload done in v1.94; notify only Denis - done) |
| 2026-11-24 | Dev | Old commit authors on GitHub | done 2026-11-24: history rewritten (all commits under Deividas's GitHub identity, files and dates unchanged), main force-pushed with his OK. The session branch could not be deleted from here (same history now) - Deividas deletes it in GitHub → Branches. PC: fetch + reset to origin/main. Rules file name stays; old proposal deleted. |
| 2026-11-22 | Dev | GitHub → domenai.lt: FTP account for the test folder + 3 GitHub secrets (steps: docs/github-domenai.md) | done 2026-11-24: FTP `ikelimas@karateka.lt` → /domains/test.karateka.lt/public_html; first run (Actions → „Įkelti į test.karateka.lt“) OK, test = v1.94, db up to date |
| 2026-11-22 | Dev → Denis | #165 exams waiting list: 4 questions | answered 2026-11-22, done in v1.90 |
| 2026-11-21 | Dev | Answers for not-started steps | answered 2026-11-21 (see decisions.md); waiting: Varžybos code on branch `varzybos-kodas` (D1), LibreSprite on PC (D8) |

## Last session
- 2026-12-16 evening (PC), **v2.22**, branch `gpt-darbas`. No database file. What changed, by place: `docs/pakeitimai.md` v2.22. For the next developer:
  - **Design review** (real admins only, right `design`): Dojo → „?“ → „Kovotojų vertinimas“, or Valdymas → Nustatymai → Testavimas, or the link `dojo.php#vertinimas`. A tick „Patinka“ and a note (up to 1000 characters) for 25 fighters and 18 pets; the same note for the chosen theme under the theme list (🎨). Theme and font 👍 stay where they were (`design_likes`).
  - **Where the notes are:** table `review_marks` (db/060), own list `rev` = `dizainas`, `change_id` = `fighter:<key>` / `pet:<key>` / `theme:<key>`, one row per admin and thing; no tick and an empty note = the row is deleted. Peržiūra uses other `rev` values, so the two never mix. Code: end of `app/themes.php`; saving: `tema.php` `action=review`.
  - **Reading the notes:** the button „Kopijuoti pastabas“ in the window, or `GET diegimas-api.php?dizainas=1` with the API key (`design_reviews`: kind, id, name, who, like, note, at). Without `dizainas=1` the API does not send notes.
  - **No lost notes:** one queue per page, `assets/design-notes.js` (`window.DesignNotes`): one request per thing at a time, the newest text wins, an unsent text waits in the browser (`dizaino-pastabos-<account id>`) and is sent when the network is back. Test 07zza.
  - **25 fighters, all with 16 own drawings** (new keys `kangaroo`, `hedgehog`, at the end of `GAME_INK`; `kitsune9` is now called „Devynuodegė kitsunė“, as it is drawn). Cut by test 07zz7 from `.ai/pictures/fighter-<key>.png` and `-life.png`; the tiger (`scat`) from `tiger-final*.png`. `figures()` in the cutter separates figures by their own outline, so uneven gaps between them are fine. Approved pictures are cut again only when the original changes.
  - A new fighter needs: one name in `GAME_INK`, one friend in `GT_FAVORITE`, EN and RU, one word in `HTAIL` (what is soft) and, for a long tail, one row in `TAILS`. Belt height (`ties`), hit places (`zones`), strike point (`spot`), outer feet and tail (`brink`) are measured from the picture; `BIG`, `OFF`, `HITS` are empty or gone.
  - **Fixed, it was in v2.21:** `game_chars_owned()` and `game_save_hero()` knew only the old list `GAME_PX_CHARS`, so a fighter that exists only in ink (ice dragon, ice panda) vanished after the gift was opened. Gifts already opened come back by themselves. Test in 07zz7.
  - **A blow** is one function for both directions: `blow()` in `assets/game-dvikovos.js`. The server's result goes into `A.act(…, {res})`: launch 105, tension 150, snap 50, result 250, return 230 ms (`A.SMUGIS`). Marks: `splash` (hit), `shield` (block), `tint` (where). `A.land()` keeps picture and result together when someone taps to hurry. Reduced motion: two still poses, 0.7 s. Test 07zz8 plays real rounds and compares body, mark, sound and label with the server.
  - **The way home after a move is counted in time, not in frames** (`homing()` in `assets/game-ink.js`, 160 ms after the planned end). Before, each drawn frame took 20 % off, so on a slow phone the fighter kept sliding for a second or two; GitHub run 49890334020 caught it. Tests 07zz6 and 07zz8 have a page clock moved by hand (`FT.set`, `FT.go`): use it for anything measured in a moment, so a slow computer sees the same picture.
  - A turn: in the front view the drawing's own tail is used, mirrored to the side where the tail still is (`around`). `HAZE` = the air of each place on the fighter, `soles` = the shadow under each foot.
  - **Petting:** the arm bends to the height of the pet's head (`joint`, found in the drawing), and the picture area is moved toward the pet (`pad` in `A.pat`), otherwise a long arm reaching to the left was cut off. Test 07zz9 measures all 25 fighters with three pets.
  - `public_html/dojo-preview.html` is a local playground without login. It is **untracked on purpose** (and in `.gitignore`): never add it to git, never upload it. 07zz9 skips itself when the file is missing.
  - Home panel: one rule set at the top of `assets/game-langas.css`; the ring around the level is `--pr`; leaders are shown only when there are any (the cup always opens them).
  - Places „light“ and „sea“ had a straight seam in the drawing itself; `mend()` in the cutter softens it (test 07zz4), `?v=222` in `assets/temos.css`.
- 2026-12-16 (PC), **v2.21** (on main a6c94d5 and on test), branch `gpt-darbas`, nothing committed. What changed, by place: `docs/pakeitimai.md` v2.21; decisions: `docs/decisions.md`. For the next developer:
  - New database file `db/067_zaidimo_mainai.sql` (two new tables, nothing existing is changed). Back up before the upload, as always.
  - Pictures: `img/zaidimas/veikejai/icedragon|icepanda|kitsune` with `-r` (meditates, sleeps, two steps) and `-g` (turns, reaches, kneels, strokes), belt layers `-d`. 18 pets with 4 poses (15 old files overwritten, old ones are in git). `img/zaidimas/pedsakai.webp` = movement strokes. `img/temos/vieta-winter*` = the frozen lake.
    They are cut in the browser by `tools/zaidimo-stilius/kirpti-narsykleje.js` (run by test 07zz1 when the originals are in `.ai/pictures`; no Python on this PC).
  - Movement: all in `assets/game-ink.js` - `bend`/`sway`/`spring` (flexible tails, tentacles), `trail` (strokes), `WAY` (a pet's own manner), `A.pat` (petting). A fighter with both `-r` and `-g` files gets the full set by itself (`inkFull` in `game_catalog_json()`); the others use parts of their fight pictures and hug the pet sitting.
    A turn: `follow` remembers where the body looked, `trailing` draws what lags behind it (the tail cut into 18 pieces, ink hairs, shadows). A new fighter with a tail needs one row in `TAILS` (outline and middle line of the tail in the 600 px cell), a kneeling arm that is too high or low one row in `ARM`.
  - Pet sizes: `SEEN` in `game-ink.js` = the visible part of each pet picture and its factor, so all 18 look equally big. `A.petSize`, `A.petBox`, `A.heel` are used by `lay()`/`place()` in `game-dvikovos.js` (a third of the fighter on a computer, in front of the fighter on a phone).
  - Places: all 13 `img/temos/vieta-*` are new (cut by test 07zz4 from `.ai/pictures/map-*.png`); `?v=221` in `assets/temos.css` makes browsers take them again - raise it when a picture changes. `PLACE` in `game-ink.js` = each picture's proportions and ground line, `A.scena({y, bottom, foe})` places one or two of them and writes `A.kadras`.
  - Living scenery, the seam and the merge: `assets/game-vieta.js` (one canvas behind the fighters, `LIFE` = what lives where, places in parts of the picture). Small animals: `img/zaidimas/gyva.webp` (4 x 3). `GameArt.gyva()` tells the tests what is on the screen. It lowers its own sharpness on a slow device.
  - The rival's place comes from the server: `fight_view()` → `vieta` (`gt_place()` = the account's theme; computer rivals `GT_BOT_PLACE`). Souvenirs: `gt_souvenir()`, kept in `game_heroes.home.vietos`, no new table. Totals of the collection: `GT_BOOK`.
  - The dark glass look of the Dojo is now one set of rules for all places: `--tn` (tint), `--go` (Play colour), `--pn` (panel density) at the top of `assets/game-langas.css`.
  - Trading `app/game_trade.php` (a friend is found only by the exact game name; „Su jais jau žaidei“ lists those met in a finished game who switched trading on, a found friend is not repeated there), small games `app/game_states.php` + `assets/game-busenos.js`, sound `assets/game-garsai.js` (own synth, no sound files).
  - Tests: 07zy (states), 07zz (trading), 07zz1 (pictures), 07zz2 (petting and a real fight, measures hands and places), 07zz3 (contact sheets: 13 themes, 18 pets), 07zz4 (places: cutting, smoke moves, two places, one place, souvenir, totals, a friend in the mountains), 07zz5 (new fighters: cutting, whole frames, paw on the pet, the turn, size of all 18 pets in a fight), 07zv-ltkf (LTKF).
  - Before the upload: `tests/checks.sh` now stops when the newest entry of `docs/pakeitimai.md` is not `app/VERSION` with a date (page „Kas naujo“ shows it; the upload to test runs the same checks). `tests.yml` limit 45 → 90 min: v2.20 needed 39.6 min and this version adds 8 test files.
    Red only in the local preview of this PC, green on GitHub in v2.20: 07h „Kas naujo“ (the preview server does not see `docs/`), 07i, 07k and 07zv-budo-ziurovai (they start `php tests/setup/link.php`, which has no local settings here), the ZIP test of 07f (the command-line PHP here fails to make the ZIP). Look at these five on GitHub.
- 2026-12-15 (PC), **v2.20** (his second look at v2.19: backgrounds too alike, Dojo must be a page like any other, clear fight, simpler Budo bar, UI bugs). On main ba0173e, all 217 tests green on GitHub (run 49618833888), deployed to test (run 49618833453). Live site not touched. What changed, by place: `docs/pakeitimai.md` v2.20; decisions: `docs/decisions.md`. For the next developer:
  - Theme pictures: `img/temos/vieta-<theme>{,-s,-m}.webp` (wide, phone, small), cut by `tools/fonas/vietos.py`. One geometry for all 13: the ground's crest is at .80 of the height (phone .67, dunes .735); the CSS puts it at the same place on every page, `GameArt.scena()` moves it only for a duel.
    Nature frames for the Dojo (`remas-`, `vainikas-`, `dalele-<theme>.webp`): `tools/fonas/remai.py`. All are variables in `assets/temos.css`.
  - Fighters: one sheet with 8 poses per fighter (`img/zaidimas/veikejai/<key>.webp`, belt layer `-d`, small `-m`), pets 2 poses; cut by `tools/zaidimo-stilius/lapai.py`. Movement, hit marks, reach: `assets/game-ink.js` (`act`, `mark`, `reach`, `petAct`).
  - Dojo page: normal header and menu (`dojo.php`, `app/game_ui.php`), window `assets/game-langas.js|css`, one „Inventorius“ with four parts; duels `assets/game-dvikovos.js|css`. No page transitions on purpose: the browser keeps the old picture until the new page is painted, so the header and the picture stand still; `@view-transition` swallowed clicks for the first 0.2 s.
  - Changing the fighter: `game_chars_owned()` forgot the starting fighters for accounts that had played the old version. Test: 07zw „changing the fighter works“.
  - Budo bar: `assets/varzybos-virsus.js`, `assets/varzybos/chrome.js`, drawer „Daugiau“ (`#vz-more`). Tests open it with `budoMore(page, selector)` from `helpers.js`.
  - **Look checks now also cover the Dojo** (they used to skip it - that is how the v2.19 faults got through): `ux-audit.js` rules `uneven` (buttons in one row of different size), `cards` (cards in one row of different height), `over` (covered text), `overPicture()` (real contrast of text on a picture); 07zx = 13 themes x 4 pages x 2 widths.
  - New translations: `python tools/vertimai/ideti.py <file.json> [--budo]`, then `python tools/vertimai/build.py` for Budo texts.
- 2026-12-15 (PC), **v2.19**. On main 90c8ceb, all 212 tests green on GitHub, deployed to test (run 49562033386). Live site not touched. What changed, by place: `docs/pakeitimai.md` v2.19. For the next developer:
  - Theme colours: only `assets/temos.css` (rule: `docs/standartai.md` 8.1). It loads before `tokens.css` and before `varzybos.css`. No `body.theme-dark` exceptions in other files.
  - Game numbers and rules: `docs/dojo-progresija.md`. Items: `tools/zaidimo-stilius/daiktai.py`.
  - Budo address: `app/budo_host.php` + `deploy/budo/`. LTKF address and draft switch: `ltkf/inc/adresai.php`.
  - Game: `app/game_types.php` (5 types, items, cards, gifts, fight on the server), `app/game_duels.php` (board and cards),
    `assets/game-langas.js|css` (the window, sheets, tutorial), `game-dvikovos.js`, `game-ink.js|css`. Active when `gt_on()` (`game_style` = `tusas`).
    Old pages work unchanged with `pikseliai`; the old game tests switch to it in beforeAll. Balance: `tools/zaidimo-balansas.php`, `tools/zaidimo-balansas-stalo.php`.
  - Two players moving at the same moment used to overwrite each other (both waited for ever): every request that changes a match now takes `fight_match_lock()`. Test: 07zw „two moves at the same moment“.
  - Budo #185: after „Laimėjo“ the bracket could stop half way (a redraw cuts the smooth scroll); `goNext()` checks once more after 0.9 s.
  - Local failures that pass on GitHub: 06d:57, 06j:63, 06l:73, 07f:23, 07h:5, 07t:7, 07zd:6, 07ze:11, 07ze:21, 07zn:28, 07zs:13 (they failed the same way before v2.19; e.g. the PC has no `unzip`).
  - `site_setting()` used to cache the first caller's default; fixed (a missing setting is now cached as null).
  - Menu signs: `SIGN_ICONS` in `app/icons.php` maps an emoji to a line icon; an emoji without a pair stays an emoji.
  - Bell 🔔: in the header on phones (≤768), bottom right elsewhere (`notify-popup.js` `place()`).
- v1.52: the 43 answers applied (Šiandien start page, to-do red number, 1-year retention, exam page privacy, 10 kyu, secretariat 2 days,
  multi-tablet merge D4, Rask save by surname, device theme, LTKF approval, Dojo ranking rules, kid words).
- v1.53: „Kas naujo“ (click the version number), code for another device (one-time, 10 min, revocable, logged; db/047),
  B7 done: child login with username + PIN by parents, parent trains too, adult member adds a child, child chat switch; „Mano diena“ tab for 7-10.
- v1.54: B3 Budo on a phone (bout fits one screen, „⏱ laikas ir gongas“ folds, floats hidden in a bout, lower header,
  tablet overflow fixed, confirmations shown, TV tatami picker, names without birth year shortened in public).
- v1.55: B5 notifications - one type list (action / notice / celebration), staff red number = to-dos until done, notices fold.
- v1.56: A3 exam links safe (already-registered message without link, no name-only match, find limited per IP, ↻ new link).
- v1.57: C7 one polling request (pulsas.php + assets/pulse.js; chat.js, notify-popup.js, game-invites.js listen to „karateka:pulse“).
- v1.58: B1 done (LTKF EN/RU keys fixed, „karatė“ rule in checks.sh).
- v1.59–v1.60: B6 done (exam list counts + import, protocol on a tablet, new event „Kita“ + „Bus pakviesta: N“).
- v1.61-v1.66: D5 polish of index, events, login, Paskyra, news, Treniruotė, exam pages, Valdymas lists, LTKF (tap targets; small buttons 40 px on touch); protocol fits 1100-1366 px again. C6 smoke set `tests/smoke.sh`.
- v1.67-v1.68: D5 Valdymas lists + LTKF on a phone.
- v1.69: quiz „Atsisiųsti klausimus“ in the page header; Dojo in the menu for real admins while hidden (decision 2026-11-21).
- v1.70: B5 done - member/parent red number = only to-dos (tasks, unread notes and replies, invitations waiting for an answer).
- v1.71: B8 kid home variant B (level ring + XP on top, next training + one task with „✓ Atlikau“, „Kas toliau“; fits 375x812; no logout/prices on the first screen).
- v1.72: member bottom tab bar on a phone (Apžvalga/Mano diena, Renginiai, Užduotys, Egzaminas, ⋯ Daugiau), 🏯 Dojo as a corner button for members, feedback #154-#156 (LTKF list site tags, compact to-do rows, side menu aligned with the first card).
- Feedback #153-#156 answered on the test site (#153 = test DB was behind, db/045). Exam protocol fits 1175 px with 4+ score columns. Tests: login() closes earlier tests' windows - full suite 140/140 in 13.7 min.
- v1.73: feedback #157 (Budo results transfer by themselves), #158 (name follows to member card and Dojo), #159 (arena chooser).
- v1.74: B9 done - one menu layout (variants removed), Renginiai list inside Valdymas, editors keep the side menu, LTKF row, stale hints fixed. A6 done (zip keeps old packages, deploy guide).
- v1.75: C8 part - coach reply e-mail only when ticked (chat and messages page).
- E1 checklist: `docs/paleidimo-patikra.md` (old karateka.lt addresses: host blocked in the cloud session). Full suite v1.75: 143/145 passed, 1 skipped, 1 flaky (06k Budo pin drag - passes alone on a clean DB, Budo code unchanged).
- Feedback #160 (LTKF clubs, members and judges registers) - planned as D6 part 2; asked who enters club members.
- v1.76: A1 done (unsaved Budo changes kept on the device, merged after reopening); #109 / decision 38 left hand (shield = 2 blocks, second weapon = 2 strikes, second strike 75 %).
- v1.77: #160 LTKF registers (members, clubs, judges) in Valdymas → Federacijos registrai; LTKF pages read clubs and judges from them; db/048.
- v1.78: Budo club registration with events per athlete + „Jūsų užregistruoti“ (decision 12); C2 language on the account; C8 e-mail templates in the reader's language, outbox with per-person result (admin/siuntimas.php); db/049.
- v1.79: C10 Duomenų priežiūra (list first, delete only on button + confirm), photo .zip backup, cookie list on the privacy page. Nothing deleted on the test site by me.
- v1.80: D6 parts 1-3 - repeated texts edited one by one, page versions with restore + multi-step undo, LTKF news and documents as records, LTKF state off/draft/public (noindex unless public); db/050. Tests: login() resets the account language (C2 keeps language on the account).
- v1.81: C2 - settings registry (`app/settings.php`, checked by checks.sh), „Visi nustatymai“ map, change log with restore (db/051). Old `reg_off` name kept (renaming = data change, ask first).
- v1.82: C4 - `assets/tokens.css` (loaded first, same values, 55/55 screenshots identical) + `tests/visual.sh` (baseline / compare; PW_CHROMIUM for a custom browser path).
- v1.83: B2 - quick competition (Kata/Kumite ticked) no longer creates a member event by default. B8 closed by decision (Nustatymai = Paskyra page). Full suite on v1.82: 154 passed, 1 skipped, 1 failed (07s - test login reset the language it checks; fixed, passes).
- v1.84: Deividas - on a phone 💡 is its own button again (left), 💬 stays messages (right); the B4 combined button is removed. „į main“ given 2026-11-21: main = v1.84.
- v1.85: #158 rest - an old account/member name mismatch (name changed before v1.73) heals on Paskyra, Dojo or login: the „self“ member and its hero take the account name (account_self_name_sync in app/auth.php). main is still v1.84 - v1.85 waits for „į main“.
- v1.86: Denis's 244-question quiz (file imports live at once, „Pirmiau peržiūrėti“ to hold them), #161 answer confirm step in practice mode,
  #162/#163 feedback panel header always visible; phone tab bar moved to the top (inside the header), scroll progress bar removed;
  tablet = computer layout at 1280 px (viewport script in layout.php and index.php, `native` page option for the exam protocol);
  LTKF judges attendance + diplomas (db/052, files in uploads/teisejai, staff only); Budo tatami video (YouTube Live link per tatami,
  viewers see it with the live bout overlay - varzybos-gyvai.js renderVideos); review quick wins (compact member filters on a phone,
  „+N grupės“ fold on events, floating buttons do not cover menus). Variant screenshots for menus and video sent for a pick.
- v1.87: feedback by place - `feedback_area()` in app/feedback.php (page + Budo tab → Budo / Karateka / LTKF + section; FEEDBACK_PLACES map),
  box: group/section chips with 📍 current place, search, status; state in sessionStorage `fb-state-v1` (open, tab, filters, text, editing id);
  admin page: place chips, search, place badge; API: `group`, `area`, `?group=`. Testers do not see Dojo items. Tests: 07za, 06h updated, helpers.openFeedback opens only when closed.
- v1.88: Deividas did not like the chip rows - the box is for writing (+ „Jūsų atsiliepimai“, 3 newest); staff open „📋 Visi atsiliepimai“
  (#fbAllBtn → #fbAll: #fbPlace grouped dropdown g|s, #fbSt, #fbQ, #fbAllList). Admin page: status + place dropdowns (?b=, ?p=g|s; ?g=&s= still work).
  Fixed a race: „+ Naujas“ / opening another item no longer waits for the save (typed text was lost). Tests 06u, 07za updated.
- v1.89: feedback #164 (bigger box, 1 latest own), #166 (protocol rows start 6.4 - EXAM_SCORE_START), #167 (box fits the visual viewport - fit() in feedback.js),
  #168 (LTKF editor: nav click renames, ↗ opens), #169-#171 (Budo: texts out, category name opens run, site_switch_html('budo') in the header);
  verdict buttons (db/053 feedback.verdict ok|revert|reverted; API ?status=revert, POST verdict), diegimas-api.php (GET state / POST dbupdate, API key),
  .github/workflows/ikelti-i-test.yml (FTP to test on „[į test]“ commit or manual run; needs TEST_FTP_* secrets), OBS bar (varzybos-gyvai.php?juosta=1&tatami=N). Test 07zb.
- v1.90: feedback status „question“ (db/054: feedback.answer, answered_at) - highlighted card with answer field, ❓N on 💡 (cfg.questions), top of „Reikia padaryti“, #atsiliepimas opens the box;
  Rules file rule 11 „Questions first“. #165 exam waiting list (db/055 exam_waitlist; settings exam_waitlist_token / exam_waitlist_open; egzamino-registracija.php?k=<waitlist token>;
  admin/egzaminai.php #laukiantieji: assign = exam_protocol_add + e-mail with price by belt; „+ Protokolas šiai datai“ copies the exam event). Tests 07zc, 07zd.
- v1.91: page_start option 'bare' (logo + language only, footer without links, only the 💡 widget) on egzamino-registracija.php (both modes),
  mano-egzaminas.php and testas-svecias.php for guests, privatumas.php?be_meniu=1. Test 07zd checks the registration link has no site links.
- v1.92: short exam links - public_html/e/index.php (code = query string), exam_short_code() (6 chars), exam_code_ok() accepts 4-32;
  exam_signup_url / exam_waitlist_url → e/?code; „↻ Trumpa nuoroda“ (su_short, wl_link); feedback_safe_page scrubs /e/?code, feedback_add scrubs context url.
- v1.93: excuse letters - app/justifications.php (docx fill via ZipArchive, split {tags} merged, LT dates), pateisinimas.php + p/index.php (bare),
  admin/pateisinimai.php (link, list, preview, .docx download, approve and send / reject, Word template or text), db/056, notify type „justification“ (action),
  menu + „Reikia padaryti“. db_auto_update() in db_update.php, called from bootstrap for admins. docs/github-domenai.md - FTP steps. Test 07ze.
- v1.94: excuses - just_update / custom_text (db/057), own final file Word or PDF (uploads/pateisinimai/p{id}.docx|pdf, ?failas=id), „↻ Siųsti dar kartą“,
  recipients setting `just_notify` (JSON ids; unset = admins named Denis, else all) - just_recipients(), to-do only for them; public text „Kai patvirtinsime“.
  #172/#176 💡 bottom-left everywhere (the v1.86 right-side rule removed; .adm-side max-height so it ends above 💡), 🔔 = bell + dropdown (notify-popup.js rewritten, .ntf-bell/.ntf-menu/.ntf-row).
  #173 own list shows one latest (questions always). #174 events.parent_id (db/058) for extra protocols of one exam day; event_main_sql() hides them in public/member lists.
  #175 Budo score table updated in place (morphHtml in varzybos.js renderScore) and moveJ moves focus without blur. Repo wording neutral („API prieiga“). Tests: 07zf new; 06j, 07ze updated.
- v1.95: font test - FONTS in app/themes.php (cookie `sriftas`, admins only), sriftas.php builds overrides from every CSS rule that names Space Grotesk / Inter;
  likes - site_settings `design_likes` {theme|font: {id: [account ids]}}, tema.php action=like, shown in the pickers and in diegimas-api.php GET (`design_likes` with first names);
  themes.css v1.95 block: per-theme --t-panel/--t-border/--t-shadow/--t-glow/--t-chip/--t-2, body::before glow, themed panels (3 px strip), h1, buttons, side menu.
  docs/projekto-zemelapis.md = project map. Test 07zg.
- Committed and pushed to the work branch after each stage.
- 2026-11-24 (PC, not committed): LibreSprite + libresprite-mcp works (Scripts → mcp.js → Connect first, else run_script hangs); test fox head `tools/pikseliai/bandymas/lapinas-32.png`.
  D8 concept (no site code changed): `tools/pikseliai/koncepcija/` - pxkit.py (shapes → shaded layers, one navy outline), veikejai.py (Kitsunė, Meistras Drakonas, Dvasia 48×48 with idle 4 frames + punch/block/hit; pets Vėžliukas, Lapiukas, Drakoniukas 32×32),
  aplinka.py (dojo kiemas 320×180), ui.py (5×7 pixel font with ĄČĘĖĮŠŲŪŽ, panels, buttons, HP bars, hit/block marks), ginklai.py (15 weapons 24×24), koncepcija.py / meniu.py / animacijos.py → `out/` (battle GIF, Dojo home, backpack, animations).
  Review of existing art (contact sheets + second opinion): characters are 150-330 px generated pictures (mixels → dragon looks pasted), weapons 9×7..33×32 (→ backpack uneven), 4 fonts + emoji. Research: Pixelify Sans / Tiny5 / Press Start 2P have latin-ext + Cyrillic; Silkscreen, VT323, Jersey 10, Micro 5 lack Cyrillic.
  `bash tests/checks.sh` cannot run on this PC (no php on PATH).
- 2026-11-25 (PC, committed, not pushed) v1.96: Dojo progression approved („Taip, daryk“). `app/xp.php`: level cost 5 + 2 × floor((n-1)/5) (settings `xp_level_base` 5, `xp_level_step` 2 replace `xp_per_level`; old row 100 left in site_settings, unused),
  `xp_level_cost()`, `xp_level_start()`, `XP_GIFT_LEVELS` 60. `app/game.php`: `game_week_win_box()` (3 wins Mon-Sun = 1 box, reason `wk:YYYYWW`) replaces `game_daily_win_box()`; `GAME_EGG_LEVELS` [3, 8, 15] → egg-only box.
  Admin Treneriams → Taškai: two inputs + current prices. Texts LT/EN/RU. Test 01-scenarios updated. Calculator: claude.ai artifact „Dojo progresija“; doc `docs/dojo-progresija.md`.
  Not run: checks.sh and Playwright (no php/node on this PC). Existing kids jump many levels at once (e.g. 150 XP → level 20) and get those boxes when they open Dojo.
  Exam protocol time (Deividas 2026-11-25: „protokoluose rašyti laiką, kada, keisti“) - done by a separate session in the same folder (start time on the protocol page and in „+ Protokolas šiai datai“; test 07zg).
  Character every 5 levels: `GAME_CHAR_START`, `GAME_CHAR_EVERY`, `game_chars_owned()` (start + current + opened „ch:“ boxes, item_key `ch_<key>`), picker shows locked as 🔒 shadows when GAME_UNLOCK_ALL is false; box reveal animation (game-px.css charRise). Test 06n checks the ch:5 box.
  OBS bar: idle bar (title + tatami), `&pavyzdys=1` sample, help card only when `window.obsstudio` is missing; Budo texts in tools/vertimai/taika.tsv (build.py run). Test 07zb updated (OBS simulated with addInitScript).
  JS syntax of the changed files checked with the Windows script engine; PHP not checked (no php).
- 2026-11-25 v1.97 (PC): Budo streaming page `admin/varzybu-transliacija.php` (auth as Budo: staff, secretariat of that tournament, demo), `tournament_cam_key()`, `varz_cam_id()`, `varz_cam_push_url()`, `varz_cam_view_url()` in app/tournaments.php; CFG.camKey/streamUrl; bout video window `#bout-vid` (varzybos.js syncVid/setVid, localStorage `vz-bout-vid`); bar `&obs=1` = no help. Test 07zh. Translations in tools/vertimai/taika.tsv.
  Released to main and test (CI checks passed). On test: „Test varžybos #1 · Budo Cup pavyzdys“ (id 21) created for Deividas to try; stream page, QR, preview bar and bout video checked at desktop width; phone width (375) not checked (Chrome window could not be resized).
- 2026-11-25 v1.98: phones join by one club QR `varzybos-kamera.php?c=<varz_cam_key>` (ping every 8 s, localStorage id/name, Wake Lock, vdo.ninja push in an iframe: unassigned `kt<key>p<phone>`, assigned `kt<key>t<tatami>`); stream page `admin/varzybu-transliacija.php` lists phones (`&telefonai=1` JSON, assign/forget with CSRF, staff+secretariat, not demo) and gives one OBS link per tatami `varzybos-gyvai.php?b=<bar key>&juosta=1&vaizdas=1&tatami=N` and `&visi=1` (2×2 grid of those, `&tyliai=1` no sound); permanent bar follows `varz_current_tournament()`; test bout `?k=..&bandymas=1`; previews and bout video `&noaudio`. db/059 `stream_phones`. Test 07zh. Translations in tools/vertimai/taika.tsv.
  Released to main and test (CI checks passed, db/059 applied). Checked on test: stream page, one QR, a simulated phone (ping) appears in the list, assigned to 2 TATAMIS → it streams as tatami 2, wrong key → 404, „Visi tatamiai“ 2×2 with the same competition in every cell (all permanent bars use `varz_current_tournament(0)` = latest activity on any tatami), test bout ± shown in the cell; test phone forgotten and test bout ended afterwards. Not checked with a real phone camera (needs Deividas's phone).
- 2026-11-25 v1.99: Deividas's real phone joined and was assigned (stream_phones) but no video reached the PC: the vdo.ninja camera inside an iframe on the phone did not stream. Now the phone page only waits for the assignment, then a big link opens the vdo.ninja camera full screen (`varz_cam_push_url` = push + webcam + autostart + facing=rear + meshcast). OBS removed entirely (bar help, OBS links, „Visi tatamiai“, permanent bar key, `varz_current_tournament`); stream ids `kt` + sha256(key|t|N)[0:20] (`varz_cam_id`); viewers' JSON has `areas[].cam` for tatamis with an assigned phone seen in 12 h (`varz_cams_live`), viewer page „▶ Žiūrėti gyvai“ (iframe only after a tap); stream page = QR + waiting phones + a card per tatami (video + bar iframe `&valdymas=1` with ± next to the scores); bout video uses CFG.cams and has ± on the video (clicks the panel's own `[data-pt]` buttons). #182 `autoLock()` in all result paths; #184 header #4F5E73→#67788F; `.ico` rule in varzybos.css; tabs and schedule fixes. Includes the review session's 14 files (header/home/app CSS, translations). Tests: 07zh rewritten, 07zb OBS parts removed. Open: #179/#181 (delete exam protocols) - waiting for Deividas. 2026-11-25: Deividas confirmed on test with his own phone - the phone video shows on the PC (v1.99, split +/- button by the scores).
- 2026-11-25 v2.00 (released to main and test; Live kova checked on test; Valdymas menu max-height 100vh-180px; 💡 hidden in Live). Gotcha: `gh workflow run` right after `git push` may build the previous commit - wait ~6 s, then check the run's headSha. Was: „📹 Live kova“ window (varzybos.js `syncLive`/`setLive`/`liveNext`, `#live-win`, localStorage `<KEY>-live`; Tvarkaraštis button `#live-cam`, bout header `#bt-live`); its buttons click the bout panel's `[data-pt]`, `#bt-start`, `#bt-finish`, `[data-win]`; side video hidden while Live is open. Test in 07zh.
- 2026-11-25 v2.01 (side session, released to main and test): secretariat desk for one tatami (Deividas's ask). Budo → Tvarkaraštis with a tatami picked
  on the device (`myArea`, localStorage `<KEY>-myarea`) = desk `#desk` (admin/varzybu-sistema.php): left menu `.desk-side` („📋 Mano tatamis“, „📹 Live kova“ = setLive,
  „🏟 Visi tatamiai“ = sessionStorage `<KEY>-deskall` → old board + `#desk-back` / run-strip `[data-desk-back]`), `#dk-now` (now / next bout, „▶ Kovos skydelis“),
  rows `.dk-row` (renderDesk/deskRow from areaPlan; time input = setCatAt; ⠿ pointer drag → moveCat), a clicked row expands in place: `#run` is moved into `#dk-run`
  (class `in-desk` hides run-strip, back, title, prev/next, run-list, category select) - never re-created, so score inputs keep focus (#175).
  „✎ Keisti“ (#draw-swap, was „⇄ Keisti vietas“; also for score order: in swap mode moveOrder swaps). Live window: „🏅 Rezultatai“ `.lv-side` (pinTree of the group,
  toggleResult shared with pins; localStorage `vz-live-side`), close label „📋 Mano tatamis“ in desk mode. `?tatamis=N` (CFG.deskArea) opens that desk and is removed
  from the address; secretariat link `varzybos-sekretoriatas.php?k=…&t=N` names the tatami and lands there; 🧑‍💼 panel: „📋 Sekretoriato darbastalis“ buttons per tatami
  + copy links per tatami (renderSekrDesk). The one-column „only my tatami“ board is gone (shownAreas = all). CSS `--vz-head` = sticky header height (setHeadVar).
  Tests: new 07zk-sekretoriato-darbastalis; 06i (desk instead of one column) and 06k („✎ Keisti“) updated. CI run 45612854239 (Actions → Testai → spec, main c656196):
  07zk, 06i (4), 06k (4), 06q, 07zh „Live kova“ passed; 07zh „Budo streaming with phones only“ FAILS at line 55 - admin/varzybu-transliacija.php, ± in the bar iframe:
  „<html lang="lt"> intercepts pointer events“ (pages not touched by v2.01; this test was never run in CI since the v1.99 rewrite) - open, trace in the run's artifact.
  Local check without PHP: scratchpad harness (make.py renders the template + generated test competition, serve.py) at 1440 / 1024 / 375, dark theme, secretariat mode.
  Another session works in the same folder at the same time (review system: layout.php, header.css, app/review.php, db/060, 07zi-meniu).
  Mistake: commit aab1a85 („v2.01: Budo header at tablet width…“) also took that session's files, which were staged (git add) in the shared index at that moment -
  the whole review system + Valdymas menu v2.02 (VERSION 2.02, db/060_perziura.sql, layout.php, header.css, review.*, perziura*.php, 07zi/07zj tests). Content unchanged,
  only the commit message is wrong; it is on main and on test (deploy run 45609232401 OK, guest pages 200, db/060 runs when an admin opens a page). Not reverted
  (a revert would delete that session's files from the shared folder; no force push). Lesson: in a shared folder commit with `git commit -m … -- <paths>` (only those paths).
- 2026-11-25 (PC, not committed) exam protocol time: each protocol = its own `events.start_time` (no new db file).
  `admin/egzamino-protokolas.php`: „Pradžios laikas“ input #protTime in the header (saved at once: `?save=1` field `start_time`, staff, HH:MM or empty; print shows #protTimePrint).
  `admin/egzaminai.php`: copy_exam form has `start_time` (prefilled with that protocol's time; posted value wins, missing field = copy), list sorted by time within a day.
  `app/exam_protocol.php`: Excel/CSV header gets „Pradžios laikas: HH:MM“. CSS `.prot-time`. 3 texts LT/EN/RU. Test `tests/e2e/07zg-protokolo-laikas.spec.js` (new, not run - no php/node here).
  A changed time sends no e-mail to people already in the protocol (not asked).
- 2026-11-25 (PC, side session, not committed) feedback #179-#184 + UI review of the main screens (375 / 768 / 1000 / 1280 / 1440 / 2560, overflow script + eyes, guest view via a credentialless iframe, member view via „Žiūrėti kaip → Vaikas“, EN/RU via Test Junior; Deividas's session and language restored).
  Fixed (for the next version, after v1.98): `assets/header.css` - at ≤1100 px the free space goes after `.nav-prefs`, not after the logo (#183: ▾ was 27 px from the logo at 375, 224 px at 768, 641 px at 1000; now 6 / 10 / 20 px), `.site-switch` margin 0 there; bare header (exam link pages) language button at the right edge again (was floating mid-screen ≤900 px).
  `assets/home.css` - „✎ Redaguoti puslapį“ (.hb-fab) moves to 142 px when 🔔 is shown (`body:has(.ntf-pop:not([hidden]))`; both sat at bottom 84 px since v1.94).
  `assets/app.css` - `.event` overflow-wrap:anywhere + `.events-list` ≤760 `minmax(0,1fr)`: a long URL in an event summary pushed Renginiai and Paskyra 4 px past the phone screen.
  Translations: trial form note (app/home.php), 404 page (app/helpers.php), reaction groups + aria-label, event staff buttons (app/data.php), theme names (7 keys were missing), password 👁 aria-label (header.js + lang/js.php), home schedule kicker (home.js keeps the server label), Paskyra flashes/confirm, registration errors, event RSVP flashes („Denis“ → „treneris“, rule 7.4). New keys at the end of app/lang/en.php and ru.php. Python port of tests/i18n-keys.php: all t() keys have EN and RU.
  Feedback replies posted on test: #180 done (v1.96), #182 and #183 planned (mark „Padaryta (vX.YY)“ after the upload), #179 / #181 / #184 questions.
  Not run: checks.sh, PHP lint, Playwright (no php/node). Screenshots and the full list: side-session notes folder `ui-perziura/` + report.
  Found, not fixed (locked Budo/LTKF files): Budo `.ico` missing in varzybos.css (giant ▼ on „CSV (Excel)“ and „Kontaktai (Excel)“); Budo schedule at 1440 with 4 tatamis - finished cards' names squeezed to 49 px; Budo 375 - active sub-tab „3 Dalyviai“ tall white box, main tabs cut; LTKF EN missing „dienų iki pradžios“, calendar and judges notes (ltkf/inc/lang). Not translated yet: testas.php quiz JS (~12 texts), staff confirm() texts in admin pages. Content: news text „tradicinio karatė do“ (should be „karate-do“).

- 2026-11-25 v2.02 (main session): Valdymas menu groups Kasdien / Darbai / Nustatymai + admin editor „✎“ (app/layout.php `admin_menu_items` /
  `admin_menu_default` / `admin_menu_layout` / `admin_menu_groups` (static memo) / `admin_menu_editor_data`; site setting `admin_menu` JSON {groups:[{id,name,items}],names};
  save = admin/meniu.php (JSON, X-CSRF-Token, is_admin); assets/admin-menu.js (HTML5 drag + ↑↓, rename inputs, + group, delete → first group, reset); CSS `.am-ed*` in header.css).
  Review system: db/060 (review_jobs, review_marks), app/review.php (manifest app/review.json: rev, version, items {id,page,href,sel,title,note}; page patterns with * and |;
  overlay only when env ≠ live and is_admin), assets/review.js + review.css (gold `.rv-box`, `.rv-ctl` □/✓/✗ + 💬, `.rv-bar` with ☰ list, 🎯 pick → feedback with
  context {pick, selector, text}, „Pateikti“ → job `review`), perziura-zymos.php (mark / submit / pick; the old perziura.php = view switch, untouched),
  admin/perziura.php (queue, test changes + „⬆ Įkelti į test“, what to fix + „▶ Paleisti taisymą“), perziura-api.php (agent: GET jobs + feedback texts + marks,
  POST status/result, POST {new:…} for its own work). The overlay is injected by feedback_widget_html(), so Budo pages have it too.
  Cloud agent instructions: docs/planai/taisymo-agentas.md (branch `claude/taisymai`, deploy = empty commit with „[į test]“). tests.yml: input `spec`, timeout 45 min
  (full runs were cancelled at 20 min). Tests 07zi-meniu, 07zj-perziura (run in CI with spec).
- 2026-11-25 v2.03-v2.06 (main session, on main and test): the overlay was not printed when 💡 is visible (feedback_widget_html now returns $rv . …);
  overlay classes renamed `rv-` → `pzr-` (app.css already has `.rv-bar` etc. for the quiz review page, testo-perziura.php - it squashed the bar to 12 px);
  mark buttons sit above the gold outline, side by side when they would overlap (never over ✎); phone/tablet bar centred between 💡 and 💬;
  menu rows drag only by ⠿ / icon (the name field is for typing); side menu full height while editing. Quiz page (testas.php) JS texts through t().
  CI (workflow_dispatch with spec): 07zi-meniu ✓, 07zj-perziura ✓, 07-pages ✓ (27), 07za ✓, 07x ✓. Checked on test.karateka.lt at 2560 and 375 (iframe):
  db/060 applied by itself on the first admin page, Peržiūra page, gold marks, bar.
  Gotcha: two sessions in one folder share one git index - `git add` + another session's `git commit` took my files into its commit (aab1a85).
  Always `git commit -- <paths>`.
- 2026-11-25 v2.07: Budo stream bar ± / ✕ were not clickable (`.gv-ovl` has pointer-events:none - now auto on `.ov-pm`, `.ov-end`);
  viewers' JSON gets `cams` (tatamis with a phone that are not yet in the saved summary, from state) - renderVideos adds them.
  Test 07zh fixed (the loop reopened a finished bout: „▶“ is shown on finished bouts too → `.match:not(.is-done) .bout-open`). 07zh ✓ in CI (both tests).
- 2026-11-25 C1 permissions (side session, branch `claude/c1-teises-61f4c7`, not in main, VERSION not bumped): `PERMISSIONS` const (39 actions × roles guest/member/parent/coach/tester/admin)
  + `can()` / `require_can()` / `account_role()` in app/auth.php; the same table in docs/standartai.md §2. All ~230 `is_admin()` / `is_staff()` / `require_staff()` / `require_admin()` /
  `is_tester()` calls and `role = "admin"` SQL outside auth.php replaced, behaviour kept (wrappers stay inside auth.php only). LTKF `karateka_adminas()` loads auth.php (bootstrap now `require_once`).
  Homepage editors: accounts marked in Paskyros „🏠 Redaguoja pradžią“ (setting `home_editors`), no longer names in the instructors block - instructors lose editing until an admin marks them (a hint shows the matching card).
  db/061 `account_log` (created/role/status/is_tester/game_access/home_editor/password, who + old → new, 1 year) shown in Paskyros → „Pakeitimų žurnalas“; `accounts.session_ver`:
  password change, reset by link and a child's new PIN sign out other devices (`account_password_set()`, `session_account_set()`; „Žiūrėti kaip“ keeps the admin's version).
  CSRF: `csrf_ok()` added; awards tablet and phone camera POSTs now send X-CSRF-Token; exceptions = the 3 key APIs. checks.sh: no raw role checks, every action in the docs table, every POST page has csrf_check/csrf_ok.
  Test 07zm-paskyros-gyvenimas (life cycle + page access per role); 07zh sends the token. Open questions: testers lack Atsiliepimai and „Žiūrėti kaip“ (table says ✔);
  excuse-letter recipients default to admins named Denis while `just_notify` is unset. Gotcha for merges: new code with `is_admin(` etc. outside auth.php now fails checks.sh - use `can()`.
  CI on the branch (main v2.09 merged in): checks.sh ✓; 07zm (2), 07-pages, 07b, 07zh, 06i ✓ (run 45623054023); 06r updated to the new editor rule ✓ (run 45630694117).
  Full suite (run 45623035547): 158 passed, 21 failed - 20 of them fail on main too (main run 45622864810: 01, 06h, 06n ×4, 06x ×3, 06y, 06z, 07h, 07i, 07o, 07q, 07v, 07zd, 07ze, 07zf, 08); the 21st was 06r, now fixed.

- 2026-11-25 v2.08: #179 exam protocol delete (admin/egzaminai.php `delete_protocol`, `exam_protocol_people()` in app/exam_protocol.php; with people → `?trinti=ID#trinti`
  confirm box; children of a deleted main protocol: first one becomes main). Test 07zl ✓. Agent: perziura-api.php „working“ = atomic claim (409 taken; stale after 90 min).
  PC scheduled task `karateka-perziuros-eile` (*/15 7-22, Auto mode, no notifications) + cloud routine trig_01KwSq8HaCyBeQzfAB2Wxmvg (disabled until the key is set).
  Both need `KARATEKA_API_KEY` (cloud env „karateka“ + Windows user variable). PC copy works only in the worktree `..\Karateka-agentas` on `claude/taisymai`.
  Plan steps started in their own worktree sessions (Deividas: „tiesiog daryk“): C1 `c1-teises`, C5 `c5-css` (header.css), C6+D3 `d3-budo-moduliai`, D1 `d1-palyginimas`.
  C3 waits for Denis's answers (secretariat link lifetime, one link per competition or tatami, awards tablet names).
- 2026-11-25 v2.09: Deividas used Peržiūra on test (jobs #1, #2 „review“, all good, one comment on the side menu) - done by hand in the main session:
  side menu max-height calc(100vh - 108px) + padding-bottom 64px (widgets.css); admin/perziura.php action `close` („✓“ + reply) for queued/working jobs;
  app/review.json → rev 2.09-1. Test 07zj now writes its own manifest (beforeAll / afterAll restore), so review.json can change freely.
- 2026-11-25 C3 (side session, branch `claude/c3-nuorodos-1bb636`, not merged, VERSION not bumped): secret links - one model. db/062 `access_links` (+ `tournaments.saved_by`,
  `tournament_versions.saved_by`, `tournament_awards.by_name`), `app/links.php` (LINK_KINDS: sekr, awards, live, reg, demo, cam, exam_signup, exam_waitlist, exam_row, quiz, just,
  ltkf_editor, ltkf_review; fingerprint + locked copy, `links_key` in config.example.php; `link_find` / `link_alive` / `link_box` / `link_dead`), `admin/nuorodos.php` „Visos nuorodos“
  (menu key `nuorodos`, also Nustatymai → Sistema). Old tokens move on first use (`links_import` once, mark `links_imported`; `link_legacy_find` per key) - old columns/settings untouched.
  Every link page shows one „Nuoroda neveikia …“ page. Secretariat: one link per competition (`&t=N` = tatami hint), 2 days after (LINK_SEKR_DAYS), no history restore /
  registration / stream settings, „Baigti darbą“; awards tablet asks a name (saved as `by_name`); Budo history shows „👤 name“ per copy. Tests: new `tests/e2e/links.spec.js`;
  `tests/setup/link.php` + helpers `linkToken` / `linkNew` (tests read keys through PHP now); 17 specs updated (06d/e/f/i/l/p/q/s/t/u, 07i/k/z/zb/zd/ze/zh/zk), 07-pages has the new page.
  CI on the branch: run 45640461052 ✓ 38/38 (links, 06d, 06q, 06t, 07-pages, 07k); run 45638183610 73/75 (06e/f/i/l/p/s/u, 07z/zb/zg/zh/zk ✓; 07i fails on main the same way; links fixed after).
  07v, 07zd, 07ze, 07zf (and flaky 06z:155) fail on main v2.10 with the same errors - not from C3. Screenshots not taken (no PHP on the PC) - after the release on test.
  Merge notes: db file is 062 (C1 branch has 061_paskyru_zurnalas.sql - DB_REQUIRED takes the higher one). Touches `app/tournaments.php`, `admin/varzybu-sistema.php` (link panels), one line in `assets/varzybos.js` (history row), `app/layout.php` menu item, `app/bootstrap.php` require.
- 2026-11-25 v2.10: Peržiūra off (`review_enabled()` = site setting `review_on` === '1'; off → no overlay, no menu item, admin/perziura.php shows a link
  to the switch, perziura-api.php answers {ok:false, off:true}). Switch on admin/testavimas.php (#perziura). app/review.json items emptied (all approved).
  PC task `karateka-perziuros-eile` disabled; cloud routine disabled. 07zj turns review on in beforeAll and has an „off“ test.
- 2026-11-25 C5 file 1/5 `public_html/assets/header.css` (side session, branch `claude/c5-css-header-e5d689`, main v2.10 merged in; VERSION not bumped, not on main):
  Before → after: 428 → 396 lines, 309 → 262 rules, 1089 → 957 declarations, `!important` 16 → 6, @media blocks 20 → 9 (distinct widths 9 → 9),
  distinct colours 92 → 75, „vX.YY“ blocks 3 → 0. All @media now at the end, one block per width.
  Folded into the rule they change: #104 logo ▾, #107 „Žiūrėti kaip“, #113 (the „›“ rule and its `content:none` both gone), #114 „Valdymas“ button
  (one rule; `body[data-theme]` copies and `.is-current` rules removed - body always has data-theme, colour themes decide .is-current in themes.css),
  #97 „Grįžti į valdymą“ into `.site-header .adm-sw`, „Apie klubą ▾“ button, duplicates.
  Deleted (no page or script makes them): phone menu variants pm-burger / pm-lapas / pm-eilute with .pm-admin / .pm-site (`phone_menu_variant()` is always
  'apacia'), old Admin slider (.adm-knob, .adm-sw.is-on), .lang-li, .lang-opt, .lang-caret, .sub-nav-2; rules that never win (.lang-switch base and
  `.site-header nav.lang-switch` → merged into `.lang-dd > nav.lang-switch`; ≤1100 `.am-line .am-more-panel`; ≤860 `.ver-tag`, `.sub-nav` padding and
  justify-content; ≤1100 `.lang-switch a` padding); two invalid `font: … inherit` lines (never applied). Kept: `.sub-nav a.sub-last` (PHP still names it).
  Tokens used: --cream, --pink, --border, --border-soft, --admin-gradient(-hover), --radius-sm/md/pill, --tap, --font-mono, --sp-1..3 (only where the
  whole value is on the scale). Not used on purpose: --ink / --muted / --accent (themes.css and varzybos.css redefine them - the header would change
  colour in themes), --font-body ('Inter' stays written out: sriftas.php looks for it), --fs-* (rem; the header is px on purpose).
  `!important` kept (6): `[hidden]`; „Valdymas“ text colour (else themes.css dark menu colour wins); `.am-row` / `.am-row.active` + their 2 dark copies
  („Daugiau ▾“ rows sit inside `.sub-nav a`, which is stronger; themes.css colour themes also use !important there).
  New global rule (standartai 8.9): `[hidden]:not(.g-stat .plus){display:none !important}` - exception: Dojo „+“ keeps its place
  (game.css `display:block; visibility:hidden`, D7). The same rule was already in home.css and varzybos.css; Budo and LTKF pages do not load header.css.
  Widths left as they are (moving them = a visible change at those widths, needs a decision): 1099 (D5 tap sizes; at exactly 1100 px not applied),
  860, 900, 1400, 520, 400, 1101-1280. Merging 1099 into 1100 would only change the view at exactly 1100 px.
  Proof - new workflow `.github/workflows/visual.yml` (Actions → „Vaizdo palyginimas“; runs by itself on a push that changes CSS or tests/visual on any branch
  except main; by hand: `ref_base`, `css`). Base = where the branch left main. (1) tests/visual screenshots compared with 0 px tolerance; base taken twice
  (noise column) + largest colour step; (2) `tests/visual/styles.spec.js`: computed styles (~100 properties) of every element matched by any selector of
  the old or new file, 22 widths (both sides of every breakpoint), states: loaded / all menus open / open + dark theme / ✎ menu editor / admin mode off /
  viewing as test parent / bare header; (3) the normal `bash tests/visual.sh`. `checks.sh` passes in every run.
  Run 45625923605: styles 109 240 / 109 250 identical (the 10 = chat widget's place among body children differs between runs, not a style);
  `visual.sh` 55/55 passed; strict pixels 48/55 identical - the rest is noise: Budo and LTKF (no header.css) text anti-aliasing (colour step ≤ 58),
  celebration confetti on the parent page, and 3 files that differ the same way between two runs of unchanged main. Every header.css page was
  pixel-identical in at least one of runs 45623723381 / 45625923605, except paskyra-tevai-1440 (3 px, colour step 1 - same 3 px between two base runs).
  Tool changes: page list in tests/visual/pages.js; visual.spec.js loads lazy images and waits for fonts, masks the LTKF map (`.leaflet-container`).
  Not covered by CI: hover colours (checked by hand: same values, same winner), the font test (selectors with 'Inter' unchanged).
  Run 45628720983 (branch with main v2.10 merged in vs main v2.10): styles 106 277 / 106 282, 0 property differences (5 = chat hint present or not);
  `visual.sh` 55/55; strict 46/55 - all differing files are Budo/LTKF, equal to the base-base noise, or anti-aliasing (colour step ≤ 50) on pages that were
  pixel-identical in runs 2-3. Before/after pictures: side-session notes `c5-header/pries-po-375.png`, `pries-po-1440.png`.
  Full suite (push) times out at 45 min on main too (pre-existing). Header specs by hand (run 45628539751: 07zi-meniu, 07-pages, 06w, 07n, 07zf, 07f,
  07l, 07j): 42 passed, 1 failed - 07zf „side menu ends above 💡“ (955 / 836), which fails the same way on main (run 45620671478, 1027 / 836) - open.
  Next C5 file: app.css (one file per session; the workflow picks the changed .css files by itself).
- 2026-11-25 C6 engine tests + D3 (side session, branch `claude/d3-budo-moduliai-d818a1`, not released, VERSION not bumped):
  `assets/varzybos.js` (3,890 lines) is gone; the same code is in `assets/varzybos/` as ES modules. Page: `asset_module('assets/varzybos/main.js')`
  (app/layout.php) = import map with every module's own `?v=` + `<script type="module">` (admin/varzybu-sistema.php, the only page that loaded it).
  Module map:
  | Module | What is in it |
  |---|---|
  | `main.js` | start: load, unsaved changes from this device (A1), auto categories / quick / simulate, `?tatamis=N` desk, first tab |
  | `util.js` | CFG (window.VARZ), KEY, POPUP, BELTS, YEAR, esc, belts, newId, toast, hhmm / toMin / pad2 |
  | `rules.js` | Budo rules: DISC, SYSTEMS, MEDALS, cfg (group defaults), defaultSystem, methodList / sysName, boutMode, person |
  | `engine/draw.js` | seedOrder, shuffle, seededRnd, drawSeed(c, system, **tid**), makeDraw |
  | `engine/bracket.js` | roundName, play, bracket (byes, bronze bout, WKF repechage, places), allMatches |
  | `engine/rr.js` | rrMatches, parseScore, rrStandings |
  | `engine/score.js` | scoreTotal, fmtScore, scoreRank, scoreFinalists, scoreDone |
  | `engine/category.js` | matchCount, doneCount, prune, drawStale, catPlaces, catFinished, autoLock (#182) |
  | `store.js` | state S, load, save / flush, pull every 8 s, merge on conflict (rebase), pending copy, history restore state, awards state AW + sync |
  | `chrome.js` | tabs and Back, openStartTab, render / renderAll / renderSoon, theme and menu, history panel, share panel, scroll keep |
  | `views/categories.js` `views/clubs.js` `views/people.js` `views/teams.js` | the Administracija tabs (people also: members, link registrations) |
  | `views/draw.js` | group run: bracket, round robin, score tables, simple view, swap by drag, reset |
  | `bout.js` | bout panel, timer and gong, hall screen push, phone video, 📹 Live kova |
  | `schedule.js` `views/live.js` `views/desk.js` | schedule plan and moves; detached and pinned groups, board, run header; my tatami + secretariat desk |
  | `results.js` `views/results.js` `views/draws.js` `test.js` | results for the server and viewers; Rezultatai tab and diplomas; Tinklai; +100 test people and 🎲 |
  Rules for the next change: a module changes only its own variables (others call its setter: `resetSwap`, `setBoutHist`, `setPplClub`, `setDragId`,
  `setRunView`, `setRestored`); the engine and `rules.js` use no browser; no module reads another module's state while loading - `main.js` starts everything.
  Tests: `tests/engine/*.test.mjs` (`node --experimental-vm-modules --test tests/engine/*.test.mjs`, 36 tests + every module parses and links),
  CI step „Budo variklio testai“ before Playwright, also in `tests/smoke.sh`. Proof: the split was made by a script (scope analysis, nothing moved twice);
  old file vs modules in a browser without PHP gave the same DOM, storage and no JS errors in 31 steps at 1440 / 1280 / 375 (tools and report:
  side-session notes `d3-moduliai/`).
  CI on 0aa5502: engine tests ✓; full suite (run 45623818133) 155 passed, 21 failed - the same tests fail on main's full runs with the old file
  (fb44527 / 40aa9db / 2ff6940: 01, 06c, 06h, 06n ×4, 06x ×3, 06y, 07h, 07i, 07o, 07q, 07v, 07zd, 07ze, 07zf, 08); Budo set (run 45623899106) 77 passed,
  11 failed - all in that list. 06z „A1 tab closed while saving“ is flaky on both: 5 repeats - branch 4/5, main 3/5. 07zh and 07zk ✓.
  Questions found (old behaviour, unchanged): round robin places use wins + score difference only, so two with the same wins share 1st place even when
  one beat the other (the table shows the winner above); an elimination group with one participant gets no 1st place and never counts as finished.
- 2026-11-25 v2.11: merged into main by the main session - C5 (header.css), C1 (can() table, db/061), C6+D3 (Budo modules), C3 (links, db/062);
  DB_REQUIRED = 062_nuorodos.sql. Merge fixes: Peržiūra switch kept with can('review'); C3's chrome.js „👤 by“ line moved into
  assets/varzybos/chrome.js (varzybos.js gone); C3 role checks → can(): new action `links` (admin) for „Visos nuorodos“, LINK_KINDS `manage` is now
  a PERMISSIONS action per kind (sekr/awards/live/reg → budo, demo/cam → budo_admin, exam_* → exam_protocols, quiz → quizzes, just → justifications,
  ltkf_* → ltkf - same people as before). Open questions from the side sessions: see „Pending asks“.
  CI on the merge (run 45642955419): 164 passed, 20 failed - 18 fail on main too, 06z:155 flaky, links.spec fixed (sends the CSRF token; re-run 45650015534 ✓).
  Deployed (run 45651071881), checked on test: v2.11, db 061 + 062 imported with a backup, „Visos nuorodos“ at 1440 and 375 (no overflow), Budo loads main.js modules.
- 2026-11-25 e2e fixes (no site code changed; tests + CI only). Full run 45662657507: 187 passed, 1 failed (07v), 17.6 min instead of ~40 (no more 2-min timeouts).
  Causes: (1) the „Naujas lygis“ celebration (#celebrate) covered buttons for kids/parents after XP - helpers.js login() adds a Playwright
  locator handler that clicks „Valio!“ before any action; tests that check the celebration set `page.keepCelebration = true`; shared `closeCelebrate()`.
  (2) CI had no SMTP - `.github/workflows/tests.yml` now runs a Mailpit service (axllent/mailpit:v1.33.1, 1025/8025) → 07zd, 07ze.
  (3) Tests out of date after agreed changes: 06y menu groups Kasdien/Darbai/Nustatymai; 07zf side menu to the bottom (v2.09) - now checks the last
  item stays above 💡 when scrolled; 07i Budo tabs two rows on a phone (v1.99) → header ≤ 200 px; 01 XP card and 06n HP use the v1.96 level formula
  (`xpLevel()` in helpers.js; 06n sets test_level 1 for the HP check); 01 member exam celebration may come after a level-up celebration.
  (4) 06f: the „Grupė baigta“ float card (#99) covered „↺ Atstatyti“ - the test folds it first. Flaky: 06z waits for the restored save; 06h closes the 💡 panel.
  Open: 07v fails only on `xp_per_level` (db/021 row, replaced in v1.96, unused) - delete needs Deividas's OK (pending ask).
- 2026-11-26 v2.12 (Deividas: „can delete“, „sekretoriatas nemato ką telefonas filmuoja … galim trinti ± ir išimti iš sekretoriato vaizdo“, Denis's 3 notes,
  „peržiūrėk atsiliepimus … visi mygtukai, viskas veiktų, nėra bugų“):
  - Viewer camera (varzybos-gyvai.js): the overlay shows the real bout (bout panel) or, without it, the current pair from the schedule (nowOvl);
    old `test` live rows are ignored everywhere. Cause of Denis's „rodo Jonas ir Petras“: a ± sample bout stayed for 30 min while the real kata bout
    (flags, no bout panel) had no live state. ⛶ full screen (Fullscreen API + landscape lock; iPhone falls back to a fixed full-window class `gv-full`).
  - ± sample bout removed (varzybos-gyvai.php `bandymas` endpoint, bar controls, Transliacija `&valdymas=1`). Secretariat camera removed: no `cams`
    in the Budo config, bout.js „📹 Vaizdas“/„📹 Live“ + Live window, desk „📹 Live kova“, #live-cam, CSS. Phones are still connected on the Transliacija page.
  - #185: Budo bracket/round robin - first unfinished bout = `.match.is-next` (red frame, „Kita kova“); after a winner (name, flags, bout panel) it scrolls there.
  - 💡 on Budo pages without an account (viewers, secretariat start, awards tablet, demo); feedback_site_now() counts them as Budo.
  - db/063 deletes `xp_per_level`. New test 07zn: every role walks all links 2 levels deep (HTTP < 400, no PHP/JS errors, no empty links);
    skips links that change things (delete, download, ?k=, kalba.php - account language, testas.php - opening starts an attempt).
    Found one real bug: a staff notification link to a deleted exam → 404. Fix: egzamino-protokolas.php shows „Šio egzamino protokolo nebėra“ and goes to
    Egzaminai; deleting an exam (egzaminai.php, renginiai.php) closes its notifications (exam_notifications_close in app/exam_signup.php).
  - CI on the branch (run 45803387084): 193 passed, 0 failed, engine 41/41. Visual compare: Budo shots identical; 4 differences on Paskyra/LTKF = data noise.
    Main = c1895fd („į main“ given 2026-11-26: „kai pabaigsi į main“). Deployed (run 45806844015): test shows v2.12, db 063 imported with a backup.
    Checked on test: viewers page 💡 present, video bar = the current pair, ⛶ fills 375×812 and 1440; Budo bracket „KITA KOVA“ red frame. #185 answered (Pataisyta).
    The live viewer page had no phone connected, so the camera card was shown with a browser-only mock for the screenshots (no server change).
- 2026-11-26 v2.13 (Deividas: „after battle is done, i can select the battle … timestamp of its filmed battle on phone … if this does not answer, do both“):
  - Bout times: `c.draw.times[id] = {s, e, a}` saved when a result is marked (name / flags / bout panel „Laimėjo“ / all judges' scores, key `f:<id>` for finals).
    Start: bout panel = first „Hajime“ − 5 s (B.go, kept in draw.bouts); otherwise end of the previous bout on that tatami (20 s..4 min before), else 3 min.
    Pure math in `assets/varzybos/engine/video.js` (tests/engine/video.test.mjs); UI in `assets/varzybos/video.js` (🎬 window).
  - Recordings: `S.videos[] = {a, yt | file, from, ok}`. Pasting a tatami YouTube link calls `varzybu-sistema.php?yt=1` → `yt_live_info()` reads the public
    YouTube page (cookie SOCS=CAI, no API key) for the video id and `startDate`; failing that, the paste time (shown as „apytiksliai“).
    Phone: camera page „⏺ Įrašyti vaizdą ir šiame telefone“ adds vdo.ninja `&autorecordlocal=1500` (WebM in the phone's downloads); 🎬 → „📂 Įrašas iš telefono“
    opens the file locally (never uploaded): start = file lastModified − duration (WebM without duration: seek to the end). „📍 Ši kova prasideda čia“ fixes `from`.
  - Viewers: results payload match/score rows get `v` (youtu.be link with ?t=) → 🎬 on the viewer page (list and tree). Transliacija page: „🎬 Kovų įrašai“ help.
  - Not checked with a real phone or a real YouTube stream (tests use a mocked YouTube answer and a browser-made WebM). vdo.ninja documents no file name format.
  - Deployed (main ac798bd, CI 194/194). On test: the server read real YouTube start times (live stream → its start; plain video → none; channel link → the current live).
    🎬 opened the video, „📍“ took the player's time without asking, viewers' page showed 🎬. v2.14: help text after „📍“ fixed; tests use a made-up video id.
    Deividas: never use the rickroll or joke videos as test links (it played in his Chrome). Old demo-lesson placeholder `DEMO_VIDEO` in app/test_data.php is still that id
    (cleanup finds demo lessons by it) - change only with his OK.
- 2026-11-27 v2.15 (feedback „tik varžybinis langas be kitų pasirinkimų“ + Deividas: „Mano tatamis - vieta sekretoriatui, gražesnė juosta,
  [] full screen tik mano tatamio lentelės, lentelė telpa, centravimas, soft locking, telefone paprasta žymėti; dabartinė mėlyna, sekanti geltona“):
  - views/desk.js: `focusOn` (sessionStorage `-focus`), `renderFx` (fixed #fx-bar: tatamis, išsaugota - kopija iš #save-state per MutationObserver, laikas, ✕,
    group chips `data-fx-open`), #dk-run fixed below it (body overflow hidden, overscroll contain), `fitBracket()` (zoom, min 0.72 phone / 0.5 desktop;
    in work mode also to height), Esc (capture; not while a bout panel / video / tool menu is open), requestFullscreen where allowed; phone → „Paprastas“.
    Leading finished groups fold into „✓ Baigtos grupės: N“ (sessionStorage `-showdone`).
  - views/draw.js: `curMid`/`prepMid` (upcoming[0]/[1]) → `.match.is-cur` (blue, „Dabar“) / `.is-prep` (yellow, „Ruošiasi“); goNext → `.is-cur`.
    In the desk run head: `#run-undo` and `#run-more` („⚙ Daugiau“ toggles `.tools-open`; swap mode keeps it open).
  - util.js hhmm rounds the total minutes first (no „10:60“); clocks show the current minute (floor).
  - New CI workflow „Ekrano nuotraukos“ (`.github/workflows/ekranai.yml`, tests/ekranai/*.spec.js → artifact „ekranai“): screenshots at 375/1280/1440/2560
    without Deividas's browser. Tests: new 07zp (work mode), 07zh (#185 → Dabar/Ruošiasi), 07zk (folded groups, ⚙ Daugiau).
  - CI on the branch: 195 passed, engine 46/46. Visual compare: Budo identical; LTKF/Paskyra differences = font rendering noise (all text 1 px).
    Main = 7556325, deployed (test shows v2.15). The 💡 item („tik varžybinis langas…“) still needs the reply „Padaryta (v2.15)“ + click path
    (Budo → Tvarkaraštis → 📋 Mano tatamis → ⛶ Darbo režimas) - not posted (asked Deividas). iPhone has no browser full screen: the page fills the window only.
- 2026-12-01 v2.16 (Denis's list, started from the phone in a cloud session, continued on the PC). On main and on test (see the last point).
  - Cloud commits: 84b565e several examiners (db/064 `exam_examiners`, `exam_scores`, `federation_protocols`; app/exam_protocol.php `exam_examiners()` creates
    examiner „1“ from the protocol on first open and copies the scores, `exam_score_set` + `exam_avg_update` (average, 2 decimals), chips „Σ Vidurkis“ / „1 · Name“
    (localStorage `prot-ex-<id>`), `fed_protocol_store()` on „Siųsti Federacijai“, admin/federacija.php?protokolas=ID (+ &xlsx=1); test 07zq).
    448dedd shop (db/065, app/shop.php, parduotuve.php, admin/parduotuve.php tabs Prekės / Užsakymai / Nustatymai, assets/shop.js cart in localStorage
    `karateka-krepselis-v1`, assets/shop-admin.js drag ⠿; settings `shop_open`, `shop_info`; notify type `shop_order` (action); 5 orders per hour per IP;
    kid logins never see it) and invoices (db/066, app/invoices.php, app/pdf.php - own PDF writer, Helvetica + LT letters via /Differences, admin/saskaitos.php
    tabs Sąskaitos / Rekvizitai; setting `invoice_seller`; number per series under GET_LOCK, issued = locked, cancel keeps the number; test 07zr).
    Permissions `shop`, `invoices` (admin only).
  - PC (not committed): 257 EN + RU texts (CI said 230 missing; one-word texts the check skips added by hand), VERSION 2.16, pakeitimai.md,
    `exam_scores_fill()` - rows with no examiner scores (written outside exam_protocol_add) give their scores to examiner 1 (07c failed on it),
    notifications.php comment fixed. Python port of the translation check: scratchpad only (no php on this PC).
  - CI on the cloud commits: 197 passed, 2 failed - 07c (fixed above) and 06z (Budo A1; also fails on main now and then: random test data).
  - Cloud session (after the PC changes were merged in): screen fixes from screenshots at 375 / 1280 / 1440 - honeypot field hidden on the shop form
    (`.hp-field` was only in home.css), „Užsakyti“ bar hides when the order form is on screen, disabled „Į krepšelį“ greyed, staff note input styled,
    Federation protocol view uses a plain scrolling table (the phone card layout of `.prot-table` hid its header), invoice lines fit a phone,
    „Išsaugoti juodraštį“ / „📄 Peržiūrėti PDF“ no longer blocked by the required e-mail (formnovalidate). New test 07zs-saskaitos (draft → issue + PDF e-mail
    → locked → copy → cancel → delete draft; coach has no access). Local run in the cloud container (MariaDB 10.11 + Mailpit): 07zq, 07zr, 07zs, 06g, 07c pass.
  - The 💡 inbox was read by the PC session (#187 above); the cloud session could not reach test.karateka.lt.
  - PC session, part 2 (Deividas: „peržiūrėk, padaryk analizę, į main“), branch `claude/v216-baigimas` → main 77758b5:
    #187 team kumite - `teamBouts()` in assets/varzybos/bout.js: a team match has 3 bouts (min(3, members)), a 4th member is a reserve put in with the
    „Kovoja“ select (it swaps the order); schedule already counted 3 bouts. Test 07zt. Invoice PDF letters: the standard Helvetica with /Differences
    showed „S SKAITA FAKT RA“ in a PDF viewer (ą č ę ė į ų ū missing) - app/pdf.php now embeds DejaVu Sans (Type0 / CIDFontType2 / Identity-H,
    FontFile2 + ToUnicode); fonts in app/fonts/ (subset ~70 KB each, made by tools/pdf-sriftas/mazinti.py from the Windows DejaVu fonts, licence
    app/fonts/LICENSE-DejaVu.txt); Helvetica stays as the fallback when the font files are missing. Signature lines start after their labels. 07zs checks /FontFile2.
    Screenshots: tests/ekranai/v216.spec.js (Actions → „Ekrano nuotraukos“, spec ekranai/v216.spec.js) - 16 screens at 375/1280/1440/2560 + the invoice PDF.
    CI: all v2.16 tests pass (07c, 07zq, 07zr, 07zs, 07zt); flaky, not related: 06z (Budo A1 restore; random test data, cause not checked; failed 5 of 6 runs
    on v2.16 branches, passed on main 96a02c9) and 07zh (streaming, once). Main 96a02c9 CI: all passed.
    Deployed to test (Actions run 46681264169): test shows v2.16, db 064-066 applied by itself (backup made first). On test: 9 sample shop items added
    (no prices), shop still closed to visitors; invoice seller details prefilled from Kontaktai except the address. 💡 #186 answered (Pataisyta),
    #187 answered with questions (Reikia atsakymo). Live karateka.lt not touched.
  - 06z (Budo A1 restore) checked: the restore works, the test was wrong. Test tournaments fill bracket results without flag scores; when the first
    flag chip was for the side that had already won, only the score changed („2:1“), but the test compared winners only → about half the runs failed.
    Now it compares winners and scores and checks that the server ends with exactly the copy kept on the device. CI, A1 ×12: old test 6 of 12 failed
    (run 46698343635), new 12 of 12 passed (run 46698351861). In main 951af82.
  - PC session, part 3 („peržiūrėk visus testus, pridėk, UX ir dizainas; visa projekto ataskaita; žaidimo dizaino planas“), branch `claude/ux-testai`
    (not in main): 06y test follows #185 (next bout in view after a winner); 07zh was a real bug - on ≥1100 px the „Grupė baigta“ card (z 60)
    covered the open „↺ Atstatyti“ menu: `.tool-menu-body` z-index 65, 06f no longer folds the card and checks the menu is on top.
    New 07zu UX standard test (`tests/e2e/ux-audit.js`): every page each role finds × 375/768/1280/1440/2560; hard rules: sideways scroll,
    hidden shown, floating button over a main button, field text < 16 px under 1100 px, contrast < 3, names for buttons/fields, broken images,
    „undefined“, targets < 24 px; report-only: targets 24-44 px, contrast < 4.5, header > 160 px, several floating buttons. Fixes from it:
    tokens.css 16 px fields under 1100 px; widgets.css `body:has(.chat-fab)` 80 px bottom room; colours (home editor save, „kitas“ belt tag,
    LTKF medal headers); aria-labels (taškai, grupės, atsiliepimai, trial form); settings map shows text places as text (2 links led nowhere) +
    EN/RU; 07zn now flags links that are not pages (the PHP test server answers 200 there). Screenshots of every page:
    `tests/ekranai/visi-puslapiai.spec.js` (ekranai.yml timeout 45 min). Plan table fixed (C1, C3, D1, D3 done; C5, C6, D2 partly).
    Game design proposal: `docs/zaidimo-dizainas.md` + `tools/zaidimo-stilius/`. Project report: https://claude.ai/artifact/EJDkrpFKVbkSERRrWswSfa (private; 201 pages with pictures and facts, open items, game plan).
    CI on the branch: full suite 205 passed, 1 failed (06f:147 - the „Grupė baigta“ card covered „Naujame lange ↗“; the test now folds the card,
    the card itself is a question in Pending asks). Not deployed to test yet (needs „į main“ first).
- 2026-12-06 v2.17 (Denis: kumitetechnology.com draw + tg-app.pl „pažiūrėk kaip pas juos, galima patogiau pamaketuot puslapį“;
  Deividas: „jeigu pats nuspręsi - į main“). Branch `claude/budo-ziurovai` → main. Budo spectators page (varzybos-gyvai.php, viewer only;
  the tatami screen `&ekranas=1` and the OBS bar `&juosta=1` unchanged):
  numbers on top (#gv-stats; JSON now has `people`, `clubs` and per category `count`, `tatami`), sticky tabs Dabar / Kategorijos / Rezultatai
  (sessionStorage `gv-tab-<id>`), Kategorijos = all groups by tatami with search, tatami chips, time, count, status and ☆;
  ⭐ Mano in localStorage `gv-my-<id>` (starred groups + people followed from „Rask save“, place shown when finished).
  Group window: full screen on a phone (#g=<id>, „back“ closes; ≥760 px a 1320 px window, ✕ / Esc), elimination = a tree with SVG lines,
  bout numbers, winner box, zoom −/+/fit (localStorage `gv-zoom`), podium 2-1-3, kata = score table, 🔗 share (navigator.share on touch, else clipboard).
  results.js: round matches carry their slot `i` and the round `slots` (the tree needs them; a summary saved before v2.17 shows the old columns
  until the secretary's device saves again). New CSS assets/varzybos-gyvai.css (viewer page only). 30 texts EN/RU (taika.tsv → build.py).
  New test 07zv-budo-ziurovai; 06l selector and 06d wait updated. Checked in a mock harness in the built-in browser (no PHP on this PC):
  8, 13 (byes), 16 (finished, bronze) and 3 people, kata, round robin, dark theme. Screenshots before/after at 375 and 1440 sent in chat.
  CI (runs 47596885089, 47658813820): first run 200 passed, 2 failed - 06d waited for a <p> in the group window (the tree has none; test fixed)
    and 06y:93 (known flaky on main; the fix is on branch `claude/ux-testai`); second run 202 of 202 passed. „Vaizdo palyginimas“ differs only on
    paskyra-tevai @768/@1440 (not touched; the new CSS loads only on the spectators page). On main dabc3e5; deployed to test (run 47661080919, 2nd try - the 1st had an FTP timeout): test shows v2.17, no db files. Live karateka.lt not touched.
- 2026-12-06 v2.18 (Denis, voice: a participant sees when and on which tatami the starts are, or a follow page - find by name, surname or
  club; every user type its own place without too much; Deividas: several participants at once for parents and coaches, think about accounts;
  „į main“ + report). varzybos-gyvai.php `&follow=[[name,club],...]` (max 40; names compared without case and Lithuanian letters) → per
  category: tatami, time, next bout (round, number, AKA/SHIRO, opponent), last 4 results (score from the person's side), kata score, place.
  ⭐ Mano = one card per person, most urgent first: „Dabar ant tatamio!“ / „Ruoškis - tavo kova kita!“ / „Kovų iki starto: N“ (from the
  tatami's next 6 bouts) / „Pradžia ~HH:MM“ / „✓ Visi startai baigti“; more than 2 people → groups fold, finished people one line at the end.
  Search: „☆ Sekti visus (N)“ for a club; „🔗 Siųsti sąrašą“ = a link (`#d=`) that adds the list on another phone. Hint under „Rask save“;
  one line under Valdymas → Budo → „🔗 Nuoroda žiūrovams“. Roles unchanged: secretariat link → Tvarkaraštis → „📋 Mano tatamis“;
  admin → Administracija. No accounts (recommendation in Pending asks). 23 texts EN/RU. 07zv extended (follow, follow all, list link on a
  2nd phone). Mock harness at 390 and 1440, no console errors. Report: claude.ai artifact „Karateka projekto būsena“ (same link), top redone.
  CI run 47677286286: 202 of 202 passed (07zv included); „Vaizdo palyginimas“ differs only on paskyra-tevai dark-open@2560
  (height 16 px, page not touched - same as v2.17). On main a510f00; deployed to test (run 47679522533): v2.18, no db files.
  Live karateka.lt not touched. Deividas asked mid-session for domain steps: docs/domenai.md (Budo subdomain, ltkf.lt as an extra domain).
## Open
- 07zu report-only items wait for decisions: touch targets 24-44 px (~90 components, mostly 40 px buttons), header height on phones (member 180 px, LTKF 187-248 px), 3 floating buttons in Valdymas on phones.
- C5 CSS cleanup: header.css done (v2.11), next app.css (one file per session). D4 same group on two tablets, D5 Budo live polish, D7 arena left hand UI, D8 pixel characters (PC + LibreSprite).
- Parent payments for Budo registration need a payment provider (later).

## Next
- After Deividas creates the domains (docs/domenai.md): D6 part 4 (ltkf.lt on its own domain) and the Budo subdomain (start page, deploy, FTP) - plan first.
- Apply the picked variants (A, B, C). Kumite Technology style (video replay + marking scores on the video) only after a pick: it needs a streaming server or phone-to-browser upload (costs, plan first).
- B8: confirm that Nustatymai is enough as the „Paskyra“ page. Then C4 design tokens (plan first) or D5 Budo live page.

