# Dojo game: design proposal (2026-12-01)

Status: **ink (Tušas) is built** (2026-12-15, `docs/dojo-progresija.md`), waiting for Deividas's votes on the characters. Below is the proposal as it was. When a style is picked, write it into `docs/decisions.md`
(it replaces the 2026-11 decision "pixel art from the side; the fox is the base").

## Why
- Today: the fox (Kitsunė) is real pixel art that can be recoloured; the other 22 characters are flat pictures cut from one sheet
  (no gear, no frames, another style). D7 fight model is partly done, D8 new art not started.
- The game needs a lot of art (characters, gear, pets, scenes, icons, motion). Drawing each piece by hand or with AI is slow and never matches.

## Proposal
- **Characters are drawn by code**: one skeleton (12 points), poses (kamae, zuki, geri, uke, hit, win) and a "skin" (the style).
  A character = one data row (colours, belt, gear, effects). All match, all move, sharp on a phone.
- The belt colour can be the child's **real belt in the club** (as the fox does now).
- **Generated pictures only for backgrounds and ideas**, never for characters. A script maps them to the palette.
- Prototype: `tools/zaidimo-stilius/variantai.html` + `stick.js` (open the html file in a browser) - the same skeleton in four styles:
  - **A Tušas (sumi-e)**: brush ink on rice paper; legendary: red ensō, gold kintsugi lines, ink splashes, 空 seal.
  - **B Gi linija** (recommended): clean line, white gi, coloured belt; legendary: black gi with gold trim, red hachimaki, nine fox tails (aura).
  - **C Popieriaus karpinys**: paper puppet with brass pins on kraft paper; legendary: indigo pattern paper, gold foil, origami crane.
  - **D Šešėlis su diržu**: silhouette at sunset, the belt is the only colour; legendary: gold rim, glowing eyes, punch trail.
- Recommendation: **B as the base + A effects** for legendary strikes and wins.
- Rarity: common (white gi, real belt, 1 accessory) · rare (coloured gi or hakama, 1 effect) · epic (pattern, aura, own win move) ·
  legendary (unique silhouette, aura with particles, A-style strike effects).

## Steps (one session each, plan first)
1. Deividas picks a style (or a mix), shows it to 2-3 club kids, sends 5-10 references with one line each.
2. Style sheet: palette (8 colours), line widths, proportions, 8 poses, 4 rarity levels - one page with "Gerai / Netinka" marks.
3. Three sample characters, large and moving (D8 rule) - wait for OK.
4. Screens: menu, Dojo, arena - 2-3 phone variants each (375 px), live pages; the pick goes to decisions.md.
5. Build: character renderer in the game (`assets/game-stick.js`), all 23 characters, gear and clothes as layers, pets, preview in Testavimas.
6. Backgrounds: Deividas makes 1-3 pictures a day with the fixed prompt (below); a script maps them to the palette.
7. D7 fight model, then open the game to members only with Deividas's and Denis's OK.

## Background prompt (style B)
```
Flat vector illustration, side-view 2D game background, 16:9, [SCENE].
Style: clean simple shapes, soft paper texture, gentle gradients, calm and bright, no outlines.
Use only this palette: #1F2A44 ink blue, #F4F2EE paper, #E6E2DA stone, #D9A441 gold, #C8372D vermilion, #6FB39B jade.
Leave the bottom quarter as an empty flat floor for the fighters.
No people, no characters, no animals, no text, no logos, no watermark.
```
For style A replace the second line with: "Style: sumi-e ink wash on rice paper, loose brush strokes, lots of empty space, single vermilion accent".
