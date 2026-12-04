# Where To Buy (Phase 2) — mockups

Saved on 4 December 2026 from the Claude Design canvas **"Charis Where To Buy — Phase 2 mockups"**:
https://claude.ai/artifact/5pELrfVUwzjDgxJoGQzDHd

This folder is a snapshot of that canvas, so the agreed screens stay in the repo even if the canvas changes. The live canvas is the easiest way to view them: open it and press **Play** on a screen marked interactive to click through it. Requirements are in `../PRD.md`, screen rules in `../DESIGN.md`, and how it is built in `../ARCHITECTURE.md`.

The shop names, addresses and phone numbers are the 11 on today's Where To Buy page, cleaned up. Two only have map codes for addresses, so they stay drafts and the page shows 9. **The products each shop stocks are examples** until admins tick the real ones.

## Screens

| File | Canvas page | Screen |
|---|---|---|
| `Main.dc.html` | Website | Desktop: browse, type-ahead, results, type and product filters (interactive) |
| `PhoneResults.dc.html` | Website | Phone (390 px): town results |
| `States.dc.html` | Website | Town empty with state fallback, nothing found, place not recognised, loading, can't load |
| `AdminOutlets.dc.html` | Staff admin | Outlet list with status tabs (interactive) |
| `AdminForm.dc.html` | Staff admin | Edit outlet with live preview; publish blocked by a map-code address (interactive) |
| `AdminHistory.dc.html` | Staff admin | History tab and the Hide dialog (interactive) |
| `AdminTowns.dc.html` | Staff admin | Towns and outlet types (interactive) |
| `AdminPhone.dc.html` | Staff admin | Outlet list on a phone |
| `canvas.json` | — | Canvas layout: pages, positions, notes |

## Files and images

- The `.dc.html` files are Claude Design components. They render inside the Design canvas, not as plain web pages. Use them as the design reference with `docs/DESIGN.md`; none of their code is copied into the apps or the website.
- Images in the files point to the canvas's uploads (`/_blob/...`). The same images are in `assets/`:

| In the files | File in `assets/` |
|---|---|
| `/_blob/645188515c320cccaf58dedd588ce69b` | `charis-logo.png` (from the website's `CharisLogo.svg`) |
| `/_blob/a99dc28ae2889eda01113cc88aa39773` | `where1.webp` |
| `/_blob/491e378aa13e476cc3b70980080d75c4` | `where2.webp` |
| `/_blob/baab9b4ec42572f184663e81977ec718` | `where3.webp` |
| `/_blob/4aab85fe48dee6f74dbadcd48ddeedcd` | `oats1.webp` |
| `/_blob/9fced928451a4d98326881b15ae8bf4e` | `syrup1.webp` |
| `/_blob/18a139980ed1436382eaedf1a6779b81` | `multigrain1.webp` |
| `/_blob/74ac4fb1c0207c1d190036c5d04c50e1` | `wholemeal1.webp` |
| `/_blob/aca00c2761d4027aa7bb9b6a4eab4129` | `datesseed.webp` |

The images are resized copies of the website's `src/assets/*.png`.
