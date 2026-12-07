# Where To Buy (Phase 2) — mockups

Saved on 4 December 2026 from the Claude Design canvas **"Charis Where To Buy — Phase 2 mockups"**:
https://claude.ai/artifact/5pELrfVUwzjDgxJoGQzDHd

This folder is a snapshot of that canvas, so the screens stay in the repo even if the canvas changes. Their new styles still need the owner's approval (`docs/DESIGN.md` §W6). The live canvas is the easiest way to view them: open it and press **Play** on a screen marked interactive to click through it. Requirements are in `docs/PRD.md` Part W, screen rules in `docs/DESIGN.md` Part W, and how it is built in `docs/ARCHITECTURE.md` Part W.

The shop names, addresses and phone numbers are the 11 on today's Where To Buy page, cleaned up. Two only have map codes for addresses, so they stay drafts and the page shows 9. **The products each shop stocks are examples** until admins tick the real ones.

## Screens

| File | Canvas page | Screen |
|---|---|---|
| `Main.dc.html` | Website | Desktop: town results in the About Us style top with the ringed photo, the site's Card and WhyCard shop cards, and the real header and footer (redrawn and approved by the owner, 6 December 2026) |
| `PhoneResults.dc.html` | Website | Phone (390 px): town results, photo first, cards one per row (redrawn and approved by the owner, 6 December 2026) |
| `States.dc.html` | Website | Town empty with state fallback, nothing found, place not recognised, loading, can't load |
| `AdminOutlets.dc.html` | Staff admin | Outlet list with status tabs (interactive) |
| `AdminForm.dc.html` | Staff admin | Edit outlet with live preview; publish blocked by a map-code address (interactive) |
| `AdminHistory.dc.html` | Staff admin | History tab and the Hide dialog (interactive) |
| `AdminTowns.dc.html` | Staff admin | Towns and outlet types (interactive) |
| `AdminPhone.dc.html` | Staff admin | Outlet list on a phone |
| `canvas.json` | — | Canvas layout: pages, positions, notes |

## Where the mockups are out of date

The admin and States mockups were drawn before the review of 4 December 2026; `Main` and `PhoneResults` were redrawn on 6 December 2026, are static pictures of town results, and show the "Usually stocks" line only as an example. The type-ahead, browse and empty states follow DESIGN §W2.2 to §W2.6. Where they differ from `docs/DESIGN.md` Part W or `docs/PRD.md` Part W, **those documents win**. Known differences:

| Mockup | Shows | Build instead |
|---|---|---|
| `Main` | Cards spread across each row (`space-around`), so a short last row sits in the middle | Cards start at the left under the heading, and a single card or a short last row sits at the left (owner, 6 December 2026: "this should not be in the middle if it has just one supermarket"; DESIGN §W2.5) |
| `Main`, `PhoneResults` | Card address and stocks text in `#9A9A9A` | `--text-body` (`#696666`) for contrast, as `docs/DESIGN.md` §4 Cards says |
| `Main`, `PhoneResults` | Search field and Search on one row, "or choose a town" as an inline label below | The search card's fields as built in Phase 2 (DESIGN §W2.1): the field on its own row, then the labelled town list and Search |
| `Main`, `PhoneResults` | Chips read "All (9)" and "Supermarket (6)" | "All" and "Supermarket 6", with a tick on the chosen chip (DESIGN §W2.4) |
| `States` | "We couldn't find 'Ikejja'. Check the spelling…" | "We don't have shops for '…' yet." with chips, Contact us and Become a distributor (DESIGN §W2.6) |
| `AdminForm`, `AdminHistory` | No Delete draft, no Publish on website for a hidden outlet, no Remove link | All three, as in DESIGN §W3.2 |
| — | Phase 1 Close dialog has no shop choice | DESIGN §W3.4a |
| `AdminForm` | Map-code check only at the start of the address, only on publish; distributor link "fills in empty fields from their profile" | Any map code anywhere is refused, on publish and on saving a published outlet; linking fills the business name only (ARCHITECTURE §W3, §W4.1) |
| `AdminHistory` | Hide reason "Other (explain in the note)" with no text field | "Other" shows a required text field (DESIGN §W3.2, AC-26.2) |
| `AdminOutlets`, `AdminPhone` | "Missing: … phone" on drafts; "Last changed" without the person | Missing lists only publish blockers; last change shows date and person (DESIGN §W3.1, AC-24.2) |
| — | No phone versions of the form, history, hide dialog, towns, suggestions or empty states | Build from the phone rules in DESIGN §W2.7 and §W3 |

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
| `/_blob/077c855faafdee6fd49ce96bbfcd7071` | `ladywithababy.jpg` (from the website's `LadyWithABaby.png`) |

The images are resized copies of the website's `src/assets/*.png`.
