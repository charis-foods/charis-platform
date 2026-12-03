# Where To Buy (Phase 2): Screen Design

**Draft v2** | 3 December 2026 (v2: product filter in, no listing permission needed, every admin manages outlets; v3: no map positions)
**Read with:** `docs/phase-2/PRD.md` (requirements), `docs/DESIGN.md` (verified fonts, colours, components: use only those values)

This describes each screen for Phase 2: the public Where To Buy page on `foodsfromcharis.com`, and the new Outlets section in the staff admin. Clickable mockups: https://claude.ai/artifact/5pELrfVUwzjDgxJoGQzDHd (two pages: Website and Staff admin). A snapshot can go in `docs/mockups/where-to-buy/` when building starts.

---

## 1. What to keep from the current page

The current `/where` page (`WhereTo.jsx`, `Distributor.jsx`) sets the look. Keep:

- The cream hero (`--charis-cream-soft`) with the large Nunito 700 title "Where To Buy" in `--text-navy`, and the three hero images (`Where1/2/3.png`) on desktop.
- The listing card idea: Charis logo on the left on desktop, name in Nunito 700, description in `--text-body`, and the 30px yellow-tint **icon chips** for location and phone (`TiLocation`, `BsFillTelephoneFill`).
- The site header and footer unchanged.

Change:

| Today | Phase 2 |
|---|---|
| Hero is `100vh` tall, so the list is below the fold | Hero is content height (about 420px desktop) with the **search card** sitting on it, so search is the first thing seen |
| Cards are full-width with 70px padding, one per row | Two cards per row on desktop (one on tablet and mobile), 24–32px padding, `--radius-xl` corners, `--shadow-soft` |
| Card name 30px | 24px (h3), so long names and branch labels fit |
| Phone and address are plain text | Phone is a `tel:` link; WhatsApp and Get directions are buttons |
| "-" for missing phone | Row left out |
| Clickable `div`s, no focus | Real links and buttons, visible focus (DESIGN.md §6) |

---

## 2. Public page: `foodsfromcharis.com/where`

### 2.1 Layout (desktop, ≥1025px)

```
┌──────────────────────────── site header ─────────────────────────────┐
│                                                                       │
│                 Where To Buy                       (cream hero)       │
│     Find a supermarket, store or distributor near you                 │
│                                                                       │
│   ┌─────────────────────── search card (white) ───────────────────┐   │
│   │ Town, city or state                                           │   │
│   │ ┌───────────────────────────────────────────┐ ┌────────────┐  │   │
│   │ │ 📍 e.g. Port Harcourt, Lagos, Abuja        │ │  Search  ● │  │   │
│   │ └───────────────────────────────────────────┘ └────────────┘  │   │
│   │ or choose a state  [ Select state ▾ ]                         │   │
│   └───────────────────────────────────────────────────────────────┘   │
│   (hero images sit behind/below the card edges on desktop only)       │
├───────────────────────────────────────────────────────────────────────┤
│  11 shops in Port Harcourt, Rivers                  Change place      │
│  [All 11] [Supermarket 8] [Grocery store 2] [Open market 1]           │
│                                                                       │
│  ┌──────────── card ───────────┐   ┌──────────── card ───────────┐    │
│  └─────────────────────────────┘   └─────────────────────────────┘    │
│  ...                                                                  │
│                                                                       │
│  Can't find a shop near you?  Contact us · Become a distributor       │
├──────────────────────────── site footer ─────────────────────────────┤
```

- Content width: the site's `10%` side padding, max 1200px.
- Search card: white, `--radius-xl`, `--shadow-card`, 32px padding, max width 760px, centred, overlapping the bottom of the hero by about 60px.
- Field: label above ("Town, city or state", Nunito 600 16px); input with `1px solid --charis-gold-line` (the site's outlined search style), `--radius-md`, 16px padding, location icon on the left, 18px text.
- Search button: the site's **pill CTA** (brown pill, 48px yellow circle with a search icon, white Nunito 700 text). On mobile, it drops below the field at full width.
- "or choose a state": a native `<select>` styled as a field, listing only states that have outlets, with counts ("Rivers (11)").

### 2.2 Type-ahead suggestions

- Opens under the field after 2 characters. White panel, `--radius-md`, `--shadow-menu`, max 6 rows.
- Each row: place name in Nunito 600, state in `--text-body`, outlet count right-aligned ("Port Harcourt · Rivers · 11 shops"). States show as "Rivers State · 11 shops".
- Matched letters in bold. Arrow keys move, Enter chooses, Escape closes. The highlighted row has a `--charis-cream` background.
- If nothing matches: one row "No places match 'Ikejja'. Check the spelling or choose a state."

### 2.3 Before searching (browse chips)

Below the search card: "Places with Charis stockists" and a wrap of chips, one per town with outlets, e.g. `Port Harcourt (11)`. Chip: white, `1px solid --border`, `--radius-pill`, 10px 18px padding, Nunito 600 16px; hover and focus border `--charis-brown`. Tapping a chip runs that search.

### 2.4 Results header and filters

- Heading (h2, Nunito 700 30px; 24px on mobile): "11 shops in Port Harcourt, Rivers". Cards are ordered by area, then name. For a state: "15 shops in Rivers State", then results grouped under town sub-headings (h3) in alphabetical order.
- "Change place" link scrolls back to the search field and focuses it.
- **Type chips:** same chip style; the selected chip is brown with white text and a tick icon (so selection isn't shown by colour alone). Counts in each chip. "All" first.
- **Product filter (FR-23):** a second row labelled "Stocks", chips per product.
- Filter changes update the list in place and the count in the heading, and are announced to screen readers ("Showing 8 supermarkets").

### 2.5 Outlet card

```
┌──────────────────────────────────────────────────────────────┐
│  [logo]   Wide Choice Supermarket                [Supermarket]│
│           Ada-George Road branch                              │
│           General store                                       │
│                                                               │
│           (📍) Plot 170, Ada-George Road, Rumuochita,         │
│                Port Harcourt, Rivers                          │
│           (📞) 0806 917 5834                                  │
│           Usually stocks: Oats Cereal Mix · Date Fruit Syrup  │
│                                                               │
│           [ Get directions ↗ ]  [ WhatsApp ]                  │
└──────────────────────────────────────────────────────────────┘
```

| Part | Style |
|---|---|
| Card | White, `--radius-xl`, `--shadow-soft`, 28px padding (20px mobile). Hover as site cards (DESIGN.md §3) on desktop only |
| Logo | Charis logo 72px wide, desktop only (hidden ≤649px as today). **Proposed later:** the shop's own logo |
| Name | Nunito 700 24px, `--text-strong` |
| Branch label | Nunito 600 16px, `--text-strong` |
| Type badge | Top right (below name on mobile): `--charis-cream` background, `--charis-brown` text, Nunito 600 14px, `--radius-pill`. "Charis distributor" uses `--charis-yellow` background with `--text-strong` text |
| Description | 16px `--text-body` (not the site's `#9A9A9A`) |
| Info rows | Existing icon chip (30px, `--charis-yellow-tint`) + 16px `--text-body` text. Address wraps; town and state on the last line |
| Phone | `tel:+234…` link, shown as `0806 917 5834`, underlined on hover/focus |
| Usually stocks | 14px `--text-body`, product names separated by " · " |
| Get directions | Outlined button: `1px solid --charis-brown`, `--radius-md`, Nunito 600 16px, opens maps searched by the shop's name and address in a new tab, external-link icon, accessible name "Get directions to Wide Choice Supermarket, Ada-George Road (opens in new tab)" |
| WhatsApp | Same outlined style, WhatsApp icon (react-icons `BsWhatsapp`), only when a number exists |

Buttons are at least 44px high. On mobile both buttons sit side by side at half width each, or stack if the screen is narrower than 340px.

### 2.6 States

| State | What shows |
|---|---|
| Loading | Heading placeholder + 4 grey placeholder cards (`--surface-alt`, gentle pulse; no pulse if the visitor prefers reduced motion) |
| Town empty, state has outlets | Cream notice panel (`--charis-cream`, `--radius-lg`): "No shops in **Ikeja** yet. Here are 4 in Lagos State." then the state's results |
| Nothing in town or state | Cream panel with location icon: "We don't have stockists in **Kano** yet." + pill CTA **Contact us** + outlined **Become a distributor** |
| Place not recognised | "We couldn't find 'Ikejja'. Check the spelling, or choose a state." + the browse chips |
| Can't load | "We couldn't load shops right now." + **Try again** button + Contact link. Rest of the page still works |

### 2.7 Mobile (≤649px, must pass at 375px)

- Hero: title 44px, subtitle 18px, hero images hidden (as today), 24px side padding.
- Search card: full width minus 16px each side, 20px padding, Search button full width below the field.
- After a search, the page scrolls to the results heading.
- Filter chips scroll sideways in one row inside their own strip (the page itself never scrolls sideways), with a fade on the right edge to show there's more.
- Cards one per row, logo hidden, type badge under the name.

### 2.8 Address and page title

- `/where` → browse view. `/where?town=port-harcourt` → town results. `/where?state=rivers` → state results. Filters add `&type=supermarket`.
- Page title updates: "Where to buy Charis in Port Harcourt | Charis Foods".

---

## 3. Staff admin: Outlets section

Uses the admin look from the Phase 1 mockups: yellow "CHARIS STAFF AREA" strip, brown bar, grey work surface with white panels, dense tables, Nunito throughout. Add **Outlets** to the side nav (after Distributors), with sub-items **All outlets**, **Towns** and **Outlet types**. Every admin account sees the whole section.

### 3.1 Outlet list (`/outlets`)

```
Outlets                                                [ + Add outlet ]
Published 11 · Draft 2 · Hidden 1

[Search name, phone, address…]  [Status ▾] [State ▾] [Town ▾] [Type ▾]

┌──────────────────────────┬──────────────┬───────────────┬───────────┬──────────────────┐
│ Name / branch            │ Type         │ Town, state   │ Status    │ Last change      │
├──────────────────────────┼──────────────┼───────────────┼───────────┼──────────────────┤
│ Wide Choice Supermarket  │ Supermarket  │ Port Harcourt │ ● Published│ 2 Dec · Ada O.  │
│ Ada-George Road          │              │ Rivers        │  View ↗   │                  │
│ Maryland Supermarket     │ Supermarket  │ Port Harcourt │ ○ Draft    │ 3 Dec · system  │
│  ⚠ Missing: phone        │              │ Rivers        │           │                  │
└──────────────────────────┴──────────────┴───────────────┴───────────┴──────────────────┘
```

- Status badges, text plus colour: **Published** (green `--success` text on pale green), **Draft** (`--text-body` on `--surface-alt`), **Hidden** (`--charis-brown` on `--charis-cream`, eye-off icon).
- A draft that can't be published yet shows "⚠ Missing: …" under the name.
- Whole row opens the outlet; "View ↗" opens the public result for that town.
- Phone (≤649px): rows become stacked cards with the same fields; filters collapse behind a **Filters** button.

### 3.2 Add / edit outlet (`/outlets/new`, `/outlets/:id`)

Two columns on desktop: **form** (left, about 60%) and **live preview** of the public card (right, sticky). On phone, the preview is a "Preview" button that opens it.

Form sections, each a white panel with an h3:

1. **Business** — Business name, Branch label, Outlet type, Short description (character counter, 120 max).
2. **Location** — State (select), Town (searchable select of that state's towns, with "+ Add new town" opening a small inline form), Area / neighbourhood, Street address (help text: "Full address as you'd give it to a driver. Directions use this, so avoid map codes like RXF5+FVR.").
3. **Contact** — Phone, WhatsApp ("Same as phone" checkbox), Email, Website or social link. Phone help text: "Shop's number, e.g. 0806 917 5834".
4. **Products this shop usually sells** (FR-23) — checkboxes of public Charis products, with product photo thumbnails.
5. **Charis distributor link** — "Linked distributor account (optional)": search by name or dealer reference; on choosing, a "Copy details from this distributor" button fills empty fields only, then shows "Check these details before publishing."
6. **Notes** — Internal note field, labelled **"Internal note (staff only, never shown on the website)"** with a lock icon.

Footer bar (sticky at the bottom of the form): **Save draft** (outlined), **Save and publish** (pill CTA). For a published outlet: **Save changes** (pill) and **Hide from website** (text button, opens a dialog asking for a reason from a list plus "Other" with text).

- Duplicate warning (AC-25.3): yellow-tint panel above the footer: "There's already a 'Wide Choice Supermarket' in Port Harcourt. Add a branch label, or confirm this is a different business." with a link to the other outlet.
- Publish blocked: list the missing items at the top of the form, each linking to its field.
- Stale edit (AC-25.6): dialog "Ada O. changed this outlet at 14:02. Reload to see their changes." with **Reload** (your typed changes are listed so they aren't lost silently).
- Errors under each field in `--error`, labels above every field, visible focus (DESIGN.md §4 Form fields).

### 3.3 History (on `/outlets/:id`)

A **History** tab beside **Details**, using the shared `Timeline` component from Phase 1: each entry shows what happened, field changes as "Phone: 0806 917 5834 → 0803 …", reason for hiding, staff name and time (Lagos time).

### 3.4 Towns (`/outlets/towns`)

- Table grouped by state: Town, Other names (as small chips), Published outlets count, Active.
- **Add town** opens a side panel: State, Town name, Other names (type and press Enter to add each), Active.
- Making a town inactive while it has published outlets shows: "Port Harcourt has 11 published outlets. Move or hide them first." with a link to that filtered list.

### 3.5 Outlet types (`/outlets/types`, any admin)

Simple list with drag-to-reorder (plus Move up / Move down buttons for keyboard users), Rename, and Retire. Retired types show greyed with "Retired" text.

---

## 4. Accessibility checklist for this phase

- Search field has a visible label, and suggestions follow the combobox pattern (`role="combobox"`, `aria-expanded`, `aria-activedescendant`).
- Result count changes are announced (`aria-live="polite"`).
- Every card's links say which shop they are for.
- Chips are buttons with `aria-pressed`.
- Contrast: no white text on yellow; body text at least `--text-body`.
- Reduced motion respected for placeholders and card hover.

## 5. Mockups to produce

Desktop and 375px phone versions of:

1. Where To Buy: browse (before search)
2. Type-ahead open
3. Town results with filters
4. State results grouped by town
5. Town empty with state fallback, and nothing found
6. Admin: outlet list
7. Admin: add/edit outlet with preview
8. Admin: hide dialog and history
9. Admin: towns
