# Charis Where To Buy (Outlet Finder): Phase 2

**Product Requirements Document** | Draft v6 | 6 December 2026 (v6: the website shows no shop contact details, owner, 6 December 2026, §5.5, FR-21 and §11; v4: roles aligned with `docs/ARCHITECTURE.md`; architecture in `docs/phase-2/ARCHITECTURE.md`. v5: the five-reviewer review of PR #21 and the owner's decisions of 4 December 2026, §11; no rule is left Proposed)
**Read with:** `docs/PRD.md` (Phase 1), `docs/phase-2/ARCHITECTURE.md` (how Phase 2 is built), `docs/DESIGN.md` (styles), `docs/phase-2/DESIGN.md` (screens for this phase)

**Decision** marks something the owner has agreed; every business rule here is now decided (§11).

---

## 1. Product objective

Help shoppers find a nearby shop that sells Charis products, and let Charis staff keep that list accurate without a developer.

- A visitor to `foodsfromcharis.com/where` searches for their **town, city or state** and sees the approved supermarkets, stores and distributors that stock Charis products there.
- Charis staff add, edit, publish and hide outlets in the **staff admin** (`admin.foodsfromcharis.com`). A published change shows on the website within 5 minutes, with no code change or redeploy.

## 2. The page today

The live **Where To Buy** page (`/where`, `src/components/WhereTo/WhereTo.jsx` in `charis-website`) lists 11 outlets, all in Port Harcourt, typed directly into the code. It has no search, and changes need a developer. The current data has problems that Phase 2 must fix rather than copy:

- "Wide Choice Supermarket" appears twice (two branches with no way to tell them apart).
- Some outlets have no phone number, or show "-".
- Two addresses are Google plus codes (`RXF5+FVR`, `V2R6+2PJ`) rather than readable addresses.
- One description is placeholder text ("A little description of the distributor").

## 3. Scope

| Area | In Phase 2 | Later |
|---|---|---|
| Public search | Search by town, city or state; filter by outlet type and product | Not planned: "near me" search and map view (would need map positions, which Charis has decided not to record) |
| Results | List of outlet cards with address, products and a directions link, and no contact details | Opening hours shown as "Open now" |
| Products | **Decision:** "Usually stocks" products per outlet, with a product filter | Live stock levels |
| Staff management | Add, edit, publish, hide, and see change history of outlets; manage towns | Bulk import from a spreadsheet |
| Link to Phase 1 | Optionally link an outlet to an approved distributor account (§5.5) | Distributor opts in to listing from the portal |
| Feedback | "Can't find a shop near you?" link to Contact | Public "report wrong details" and "suggest a shop" forms |

## 4. Roles and permissions

**Decision:** every Charis staff account can manage the outlet list. The platform has one staff role, **admin** (ARCHITECTURE §5.2), so "admin" and "staff" mean the same accounts here.

| Capability | Public visitor | Admin (any staff account) |
|---|---|---|
| Search and view published outlets | Yes | Yes |
| View draft and hidden outlets | No | Yes |
| Add, edit, publish and hide outlets | No | Yes |
| Add and edit towns and outlet types | No | Yes |

As in Phase 1, permissions are enforced by the database on every request, and admins need their second factor (ARCHITECTURE §5.4). Hiding a menu item is not access control.

## 5. Core rules

### 5.1 What appears on the website

An outlet appears on the public page only when **all** of these are true:

- Its status is **Published**.
- It has a name, an outlet type, a state, a town, and a street address.
- Its town is active.

Anything else (Draft, Hidden, or missing required details) never reaches the website, even if someone calls the database directly.

### 5.2 Outlet status

| Status | Meaning | Shown on website |
|---|---|---|
| Draft | Being prepared or checked | No |
| Published | Approved by Charis and currently stocking Charis products | Yes |
| Hidden | Was published, now taken down (stopped stocking, closed, details in doubt) | No |

**Decision (4 Dec 2026):** one staff member can publish. A second-person review is not needed at this volume. Hiding is the normal way to remove an outlet; deleting is only for records created by mistake that were never published, and their history is kept (AC-27.3).

Editing a published outlet keeps it published, but a save that would break §5.1 or §5.3 (for example clearing the address, or typing a map code) is refused with the reason, so a live shop never silently drops off the website.

### 5.3 Locations

- **States** are the fixed list of 36 states and the FCT. They are not editable.
- **Towns** (city, town, or LGA name as people say it) belong to a state and are managed by staff. Example: *Port Harcourt* in Rivers; *Abuja* in FCT; *Ikeja* and *Lekki* in Lagos.
- A town can have **other names** that searches also match, such as "PH" or "Port-Harcourt" for Port Harcourt.
- Town names repeat across states (Surulere is in Lagos and in Oyo), so a town is always identified by its state and name together.
- Each outlet has one state and one town, plus an optional **area or neighbourhood** (e.g. *Trans Amadi*, *GRA Phase 2*) and its street address.
- **Decision:** map positions are not recorded. "Get directions" opens maps searched by the shop's name and written address, so addresses must be full and readable. An address that contains a plus code anywhere (e.g. "RXF5+FVR, Rumuepirikom") cannot be published.

### 5.4 Branches

Two branches of the same business are two outlets. Each must have its own address. The **branch label** (e.g. *Ada-George Road*) is shown under the name so customers can tell them apart.

### 5.5 Contact details

- **Decision:** staff may list a shop without asking it first. No permission record is needed to publish.
- Contact details are the shop's business details only: shop phone, WhatsApp number, email, website or social page. Never a person's private number.
- **Decision (6 Dec 2026):** the website never shows a shop's contact details. Staff keep them in the admin for their own use, and the public search does not return them (owner: "in Where To Buy page we should not put the phone numbers of the supermarkets.. I don't think they would want there numbers out", then "All contact details").
- An outlet linked to a Phase 1 distributor account never copies the distributor's portal profile. Linking fills in only the business name, if the name is empty. The account's contact name, phone, email and delivery address are never copied: staff type the shop's contact details themselves. Changing the distributor's portal profile does not change the public listing.
- **Decision (4 Dec 2026):** staff can link a shop to a distributor at any time, but only to an **approved** account (not pending, declined or closed), and remove the link at any time.
- **Decision (4 Dec 2026):** when staff close a distributor's account, the close screen lists that distributor's published shops and staff choose: hide them (reason "Distributor account closed") or leave them on the website. Nothing happens on its own, and reopening the account changes nothing on the shops by itself. **Decision (4 Dec 2026):** the reopen screen lists the shops that were hidden when the account closed, each with a **Publish on website** button. Staff may publish such a shop again at any time, even while the account stays closed; the admin list notes "Linked account closed" on it.
- Website links must start with `https://`.

### 5.6 Changes show within 5 minutes

The website reads published outlets from the database when the page loads. **Decision (4 Dec 2026):** the response may be cached for up to 5 minutes, so publishing, editing or hiding an outlet is visible on the website within 5 minutes at most. An error is never cached.

## 6. Public website requirements

### FR-20: Search for outlets

**Description**

At the top of the Where To Buy page, a visitor types a town, city or state. As they type, suggestions show the matching towns and states that have published outlets, and up to 3 matching shop names. Choosing one (or pressing Search) shows the results.

The visitor can also pick a town, or a whole state, from a list instead of typing (Decision, owner, 5 December 2026).

**Acceptance criteria**

- **AC-20.1:** Search ignores capital letters, extra spaces, full stops and hyphens ("port harcourt", "Port-Harcourt", "PORT HARCOURT " all match).
- **AC-20.2:** A town's other names match ("PH" finds Port Harcourt).
- **AC-20.3:** Typing a state name ("Rivers", "Lagos", "FCT") shows all published outlets in that state, grouped by town.
- **AC-20.4:** Suggestions appear after 2 characters and list only towns and states with at least one published outlet, each with its outlet count, then up to 3 neighbourhoods with shops and up to 3 published shops whose names match (AC-20.8, AC-20.10). Pressing Search still recognises any active town or state, including one with no shops yet (FR-22).
- **AC-20.5:** The search result has its own web address (e.g. `/where?state=rivers&town=port-harcourt` or `/where?state=rivers`, with filters added as `&type=supermarket` or `&product=…`), so it can be shared or bookmarked and the browser Back button works. Renaming a town that has had a shop on the website does not change its address (AC-28.1).
- **AC-20.6:** Opening a shared result address shows that result straight away.
- **AC-20.9:** If the typed name is a town in more than one state (PRD §5.3: Surulere is in Lagos and in Oyo), the page asks which one, listing each with its state and shop count. If the start of what was typed matches several places with shops, the page lists them to choose from ("Did you mean…?"; a design detail from DESIGN §2.6, merged with the database on 4 December 2026, not a new business rule). **Decision (5 December 2026):** shops whose name contains the typed text are listed after the places (up to 3), so one place and a matching shop also asks which; text that is exactly a place's name still goes to that place, and an exact town name in two states still asks "Which …?" with the towns only, as before (the lead's choice, not yet confirmed by the owner); a typed text that matches one shop and no place opens that shop's name search.
- **AC-20.10:** **Decision (4 Dec 2026):** a neighbourhood also finds shops: typing an area such as "Trans Amadi" shows the published shops in that area (`/where?area=trans-amadi`), and areas appear in the suggestions.
- **AC-20.7:** The search works with the keyboard alone and is announced properly by screen readers (labelled field, suggestions as a list).
- **AC-20.8:** Searching a shop's name (e.g. "Kitchen World") also finds it. **Decision (4 Dec 2026).** A shared name search uses `/where?name=…`.

### FR-21: Show results

**Description**

Results show as a list of outlet cards for the chosen town, or grouped by town for a state.

Each card shows:

- Outlet name, and branch label if any.
- Outlet type (Supermarket, Grocery store, Distributor, ...).
- Area and street address, town, state.
- No phone, WhatsApp, email or website (**Decision**, 6 Dec 2026, §5.5).
- "Get directions" link.
- "Usually stocks" products, as small product names (FR-23).

**Acceptance criteria**

- **AC-21.1:** Only published outlets that meet §5.1 are shown.
- **AC-21.2:** The result header states the place and count, e.g. "9 shops in Port Harcourt, Rivers", or for a shop-name search "1 shop named 'Kitchen World'" (grouped by town when there are several).
- **AC-21.3:** **Decision:** results are sorted by area, then by name (A–Z). Outlets with no area come last in their town.
- **AC-21.4:** Filter chips for outlet type and product narrow the list without a new search. Chips show only types present in the results. If the chosen filters match no shop, the page says "No shops match these filters." with a **Clear filters** button.
- **AC-21.5:** A card shows no phone, WhatsApp, email or website, and the public search returns none of them, even when staff have saved them.
- **AC-21.6:** Withdrawn (6 Dec 2026): cards no longer show phone numbers.
- **AC-21.7:** "Get directions" opens maps in a new tab, searched by the shop's name and written address (§5.3).
- **AC-21.8:** At a 375-pixel-wide screen, cards are readable, tap targets are at least 44 pixels high, and nothing scrolls sideways: the page does not, and filter chips wrap onto more lines rather than scrolling in a strip.

### FR-22: No results, loading and errors

**Acceptance criteria**

- **AC-22.1:** If the town has no outlets but its state does, the page says so and shows the state's outlets: "No shops in Ikeja yet. Here are 4 in Lagos State."
- **AC-22.2:** If neither has any, the page says so plainly and offers: "Contact us" (to the Contact page) and "Become a distributor" (to the distributor portal; Phase 4 FR-42 changes this one, and the note at the foot of the page, to the website's `/distributors`).
- **AC-22.3:** If typed text matches no town, state or shop we list, the page says "We don't have shops for 'Xyzville' yet." with "Choose a town below, or contact us.", chips for the towns that have shops, and the Contact us and Become a distributor links (Phase 4 FR-42 sends this Become a distributor to the website's `/distributors`). The page never tells a shopper they misspelled a place, because the place may be real and simply not listed yet. While typing, a suggestion list with no match shows one row: "No suggestions for '…'. Press Search to see where Charis is sold." This is true whether the place is unknown or a real town with no shops yet; Search then shows the right result (AC-22.1 to AC-22.3).
- **AC-22.4:** While loading, the page shows placeholder cards rather than a blank space.
- **AC-22.5:** If the database can't be reached, the page shows a friendly message with a "Try again" button and the Contact link. It never shows a technical error.
- **AC-22.6:** Before any search, the page lists every published shop, grouped by town, with a "choose a town" list of the towns that have shops and their counts (e.g. "Port Harcourt (9)"), so a visitor never lands on an empty page and can narrow down without typing (Decision, owner, 5 December 2026, replacing the browse chips).

### FR-23: Products stocked (Decision: included)

Staff may tick which Charis products an outlet usually stocks. Visitors can filter results by product ("Show shops with Date Fruit Syrup").

- **AC-23.1:** Products come from the Phase 1 product list. **Decision (4 Dec 2026):** staff decide by hand which products each shop usually sells; any product on the list can be ticked, and there is no separate "sold to the public" setting. A product switched off in the catalogue is not shown on shops while it is off; the tick is kept and shows again when it is switched back on (**Decision**, 4 Dec 2026).
- **AC-23.2:** The label reads "Usually stocks", never "In stock", because Charis does not track shop stock.
- **AC-23.3:** An outlet with no products ticked shows no product line and still appears when no product filter is applied.

## 7. Staff admin requirements

### FR-24: Outlet list

**Description**

A new **Outlets** section in the staff admin lists all outlets.

**Acceptance criteria**

- **AC-24.1:** Staff can filter by status, state, town and outlet type, and search by name, phone or address.
- **AC-24.2:** The list shows name and branch (or the address when there is no branch label, so two same-named shops can be told apart), type, town and state, status, and last changed date and person. A draft shows "Missing: …" only for what stops it being published. A shop whose linked distributor account is closed shows "Linked account closed", whatever its status.
- **AC-24.3:** Counts per status are shown (e.g. Published 9 · Draft 2 · Hidden 0).
- **AC-24.4:** Each row has a "View on website" link when published.
- **AC-24.5:** The list works on a phone so staff can check details while visiting a shop.

### FR-25: Add and edit an outlet

**Description**

Staff fill in a form and save it as a draft, or save and publish.

Fields:

| Field | Required | Notes |
|---|---|---|
| Business name | Yes | |
| Branch label | No | See AC-25.3 |
| Outlet type | Yes | From the managed list |
| Short description | No | Up to 120 characters |
| State | Yes | Fixed list |
| Town | Yes | From that state's towns; "Add a new town" inline |
| Area / neighbourhood | No | |
| Street address | Yes | |
| Phone | No | Nigerian number, checked and stored as +234 |
| WhatsApp | No | Same check |
| Email, website or social link | No | Email checked as an address; links must start with `https://` |
| Products usually stocked | No | FR-23 |
| Linked distributor account | No | Search **approved** Phase 1 distributors by name or dealer reference; fills in only the business name, if empty. Can be removed at any time (§5.5) |
| Internal note | No | Never shown publicly |

**Acceptance criteria**

- **AC-25.1:** Missing required fields show a clear message beside the field, without clearing other entries.
- **AC-25.2:** Saving as draft is allowed with missing fields; publishing is not.
- **AC-25.3:** If another outlet has the same name in the same town, and neither has a branch label, the save is refused until staff add a branch label or confirm it is a different business. The confirmation is recorded in the history.
- **AC-25.8:** Pressing Save twice, or a save repeated after a lost connection, creates one outlet, not two. An exact repeat of your own save shows "Saved". A save from an out-of-date screen with different details is never shown as saved: it shows the stale message with your typed changes listed, even if the last change was yours.
- **AC-25.4:** A form preview shows how the card will look on the website.
- **AC-25.5:** Saving records who made the change, when, and the previous values.
- **AC-25.6:** If two staff edit the same outlet at once, the second save is refused with "Changed by … at …, reload to see their changes" rather than silently overwriting.
- **AC-25.7:** Linking a distributor does not give that distributor any new access, and does not expose their portal profile publicly.

### FR-26: Publish and hide

**Acceptance criteria**

- **AC-26.1:** Publishing checks every rule in §5.1 and §5.3 on the server and refuses with a clear reason for each one that fails.
- **AC-26.2:** Hiding requires a reason: "No longer stocks Charis", "Shop has closed", "Details being checked", or "Other" with a typed explanation.
- **AC-26.3:** A published outlet appears on the website, and a hidden one disappears, on the next page load (within the cache time in §5.6).
- **AC-26.4:** Editing a published outlet keeps it published; the new details show on the website after saving (within the cache time in §5.6). A save that would break §5.1 or §5.3 is refused with the reasons (§5.2).
- **AC-26.6:** A hidden outlet has a **Publish on website** button, with the same checks as publishing a draft.
- **AC-26.5:** **Decision (4 Dec 2026):** a never-published draft may be deleted; a published or hidden outlet cannot be deleted, only hidden. A never-published draft has a **Delete draft** button that asks to confirm. Deleting keeps the history (AC-27.3).

### FR-27: Change history

- **AC-27.1:** Each outlet has a timeline: created, edited (which fields, old and new values), published, hidden (with reason), linked to or unlinked from a distributor (naming the account), deleted.
- **AC-27.2:** Every entry shows the staff member and time.
- **AC-27.3:** History cannot be edited or deleted by anyone, and it outlives a deleted draft. The one exception is the lead developer's personal-data removal step, done on a person's request (ARCHITECTURE §7).
- **AC-27.4:** Changes to towns and outlet types (add, rename, other names, inactive, retire) are recorded with who and when.

### FR-28: Manage towns and outlet types

- **AC-28.1:** Staff can add a town to a state, rename it, add other names, and mark it inactive. A town is unique within its state. Once a shop in the town has been on the website, renaming keeps its web address and the state is fixed. Before that, a town added by mistake can be corrected: renaming also changes its web address, and its state can be changed (decided 4 Dec 2026, §11).
- **AC-28.2:** A town with published outlets cannot be made inactive until those outlets are moved or hidden.
- **AC-28.3:** Towns with no published outlets never appear in public suggestions.
- **AC-28.4:** Admins manage outlet types. Starting list (**Decision, 4 Dec 2026**): Supermarket, Grocery store, Charis distributor, Pharmacy, Open market, Other.
- **AC-28.5:** Outlet types are never deleted, only retired. A type cannot be retired while a published outlet uses it (as for towns, AC-28.2). Retired types aren't offered for new outlets, and an outlet of a retired type cannot be published until its type is changed.

## 8. Moving the current list across

- The 11 current outlets are loaded once as **Drafts** in Port Harcourt, Rivers, already cleaned where the fix is clear: names trimmed, a type and area for each, branch labels for the two Wide Choice shops, the placeholder description and the "-" phone removed (ARCHITECTURE §3.2).
- Staff check each one, tick the products each shop sells, and publish.
- **Decision (4 Dec 2026):** the page goes live with the nine shops that pass. The two whose addresses are only plus codes (Wide Choice Rumuepirikom and Maryland) stay drafts until someone finds their real addresses. The page goes live only after those nine are published, so it is never empty on launch day.

## 9. Notifications

None required. **Decision:** admin and staff are responsible for checking that listings are still correct. The outlet list shows each outlet's last-changed date so they can spot old entries (AC-24.2); there are no automatic reminders.

## 10. Release quality requirements

- A visitor on a 375-pixel phone can search, filter and get directions.
- Publish, edit and hide show correctly on the website within the cache time.
- A direct database call from the website (or anyone on the internet) can read only published outlets' public fields and cannot write anything.
- Draft and hidden outlets, internal notes and linked distributor IDs never appear in any public response.
- Simultaneous edits don't overwrite each other.
- The page handles no results, a typo, and the database being unreachable.
- The website still loads and the rest of the site still works if the outlet search fails.

## 11. Business decisions

| Decision | Outcome |
|---|---|
| Who manages outlets | **Decided:** every staff account (the one admin role) |
| Ask the shop before listing | **Decided:** not required |
| Show "Usually stocks" products | **Decided:** yes, with a product filter |
| Order of results | **Decided:** area, then name |
| Map positions | **Decided:** not recorded; directions use the written address |
| Who checks listings are still correct | **Decided:** admin and staff; no automatic reminders |
| Which products can be ticked | **Decided 4 Dec 2026:** any product on the list; staff decide by hand, shop by shop |
| Who can publish | **Decided 4 Dec 2026:** one staff member alone |
| Deleting | **Decided 4 Dec 2026:** only drafts never published; history is kept |
| How fast changes show | **Decided 4 Dec 2026:** within 5 minutes |
| Search by shop name | **Decided 4 Dec 2026:** yes |
| Starting outlet types | **Decided 4 Dec 2026:** Supermarket, Grocery store, Charis distributor, Pharmacy, Open market, Other |
| Launch with all 11 shops? | **Decided 4 Dec 2026:** no; go live with the nine that pass, the two plus-code shops stay drafts |
| Distributor account closed | **Decided 4 Dec 2026:** staff choose whether its linked shops are hidden or left up; nothing automatic; reopening changes nothing |
| Linking a distributor | **Decided 4 Dec 2026:** at any time, to approved accounts only; unlinking at any time |
| Publishing a shop whose linked account is closed | **Decided 4 Dec 2026:** allowed at any time; staff decide |
| Switched-off products | **Decided 4 Dec 2026:** not shown on shops while off; the tick is kept |
| Shop email and website | **Decided 4 Dec 2026:** shown on the public card. **Replaced 6 Dec 2026:** the card shows no phone, WhatsApp, email or website (§5.5) |
| Searching a neighbourhood | **Decided 4 Dec 2026:** matches areas too and shows that area's shops |
| Reopening a closed distributor | **Decided 4 Dec 2026:** the reopen screen lists the shops hidden by the close, with Publish on website for each |
| Same town name in two states | **Decided 4 Dec 2026:** the page asks "Which Surulere?" |
| Part of a shop name that also starts a place | **Decided 5 Dec 2026:** the shop is listed after the places in "Did you mean…?" (AC-20.9) |
| Correcting a town added by mistake | **Decided 4 Dec 2026** (asked to choose a, b or c, the owner replied "decide for number 2"; read as asking the lead to decide, and the lead chose b; the owner then confirmed b ("yup", 4 Dec 2026)): until a shop in the town has been on the website, renaming changes its web address and its state can be corrected; after that both are fixed. Towns are never deleted |

## 12. Definition of done

A staff member adds a new town and a new outlet with the products it sells, publishes it, and a visitor on a phone finds it by searching that town and gets directions. The staff member then hides it with a reason and it disappears from the website, with the full history visible in the admin.

The 11 existing Port Harcourt outlets are loaded and checked; the nine that pass are published and the two plus-code shops stay drafts (§8). The old hard-coded list is removed from the website code.

## 13. Architecture

How Phase 2 is built (tables, access rules, functions, tests and release order) is in `docs/phase-2/ARCHITECTURE.md`, so there is one source for it.

## 14. Design

Screens and visual rules are in `docs/phase-2/DESIGN.md`. All screens use the verified styles in `docs/DESIGN.md`.
