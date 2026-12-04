# Where To Buy (Phase 2) — mockups

Saved on 4 December 2026 from the Claude Design canvas **"Charis Where To Buy — Phase 2 mockups"**:
https://claude.ai/artifact/5pELrfVUwzjDgxJoGQzDHd

This folder is a snapshot of that canvas, so the screens stay in the repo even if the canvas changes. Their new styles still need the owner's approval (`../DESIGN.md` §6). The live canvas is the easiest way to view them: open it and press **Play** on a screen marked interactive to click through it. Requirements are in `../PRD.md`, screen rules in `../DESIGN.md`, and how it is built in `../ARCHITECTURE.md`.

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

## Where the mockups are out of date

The mockups were drawn before the review of 4 December 2026. Where they differ from `../DESIGN.md` or `../PRD.md`, **those documents win**. Known differences:

| Mockup | Shows | Build instead |
|---|---|---|
| `PhoneResults` | Product chips in one row, cut off (`overflow-x: hidden`), only one product shown | Type and product chips wrap onto more lines; every product chip visible (DESIGN §2.7, AC-21.8) |
| `PhoneResults` | Phone link and Change place under 44px tall; Get directions opens in the same tab | 44px or taller; directions open in a new tab (AC-21.7, AC-21.8) |
| `Main` | Suggestions are buttons inside `role="option"`, no arrow, Enter or Escape keys; Search with no match does nothing | The combobox in DESIGN §2.2 and §4; Search with no match shows "We don't have shops for '…' yet." (DESIGN §2.6) |
| `Main` | Empty suggestion row says "Check the spelling"; no shop names among suggestions | "No suggestions for '…'. Press Search to see where Charis is sold."; up to 3 matching shops listed (DESIGN §2.2) |
| `States` | "We couldn't find 'Ikejja'. Check the spelling…" | "We don't have shops for '…' yet." with chips, Contact us and Become a distributor (DESIGN §2.6) |
| `Main`, `PhoneResults` | No email or website on cards | Email and website rows when entered (DESIGN §2.5) |
| `Main` | Nextime's address "GRA Phase 3" | "GRA Phase 111", as on today's page (ARCHITECTURE §3.2) |
| `AdminForm`, `AdminHistory` | No Delete draft, no Publish on website for a hidden outlet, no Remove link | All three, as in DESIGN §3.2 |
| — | Phase 1 Close dialog has no shop choice | DESIGN §3.4a |
| `Main`, `PhoneResults` | "Usually stocks:" line always shown; no WhatsApp button | Line left out when no products are ticked; WhatsApp button when a number exists (DESIGN §2.5) |
| `Main` | `/where?town=…` addresses | `/where?state=…&town=…` (DESIGN §2.8) |
| `AdminForm` | Map-code check only at the start of the address, only on publish; distributor link "fills in empty fields from their profile" | Any map code anywhere is refused, on publish and on saving a published outlet; linking fills the business name only (ARCHITECTURE §3, §4.1) |
| `AdminHistory` | Hide reason "Other (explain in the note)" with no text field | "Other" shows a required text field (DESIGN §3.2, AC-26.2) |
| `AdminOutlets`, `AdminPhone` | "Missing: … phone" on drafts; "Last changed" without the person | Missing lists only publish blockers; last change shows date and person (DESIGN §3.1, AC-24.2) |
| — | No phone versions of the form, history, hide dialog, towns, suggestions or empty states | Build from the phone rules in DESIGN §2.7 and §3 |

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
