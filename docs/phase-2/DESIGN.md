# Where To Buy (Phase 2): Screen Design

**Draft v8** | 6 December 2026 (v8: result cards start at the left, owner, 6 December 2026: "this should not be in the middle if it has just one supermarket"; v7: the page top in the About Us style with the ringed LadyWithABaby photo, shop cards in the site's Card and WhyCard look, more space, and only the photo and the cards' pin circles moving, owner, 6 December 2026; v6: a place with no shops reads "We don't have shops in Kano State yet.", owner, 6 December 2026; v5: the outlet card shows no phone, WhatsApp, email or website, and the admin's Contact section says it is for staff only, owner, 6 December 2026; v2: product filter in, no listing permission needed, every admin manages outlets; v3: no map positions; v4: the five-reviewer review of PR #21 and the owner's decisions of 4 December 2026: chips wrap on phones, no copying from distributor profiles, one not-found wording, phone rules for every screen, new styles listed for approval in §6)
**Read with:** `docs/phase-2/PRD.md` (requirements), `docs/DESIGN.md` (verified fonts, colours, components: use only those values)

This describes each screen for Phase 2: the public Where To Buy page on `foodsfromcharis.com`, and the new Outlets section in the staff admin. Clickable mockups: https://claude.ai/artifact/5pELrfVUwzjDgxJoGQzDHd (two pages: Website and Staff admin). A snapshot is saved in `docs/phase-2/mockups/`.

---

## 1. What to keep from the current page

The current `/where` page (`WhereTo.jsx`, `Distributor.jsx`) sets the look. Keep:

- The About Us style page top (owner, 6 December 2026: "i dont like this headers with the images on where to buy and distributor etc.. it should look like about us.. with the scrolling effects and all.."; approved mockup https://claude.ai/artifact/5pELrfVUwzjDgxJoGQzDHd): the title, the lead line and the search card on the left, and the `LadyWithABaby.jpg` (a smaller copy of the site's `LadyWithABaby.png`) photo in the yellow-ringed circle on the right. No cream band and no corner product pictures.
- The shop card in the site's own Card and WhyCard look (§2.5; owner, 6 December 2026: "use the font and style on home, about us, products and not just make up our own").
- The site header and footer unchanged.

Change:

| Today | Phase 2 |
|---|---|
| Hero is `100vh` tall, so the list is below the fold | The About Us style top (§2.1): title, lead line and the **search card** on the left, the ringed photo on the right, so search is the first thing seen (owner, 6 December 2026) |
| Cards are full-width with 70px padding, one per row | Cards 360px wide in the site's Card and WhyCard look, wrapping (three per row at 1440px, one on phones), `--radius-xl` corners, `--shadow-card` (§2.5; owner, 6 December 2026) |
| Card name 30px | 24px (h3), so long names and branch labels fit |
| Phone and address are plain text | No phone or other contact details on the card (owner, 6 December 2026); Get directions is a button |
| "-" for missing phone | Row left out |
| Clickable `div`s, no focus | Real links and buttons, visible focus (DESIGN.md §6) |

---

## 2. Public page: `foodsfromcharis.com/where`

### 2.1 Layout (desktop, ≥1025px)

```
┌──────────────────────────── site header ─────────────────────────────┐
│                                                                       │
│  Where To Buy             (title, lead and search on the left;        │
│  Find a supermarket, store…  ringed photo on the right)   ( photo )   │
│                                                                       │
│   ┌─────────────────────── search card (white) ───────────────────┐   │
│   │ Town, city or state          or choose a town                 │   │
│   │ ┌──────────────────────────┐ ┌───────────────┐ ┌──────────┐   │   │
│   │ │ 📍 e.g. Port Harcourt or…  │ │ All towns   ▾ │ │ Search ● │   │   │
│   │ └──────────────────────────┘ └───────────────┘ └──────────┘   │   │
│   └───────────────────────────────────────────────────────────────┘   │
│   (title, lead and search on the left; ringed photo on the right)     │
├───────────────────────────────────────────────────────────────────────┤
│  9 shops that sell Charis Foods (or: 9 shops in Port Harcourt, Rivers │
│                              with "Show all shops")                   │
│  [All 9] [Supermarket 6] [Grocery store 2] [Other 1]                   │
│                                                                       │
│  ┌──────────── card ───────────┐   ┌──────────── card ───────────┐    │
│  └─────────────────────────────┘   └─────────────────────────────┘    │
│  ...                                                                  │
│                                                                       │
│  Can't find a shop near you?  Contact us · Become a distributor       │
├──────────────────────────── site footer ─────────────────────────────┤
```

- Content width: max 1208px with 24px side padding, so three 360px cards and their 40px gaps share a row on desktop (owner, 6 December 2026: "Three per row"); 16px side padding on phones.
- The search field takes at most 60 characters. Pressing Search with it empty keeps the shopper there and says under the field "Type a town, state or shop name."; with one letter it says "Type at least 2 letters." A refused search (`invalid_fields` on `q`) shows that field message, never the can't-load panel.
- Page top (owner, 6 December 2026: "it should look like about us" and "we should have an image like the others in phase 4"): no cream band and no product pictures. Title "Where To Buy" in Nunito 900 64px and the 18px `--text-body` lead line "Find a supermarket, store or distributor near you that sells Charis Foods.", with the search card under them. On the right, `LadyWithABaby.jpg` (a smaller copy of the site's `LadyWithABaby.png`) in a 420px circle with a 22px `--charis-yellow` ring, 56px from the text. The photo fades in from the right; the title, lead line, search card and filter buttons never move (owner, 6 December 2026: "do not scroll where to buy its a lot", "dont scroll this"). Reduced motion turns all movement off.
- Search card: white, 28px radius, `--shadow-card`, 24px padding, max width 820px, left-aligned under the lead line, with 200px below it before the results (owner, 6 December 2026). The search field takes a row of its own, with the town list and Search under it; on phones they stack.
- Tablet (650px to 1024px): the page top stacks, with the photo first, centred, in a 340px ring, then the title, the lead line and the search card. Cards wrap to what fits (chosen in the build, PR #49, 6 December 2026), starting at the left (owner, 6 December 2026: "this should not be in the middle if it has just one supermarket").
- Field: label above ("Town, city or state", Nunito 600 16px); input with `1px solid --charis-gold-line` (the site's outlined search style), `--radius-md`, 16px padding, location icon on the left, 18px text.
- Search button: the site's **pill CTA** (brown pill, 48px yellow circle with a search icon, white Nunito 700 text). On mobile, it drops below the field at full width.
- "or choose a town" (Decision, owner, 5 December 2026: "why not a dropdown of towns"): a native `<select>` styled as a field. First "All towns", then one group per state with outlets ("Rivers State"), holding "All of Rivers (9)" and each town with outlets and its count ("Port Harcourt (9)"). It shows the place being viewed; for a neighbourhood, a shop name or a place not in the list it shows that search as a greyed first entry ("Trans Amadi", "Shops named 'Kitchen World'"). Choosing "All towns" always shows every shop again.
- Choosing a suggestion puts its name in the field ("Port Harcourt"), so the field never keeps half-typed letters. Choosing from the town list, opening a shared address, or going Back or Forward puts that place in the field; "All towns" and "Show all shops" clear it. While the shopper is typing, a search reply (first load, a filter, Try again) never changes the field.

### 2.2 Type-ahead suggestions

- Opens under the field after 2 characters, filled from `outlet_places(q)`. Suggestions match the start of a town, other name or state, and Search falls back to the same rule, so whatever is suggested is also found by pressing Search. A reply for older text is ignored, so fast typing or Back never shows stale suggestions or results. White panel, `--radius-md`, `--shadow-menu`, max 6 rows.
- Combobox pattern: the field has `role="combobox"`, `aria-expanded` and `aria-activedescendant`; each row is a `role="option"` with no button inside it.
- Each row: place name in Nunito 600, state in `--text-body`, outlet count right-aligned ("Port Harcourt · Rivers · 9 shops"). States show as "Rivers State · 9 shops". Up to 3 matching shops follow the places, as "Kitchen World · Abuloma, Port Harcourt"; choosing one opens the name search. When more than 6 rows match, the rows are shared out in turn between towns, states, neighbourhoods (up to 3) and shops (up to 3), so each kind that matches keeps at least one row; they still show in that order.
- Matched letters in bold. Arrow keys move, Enter chooses, Escape closes. The highlighted row has a `--charis-cream` background.
- If nothing matches: one row "No suggestions for 'Xyzville'. Press Search to see where Charis is sold." It is true for an unknown place and for a real town with no shops yet. The page never tells a shopper they misspelled a place. Pressing Search then shows the right state from §2.6.

### 2.3 Before searching (all shops)

(Decision, owner, 5 December 2026, replacing the browse chips.) The page opens with every published shop, headed "9 shops that sell Charis Foods" (wording "Charis Foods": owner, 5 December 2026), grouped under town sub-headings, with the type and product filters. The search field and the town list narrow it down, so nobody lands on an empty page. If no shop is published at all, it says "Shops appear here as Charis adds them." If the town list cannot load, a line under the search card says "We couldn't load the towns right now." with Try again and Contact us; the shops still show.

Chip style (for the type and product filters, and the town chips in the not-found and "Did you mean" states): white, `1px solid --border`, `--radius-pill`, 10px 18px padding, Nunito 600 16px; hover and focus border `--charis-brown`.

### 2.4 Results header and filters

- Heading (h2, Nunito 700 40px; 30px on mobile; owner, 6 December 2026): "9 shops in Port Harcourt, Rivers". Cards are ordered by area, then name. For a state: "9 shops in Rivers State", then results grouped under town sub-headings (h3) in alphabetical order.
- Neighbourhood search: "3 shops in Trans Amadi", grouped under town sub-headings when the area is in more than one town. Suggestions list matching areas as "Trans Amadi · 3 shops".
- Shop-name search: "1 shop named 'Kitchen World'" (or "3 shops named 'Wide Choice'"), grouped under town sub-headings when they are in more than one town.
- "Show all shops" (beside any place heading) goes back to every shop and clears the field.
- **Type chips:** same chip style; the selected chip is brown with white text and a tick icon (so selection isn't shown by colour alone). Counts in each chip. "All" first.
- **Product filter (FR-23):** a second row labelled "Stocks", one chip per product that is switched on and usually stocked by at least one shop in the results. Switched-off products never get a chip or a count.
- Filter changes update the list in place and the count in the heading, and are announced to screen readers ("Showing 8 supermarkets").

### 2.5 Outlet card

Shop cards use the site's Card and WhyCard look (owner, 6 December 2026: "use the font and style on home, about us, products and not just make up our own"). On desktop and tablet the cards start at the left edge of the results, under the heading, and wrap from there, so a single card, or a last row of one or two, sits at the left (owner, 6 December 2026: "this should not be in the middle if it has just one supermarket"); the loading placeholders do the same. Rows are 200px apart (140px on phones) and columns 40px apart (owner, 6 December 2026: "more space after each card row", "little more space"). Cards stay still; each card's yellow pin circle zooms in (grows from 60% and fades in), like the numbered step circles on the new distributor pages (owner, 6 December 2026: "the cards should not scroll they should just do the same effect done in phase 4").

```
┌──────────────────────────────┐
│             (📍)             │
│   Wide Choice Supermarket    │
│        [Supermarket]         │
│       Ada-George Road        │
│        General store         │
│  Plot 170, Ada-George Road,  │
│ Rumuochita, Port Harcourt,   │
│           Rivers             │
│ Usually stocks: Oats Cereal  │
│   Mix · Date Fruit Syrup     │
│                              │
│    [(➤) Get directions ]     │
└──────────────────────────────┘
```

| Part | Style |
|---|---|
| Card | White, 360px wide (330px on phones), at least 440px tall on desktop, `--radius-xl`, 1px white border, `--shadow-card`, 40px 28px 32px padding, everything centred |
| Pin circle | 80px `--charis-yellow` circle with the `TiLocation` pin in `--text-strong`; the only part of the card that moves (`zoom-in`) |
| Name | Nunito 600 24px, `--text-strong` |
| Branch label | Nunito 600 16px, `--text-strong` |
| Type badge | Under the name: `--charis-cream` background, `--charis-brown` text, Nunito 600 14px, `--radius-md`. "Charis distributor" uses `--charis-yellow` background with `--text-strong` text |
| Description and address | 16px `--text-body` (not the site's `#9A9A9A`, for contrast). Address, area, town and state in one line that wraps |
| Contact details | None. The card never shows a phone, WhatsApp, email or website, even when staff have saved them (**Decision**, owner, 6 December 2026: "in Where To Buy page we should not put the phone numbers of the supermarkets.. I don't think they would want there numbers out", then "All contact details") |
| Usually stocks | 14px `--text-body`, product names separated by " · ", only products currently switched on. Left out entirely when none are ticked or all ticked ones are off |
| Get directions | The site's `about__button` pill: `--charis-brown`, 40px radius, a `--charis-yellow` circle with a navigation icon, white Nunito 600 16px text. Opens maps in a new tab, searched by the shop's name and address joined and encoded with `encodeURIComponent` (names contain "&"), accessible name "Get directions to Wide Choice Supermarket, Ada-George Road (opens in new tab)" |

The button is at least 44px high.

### 2.6 States

| State | What shows |
|---|---|
| Loading | Heading placeholder + 4 grey placeholder cards (`--surface-alt`, gentle pulse; no pulse if the visitor prefers reduced motion) |
| Town empty, state has outlets | Cream notice panel (`--charis-cream`, `--radius-lg`): "No shops in **Ikeja** yet. Here are 4 in Lagos State." then the state's results |
| Nothing in town or state | Cream panel with location icon: "We don't have shops in **Kano State** yet." (a town or neighbourhood is named the same way; owner, 6 December 2026) + pill CTA **Contact us** + outlined **Become a distributor** (Phase 4 FR-42 sends it, and the footer note's, to the website's `/distributors`) |
| Place not recognised (no town, state or shop name matches after pressing Search) | Cream panel: "We don't have shops for '**Xyzville**' yet." and "Choose a town below, or contact us." + chips for the towns that have shops + **Contact us** + **Become a distributor**. Never "check the spelling" |
| The start of what was typed matches several places with shops ("Ka": Kano, Kaduna), or a place and a published shop name | Heading "Did you mean…?" and one chip per place with its count (towns, then states, then neighbourhoods), each opening that result. Published shops whose name contains the typed text follow the places, up to 3, each opening that shop's name search (Decision, 5 December 2026), so part of a shop name is found by Search as it is by the suggestions. Never "We don't have shops" while there are choices |
| Same town name in more than one state ("Surulere") | Heading "Which Surulere?" and one chip per state with its count, e.g. `Surulere, Lagos (3)`, each opening `?state=…&town=…`. A town with no shops yet shows `(0)` and opens the fallback or empty state. The towns only: an exact place name is never mixed with shops (the lead's choice, as built; not yet confirmed by the owner). |
| Filters match nothing | "No shops match these filters." + **Clear filters** button (outlined) that clears both chip rows |
| Can't load | "We couldn't load shops right now." + **Try again** button + Contact link. Rest of the page still works |

### 2.7 Mobile (≤649px, must pass at 375px)

- Page top (owner, 6 December 2026): the photo first, centred, 260px with a 16px ring, then the title at 40px, the 18px lead line and the search card. 140px between the search card and the results, and between card rows.
- Search card: full width minus 16px each side, 20px padding, Search button full width below the field.
- After a search, the page scrolls to the results heading.
- Filter chips (type and product) **wrap onto more lines**; nothing scrolls sideways, not even inside a strip (AC-21.8). Every product chip is visible.
- "Show all shops" and every chip are at least 44px tall.
- Cards one per row, 330px wide, centred (owner, 6 December 2026).
- Suggestions: the panel spans the search card's width; rows are at least 44px tall.
- Empty, not found, loading and can't-load states: the same panels as desktop at full width, with their buttons full width and stacked.

### 2.8 Address and page title

- `/where` → all shops. `/where?state=rivers&town=port-harcourt` → town results. `/where?state=rivers` → state results. `/where?name=kitchen+world` → shop-name search. `/where?area=trans-amadi` → neighbourhood results. Filters add `&type=supermarket` and `&product=<product id>`. State and type slugs never change. A town's slug is fixed once a shop there has been on the website, so shared links keep working after a rename; before that, correcting a mistaken town also corrects its slug (PRD AC-28.1).
- Page title updates: "Where to buy Charis in Port Harcourt | Charis Foods".

---

## 3. Staff admin: Outlets section

Uses the admin look from the Phase 1 mockups: yellow "CHARIS STAFF AREA" strip, brown bar, grey work surface with white panels, dense tables, Nunito throughout. Add **Outlets** to the side nav (after Distributors), with sub-items **All outlets**, **Towns** and **Outlet types**. Every admin account sees the whole section.

### 3.1 Outlet list (`/outlets`)

```
Outlets                                                [ + Add outlet ]
Published 9 · Draft 2 · Hidden 0

[Search name, phone, address…]  [Status ▾] [State ▾] [Town ▾] [Type ▾]

┌──────────────────────────┬──────────────┬───────────────┬───────────┬──────────────────┐
│ Name / branch            │ Type         │ Town, state   │ Status    │ Last change      │
├──────────────────────────┼──────────────┼───────────────┼───────────┼──────────────────┤
│ Wide Choice Supermarket  │ Supermarket  │ Port Harcourt │ ● Published│ 2 Dec · Ada O.  │
│ Ada-George Road          │              │ Rivers        │  View ↗   │                  │
│ Maryland Supermarket     │ Grocery store│ Port Harcourt │ ○ Draft    │ 3 Dec · system  │
│  V2R6+2PJ, Eneka Link Rd │              │ Rivers        │           │                  │
│  ⚠ Address has map code  │              │               │           │                  │
└──────────────────────────┴──────────────┴───────────────┴───────────┴──────────────────┘
```

- Status badges, text plus colour: **Published** (green `--success` text on pale green), **Draft** (`--text-body` on `--surface-alt`), **Hidden** (`--charis-brown` on `--charis-cream`, eye-off icon).
- Under the name: the branch label, or the street address when there is none, so two same-named shops can be told apart.
- A draft that can't be published yet shows "⚠" and a short form of what stops publishing (architecture §4.1): "Missing: address", "Address has map code", "Town inactive", "Type retired". Optional fields such as phone are never listed.
- A hidden outlet shows its hide reason under the name ("Hidden: Distributor account closed").
- An outlet whose linked distributor account has been closed shows "Linked account closed" under the name, whatever its status. Staff may still publish it (a decision of 4 Dec 2026).
- "Last change" shows the date and the person.
- Whole row opens the outlet; "View ↗" opens the public result for that town.
- Phone (≤649px): rows become stacked cards with the same fields; filters collapse behind a **Filters** button.

### 3.2 Add / edit outlet (`/outlets/new`, `/outlets/:id`)

Two columns on desktop: **form** (left, about 60%) and **live preview** of the public card (right, sticky). On phone (≤649px): one column, sections stacked in the same order, the preview behind a "Preview" button that opens it full screen with a Close button, the publish-blocked list at the top, and the footer bar's buttons full width and stacked (Save and publish first).

Form sections, each a white panel with an h3:

1. **Business** — Business name, Branch label, Outlet type, Short description (character counter, 120 max).
2. **Location** — State (select), Town (searchable select of that state's towns, with "+ Add new town" opening a small inline form), Area / neighbourhood, Street address (help text: "Full address as you'd give it to a driver. Directions use this, so it can't contain a map code like RXF5+FVR.").
3. **Contact (all optional, staff only)** — a note "For Charis staff only. The website never shows a shop's phone, WhatsApp, email or website.", then Phone, WhatsApp ("Same as phone" checkbox), Email, Website or social link. Phone help text: "The shop's business number, e.g. 0806 917 5834. Never a person's private number." Website help text: "Starts with https://".
4. **Products this shop usually sells** (FR-23) — checkboxes of every Charis product on the product list, with product photo thumbnails. Staff tick what the shop sells. A product switched off in the catalogue shows "Switched off: not shown on the website" beside its box.
5. **Charis distributor link** — "Linked distributor account (optional)": search by name or dealer reference among **approved** accounts only. Choosing one fills in the business name only if it is empty, and shows "Nothing else is copied from their account. Type the shop's contact details yourself." There is no copy button. A linked account has **Remove link**, available at any time.
6. **Notes** — Internal note field, labelled **"Internal note (staff only, never shown on the website)"** with a lock icon.

Footer bar (sticky at the bottom of the form): **Save draft** (outlined), **Save and publish** (pill CTA), and, for a draft that was never published, **Delete draft** (text button, `--error` text) opening a dialog "Delete this draft? It is removed from the list and cannot be restored here. Its history is kept in Charis's records." with **Cancel** and **Delete draft**. For a hidden outlet: **Save changes** (outlined) and **Publish on website** (pill CTA), with the same publish checks. For a published outlet: **Save changes** (pill) and **Hide from website** (text button, opens a dialog asking for a reason: "No longer stocks Charis", "Shop has closed", "Details being checked", or "Other", which shows a required text field; **Hide outlet** stays disabled until a reason is chosen and, for Other, typed). Buttons are disabled while a save is in flight.

- Duplicate (AC-25.3): when the save is refused because another outlet in the same town has the same name and neither has a branch label, a yellow-tint panel above the footer says "There's already a 'Wide Choice Supermarket' in Port Harcourt. Add a branch label, or confirm this is a different business." with a link to the other outlet and a checkbox "This is a different business". Saving again with it ticked records the confirmation.
- Publish blocked: list every problem the server returns at the top of the form, in the words in architecture §4.1, each linking to its field. The same list appears when **Save changes** on a published outlet is refused.
- Save and publish is two steps: the details are saved first. If publishing is then refused, the form says "Saved as a draft. It can't go on the website yet:" above the list of problems.
- A town's state can be corrected until a shop in the town has been on the website; after that the State field is shown read-only when editing a town (PRD AC-28.1).
- Words for other answers: duplicate (the panel above); publish refused (§4.1 words); a town or type in use (§3.4, §3.5); `not_found` "This outlet was deleted by someone else." with a link back to the list; `wrong_status` "This outlet has changed. Reload to see it."; a field code `taken` "That name, or the web address of a town once called that, is already used in this state."; `invalid` the field's help text in `--error`.
- An exact repeat of your own save shows "Saved". An out-of-date save with different details shows the stale dialog below, even when the last change was yours.
- Stale edit (AC-25.6): dialog "Ada O. changed this outlet at 14:02. Reload to see their changes." with **Reload** (your typed changes are listed so they aren't lost silently).
- Errors under each field in `--error`, labels above every field, visible focus (DESIGN.md §4 Form fields).

### 3.3 History (on `/outlets/:id`)

A **History** tab beside **Details**, using the shared `Timeline` component from Phase 1: each entry shows what happened, field changes as "Phone: 0806 917 5834 → 0803 …", reason for hiding, linking or unlinking a distributor (naming the account), staff name and time (Lagos time). On phone it is a single column. History has no edit or delete controls.

### 3.4 Towns (`/outlets/towns`)

- Table grouped by state: Town, Other names (as small chips), Published outlets count, Active.
- **Add town** opens a side panel: State, Town name, Other names (type and press Enter to add each), Active.
- Making a town inactive while it has published outlets shows: "Port Harcourt has 9 published outlets. Move or hide them first." with a link to that filtered list.
- Phone: the table becomes stacked cards (town, other names, count, active); the side panel opens full screen.

### 3.4a Closing a distributor (Phase 1 screen, `/distributors/:id`)

When the account has published shops linked to it, the existing Close dialog adds a section: "Shops on Where To Buy linked to this account: Kitchen World (Abuloma), …" and two radio choices, **Hide these shops from the website** and **Leave them on the website**. Neither is chosen at first, and **Close account** stays disabled until one is. If the linked shops change while the dialog is open, closing is refused and the dialog shows the new list to choose again. Accounts with no linked published shops see the dialog as today.

When staff **reopen** an account, the Reopen dialog lists the shops that were hidden when it closed ("Shops hidden when this account closed: …"), each with a **Publish on website** button that runs the usual publish checks. If none were hidden, the dialog is as today.

### 3.5 Outlet types (`/outlets/types`, any admin)

Simple list with **Move up** / **Move down** buttons, Rename, and Retire (no drag, so it works the same with a keyboard and on a phone). Retired types show greyed with "Retired" text. Retiring a type that published outlets use is refused with: "8 published outlets use Supermarket. Change their type or hide them first." and a link to that filtered list.

---

## 4. Accessibility checklist for this phase

- Search field has a visible label, and suggestions follow the combobox pattern (`role="combobox"`, `aria-expanded`, `aria-activedescendant`).
- Result count changes are announced (`aria-live="polite"`).
- Every card's links say which shop they are for.
- Chips are buttons with `aria-pressed`.
- Contrast: no white text on yellow; body text at least `--text-body`.
- Reduced motion respected for placeholders and card hover.

## 5. Mockups

The snapshot in `docs/phase-2/mockups/` has desktop versions of all nine screens below and phone versions of two (website town results, admin outlet list). The other phone layouts are not drawn: build them from the phone rules in §2.7, §3.1, §3.2, §3.3 and §3.4. Where a mockup differs from this file or the PRD, this file and the PRD win (see the mockups README).

1. Where To Buy: all shops (before search)
2. Type-ahead open
3. Town results with filters
4. State results grouped by town
5. Town empty with state fallback, and nothing found
6. Admin: outlet list
7. Admin: add/edit outlet with preview
8. Admin: hide dialog and history
9. Admin: towns

## 6. New styles awaiting approval

Like Phase 1 (`docs/DESIGN.md` §9, DES-03), each style the website does not already have needs the owner's approval before launch. These are **Pending**:

| # | Extension | Where |
|---|---|---|
| P2-1 | Search card under the title in the About Us style top, with the pill Search button, and the ringed photo (approved by the owner, 6 December 2026: "okay build this") | §2.1 |
| P2-2 | Type-ahead suggestion panel | §2.2 |
| P2-3 | Place chips and filter chips (selected: brown with a tick) | §2.3, §2.4 |
| P2-4 | Outlet card in the site's Card and WhyCard look with the 80px pin circle and type badge; yellow "Charis distributor" badge (approved by the owner, 6 December 2026: "okay build this") | §2.5 |
| P2-5 | Get directions as the site's `about__button` pill (approved by the owner, 6 December 2026: "okay build this"; the WhatsApp button was removed the same day) | §2.5 |
| P2-6 | Cream notice panel for empty and fallback states | §2.6 |
| P2-7 | Grey placeholder cards while loading | §2.6 |
| P2-8 | Admin outlet status badges (Published, Draft, Hidden) | §3.1 |
| P2-9 | Admin form with sticky live preview | §3.2 |
| P2-10 | Withdrawn 6 December 2026: the card shows no email or website | §2.5 |

The canvas dates from 3 December 2026. None of these styles has a recorded approval yet; when the owner approves one, its row says so with the date.

### 6.1 Built differently in step 2 (owner to accept or ask for the change)

The admin screens (PR #24) differ from §3 in these places. Each still works at 375px with nothing hidden; the owner accepts each one or asks for it before launch.

| # | Design says | Built | Where |
|---|---|---|---|
| S2-1 | On phone, the list filters fold behind a Filters button | State, Town and Type selects are always shown, stacked | §2.7, §3.1 |
| S2-2 | On phone, a Preview button opens the card | The preview card sits below the form | §3.2 |
| S2-3 | Towns grouped by state; other names added as chips with Enter | One list sorted by state then name; other names typed with commas | §3.4 |
| S2-4 | Close account stays disabled until a shops choice is made | Pressing it without a choice shows the error beside the choice, as every other admin form does | §3.4a |
| S2-5 | Hidden badge brown on cream with an eye-off icon | Hidden uses the existing closed-state badge until P2-8 is approved | §3.1 |
| S2-6 | Hide from website stays disabled until a reason is chosen | Pressing it without a reason shows "Choose a reason." beside the choices | §3.2 |
| S2-7 | "This outlet was deleted by someone else." with a link back; "This outlet has changed. Reload to see it." | The same answers are shared with Phase 1 screens, so they read "This no longer exists. Someone may have deleted it. Nothing was saved." and "This has changed since you opened it. Reload to see it. Nothing was changed."; a deleted outlet page links back to the list | §3.2 |
| S2-8 | Products listed with photo thumbnails | Products listed by name | §3.2 |
| S2-9 | Side navigation with sub-items All outlets, Towns, Outlet types | An Outlets link in the staff bar, with Towns and Outlet types buttons on the list | §3.1 |
| S2-10 | History uses the shared Timeline component | History is a plain dated list in the same style as other admin histories | §3.3 |
| S2-11 | Town is a searchable select | Town is a plain select, filtered to the chosen state | §3.2 |
| S2-12 | "+ Add town" opens a side panel | Adding or editing a town opens a panel above the list on the same page | §3.4 |
| S2-13 | Delete draft is a footer text button with Cancel / Delete draft | Delete draft is its own section with a red button and Go back / Yes, delete draft, like other admin deletes | §3.2 |
| S2-14 | Hide from website and the stale-save notice are dialogs | Hide is a section with the reasons and a confirm step; the stale notice is a panel at the top of the form | §3.2 |
| S2-15 | The reopen dialog lists the shops hidden at close | The list sits on the distributor page above Reopen, each with Publish on website | §3.4a |
| S2-16 | Lock icon on Internal note; retired types greyed | The label says "staff only, never shown on the website"; retired types say "Retired" in text | §3.2, §3.5 |
| S2-17 | Answer wording is for outlets only | The not_found and wrong_status words are shared, so Phase 1 screens (catalogue, orders, payments, delivery) also show "This no longer exists. Someone may have deleted it." instead of "We couldn't reach Charis" when a record has gone | §3.2 |
| S2-18 | Other hide reasons carry the word Other | A shop hidden with Other shows "Hidden: Other: <the typed words>" in the list and on the outlet, so staff can tell a typed reason from a listed one. The outlet page also shows the hide reason next to the Hidden badge | §3.1, §3.2 |
| S2-19 | Desktop outlet list is a table with columns (Name / branch, Type, Town, Status, Last change) | Stacked cards at every width, showing the same fields | §3.1 |
| S2-20 | Status filter is a select ("Status ▾") | Status is a row of buttons: All, Published, Draft, Hidden; the counts above it follow the search and the other filters | §3.1 |
| S2-21 | Town other names shown as small chips | Shown as text ("Also: PH, PHC"), with a count of shops not published next to the published count | §3.4 |
| S2-22 | "Missing:" flags on drafts | Shown on every outlet that is not published, so a hidden outlet also shows what would stop it going back on the website | §3.1 |
| S2-23 | (no words given for success) | After Publish: "Published." After Hide: "Hidden from the website." The status badge changes too. Words about Where To Buy timing are left out until the website (step 3) is released | §3.2 |
| S2-24 | Retire only | A retired type shows **Bring back**, which offers it for new outlets again (a type retired by mistake can be undone without a database edit) | §3.5 |
| S2-25 | The "No suggestions for '…'. Press Search to see where Charis is sold." row is a message only | Tapping or clicking the row runs the search, as Search would. At 375px the suggestion list covers the Search button, so the row is the way to search without closing the list first (website step 3) | §2.2 |
| S2-26 | "max 6 rows"; up to 3 shops follow the places | When more than 6 rows match, the rows are shared out in turn between towns, states, neighbourhoods and shops, so a matching neighbourhood or shop is never pushed out by many towns (added to §2.2; website step 3) | §2.2 |

S2-25 and S2-26 were accepted by the owner on 5 December 2026.
