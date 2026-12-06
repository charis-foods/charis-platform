# Phase 4 Design: For Distributors, For Supermarkets, and Ask Charis

**Draft v1** | 6 December 2026
**Read with:** `docs/DESIGN.md` (verified website styles; it wins on colour, size and state), `docs/phase-2/DESIGN.md` (Where To Buy, whose look these pages share), `docs/phase-4/PRD.md` (what to build; it wins on wording and behaviour), `docs/phase-4/mockups/` (it wins on layout).

Every colour and size below is a `docs/DESIGN.md` token unless it is listed in §6, *New styles awaiting approval*.

---

## 1. What to keep from the website

- Header, menu, footer and fonts exactly as on the other website pages (`apps/website/src/components/Header`, `Footer`). Nunito everywhere.
- The Where To Buy hero: cream band (`--charis-cream-soft`), a large Nunito 700 title in `--text-navy`, one lead line, product pictures at the bottom corners on desktop.
- Brown primary buttons (`--charis-brown`, white text, `--radius-pill`) and outlined secondary buttons (1px `--charis-brown`, brown text), at least 44px tall.
- The yellow icon circles (`--charis-yellow` circle, `--text-strong` icon), never white text on yellow.
- Product pictures already in `apps/website/src/assets` (Syrup, Oats, Multigrain, Wholemeal, Dates) until Charis supplies new photos (PRD Q7).

## 2. Website pages

### 2.1 Shared page layout (desktop, ≥1025px)

- Content width 1120px, centred, 24px side padding; sections 72px apart.
- Section title: Nunito 700 36px `--text-strong`, with a 48×4px `--charis-yellow` bar under it, left-aligned.
- Body text 18px `--text-body`, lines at most 680px wide.
- Cards: white, `--radius-lg` (28px), `--shadow-card`, 28px padding.
- Numbered steps: a 40px `--charis-yellow` circle with the number in Nunito 900 `--text-strong`, then a 20px Nunito 700 step title and 16px body. Steps in a row of three on desktop (wrapping to a second row), stacked on phones.
- A closing band: `--charis-cream` background, 28px radius, title 30px, one button, centred.

### 2.2 For distributors (`/distributors`)

Order and wording from PRD FR-40.

| Section | Desktop | Phone (≤649px) |
|---|---|---|
| Hero | Cream band, title "Become a Charis distributor" 64px, lead line 20px with "or" in bold (PRD FR-40), two buttons side by side: **Become a distributor** (brown) and **Distributor sign in** (outlined). Syrup and oats pictures bottom left and right | Title 40px, buttons full width and stacked, pictures hidden |
| Two ways to earn | Two equal cards side by side (yellow icon circle: `BsBoxSeam`, `FaHandshake`; a 14px uppercase "Way 1" / "Way 2" label; a 24px title; body; a link to its section below), with a 56px brown circle reading "or" in `--charis-yellow` Nunito 900 between them. Under them a cream pill, 20px Nunito 700, "Do one, or do both. It's up to you." | Cards stacked with the "or" circle (48px) centred between them; the pill below |
| How it works | Six numbered steps, three per row | Stacked list |
| Earn by introducing supermarkets | Two columns: steps on the left; on the right a cream card "How you earn" showing the formula as words: "Supermarket price − distributor price − your share of delivery = what you earn on each order" (no numbers), and the note about returns. Button **Call or message Charis** (outlined) | One column; the card after the steps |
| Who can apply | "Anyone can become a Charis distributor. All you need to do is order and pay, or introduce us to a supermarket." in a slim white card with a yellow left border (4px) | Same |
| Questions | Accordion: each question a 20px Nunito 700 button with a chevron; the answer 16px below; buttons from the answer at the end | Same, full width |
| Closing band | "Ready to start?" with **Become a distributor** | Button full width |

The minus signs in the formula card are the "−" character used as a maths sign, not a dash in a sentence.

### 2.3 For supermarkets (`/supermarkets`)

Order and wording from PRD FR-41.

| Section | Desktop | Phone |
|---|---|---|
| Hero | Cream band, title "Stock Charis Foods in your store", lead line, one brown button **Contact us about stocking Charis** | Title 40px, button full width |
| Our products | Five product tiles in a row (picture on a cream circle, name below, links to the product page), the site's existing product card look | Two per row, the last centred |
| How supplying works | Four numbered steps in a row | Stacked |
| Already sold near you | One line and an outlined **Find shops on Where To Buy** button | Button full width |
| Closing band | "Interested? Tell us about your store." with the brown Contact button | Full width |

### 2.4 Menu and footer

- **Proposed** (PRD Q1 (a)): desktop menu Home, Our Products, About Us, Where To Buy, **Distributors**, **Supermarkets**, then the Get In Touch button. With seven items the menu text drops to 15px between 1025px and 1199px so it stays on one line; below 1025px the existing phone menu lists them in the same order.
- The current page's menu item has the 3px `--charis-yellow` underline, as Where To Buy.
- Footer: a new "Work with Charis" column with For distributors, For supermarkets, Become a distributor, Distributor sign in.

## 3. Ask Charis

### 3.1 The button

- A 60px circle, `--charis-brown`, bottom right, 24px from the edges (16px on phones), `--shadow-card`. Inside, a speech-bubble icon in `--charis-yellow` (react-icons `BsChatDotsFill`). On desktop a label "Ask Charis" sits beside it in a white pill on first load and is hidden after the box has been opened once in the tab.
- Accessible name "Ask Charis, open questions". Focus ring as every button (2px `--charis-brown`, 2px offset; on brown, the ring is `--charis-yellow`).
- On phones it sits above the browser's bottom bar (`env(safe-area-inset-bottom)` added). On the Contact page and the two new pages it moves up 72px when a sticky or full-width bottom button is in view, so it never covers it.

### 3.2 The box (desktop)

- A panel 380px wide, up to 600px tall (never taller than the window minus 48px), anchored bottom right above the button; white, `--radius-lg`, `--shadow-card`.
- **Header**: 56px, `--charis-brown` background, white Nunito 700 18px "Ask Charis", the Charis logo mark in a white circle at the left, a white X button (44px target) at the right, accessible name "Close Ask Charis".
- **Conversation**: scrolls; 16px padding.
  - Charis's messages: left, `--charis-cream` background, `--text-strong` 16px, 18px radius with the bottom-left corner 6px.
  - Visitor's messages: right, `--charis-brown` background, white 16px, bottom-right corner 6px.
  - Buttons under an answer: outlined pills (1px `--charis-brown`, brown text, 15px Nunito 600, at least 44px tall), wrapping.
  - Suggested questions and "Did you mean" items: the same pills, one per line, full width, left-aligned text.
  - A live shops answer shows up to three small rows (shop name 16px bold, area and town 14px `--text-body`) inside the message, then **See all shops**.
- **Typing area**: pinned to the bottom, 1px `--border` top line; text field 16px with the label "Type your question" visually hidden but read by screen readers, placeholder "e.g. How do I become a distributor?" in `--text-body`; a 44px brown round Send button with an arrow icon, accessible name "Send".
- A small line under the field, 13px `--text-body`: "Answers come from Charis. Ask Charis is not a person."

### 3.3 The box (phone, ≤649px)

- Opens full screen (fixed, `100dvh`), header as desktop, conversation fills the space, typing area pinned to the bottom above the keyboard.
- The page behind does not scroll while it is open; closing returns to the same scroll position.

### 3.4 States

| State | What shows |
|---|---|
| First open | Greeting, then "Popular questions" and up to 6 suggested questions |
| Loading answers (first open only) | Three grey bars in place of the suggestions for at most 2 seconds, then the suggestions or the can't-load state |
| Answer | The question (right), the answer (left), its buttons |
| Did you mean | "Did you mean:" and up to 3 question pills |
| Price question | Fixed price answer with **Become a distributor** |
| Live shops | "There are 9 shops that sell Charis Foods in Port Harcourt, Rivers.", three shop rows, **See all shops** |
| Live shops, none | "We don't have shops in Kano yet." with **Contact us** and **Become a distributor** |
| Live products | "We make:" and the product names as pills linking to each product page |
| No match | "Sorry, I don't have an answer for that yet." with **Contact us** and **See common questions** |
| Can't load | "Ask Charis isn't available right now." with **Contact us** |
| Empty Send | Nothing is sent; the field shows "Type a question first." under it |

### 3.5 Behaviour

- Opening moves focus to the text field; Escape or X closes and returns focus to the button.
- The conversation (`role="log"`, `aria-live="polite"`) announces each new Charis message.
- A pill pressed after it was used (for example a suggestion pressed twice) simply asks again.
- No typing indicator delay: answers appear at once (no pretend "thinking").
- Motion: the panel fades and rises 8px in 150ms; none when the visitor prefers reduced motion.

## 4. Staff admin: Website answers

Admin layout as every section (yellow staff strip, brown bar, grey work surface; `docs/DESIGN.md` §8). New menu item **Website answers** after Outlets.

### 4.1 List (`/website-answers`)

- Title "Website answers", a **Add answer** brown button, and a **Questions with no answer (12)** link when FR-46 is approved.
- Filters: Topic (select), Show (All, On, Off, Suggested), search "Search questions and answers".
- Table: Main question, Topic, Suggested (shows "Suggested 1" to "Suggested 6" in order), Status (On / Off badge, the existing neutral and success badge styles), Last changed. Click a row to edit.
- Phone: rows become cards with the same fields.

### 4.2 Add / edit (`/website-answers/new`, `/website-answers/:id`)

Two columns on desktop, form left about 60%, **live preview** right (the box's message bubble and buttons as the visitor sees them). On phone one column, preview behind a **Preview** button (as Phase 2's outlet form).

Form, in order:
1. **Main question** (text field, counter "84 / 120").
2. **Other ways people ask** (one per line in a text area, help "Up to 10, one per line, for example: become distributor, how to join").
3. **Answer** (text area, counter "/ 600", help "Plain text. No prices. Use the buttons below for links.").
4. **Buttons** (two selects, each with "None" and the fixed list from PRD FR-45).
5. **Topic** (select).
6. **Show as a suggested question** (tick) and **Order** (number, shown only when ticked; help "Up to 6 suggested questions show when the box opens").
7. **Status**: On / Off (radio).
8. Footer bar: **Save** (brown), **Cancel**; on an existing answer also **History**.

Errors beside the field, as everywhere: "Write the main question", "Don't put prices on the website.", "Another answer already has this question.", "Only 6 answers can be suggested. Untick one first."

### 4.3 Questions with no answer (`/website-answers/unanswered`, Proposed)

- Table: What visitors typed, Times asked, Last asked; sorted by times asked.
- Each row: **Write an answer** (opens Add answer with the text in Main question) and **Dismiss**.
- A note at the top: "Kept for 90 days. Only the typed words are kept, nothing about the visitor."

## 5. Accessibility checklist for this phase

- One `h1` per page; sections use `h2`; accordion questions are buttons with `aria-expanded`.
- Every button and link at least 44px tall on phones; text never below 16px in fields.
- Ask Charis: keyboard only works end to end; `role="dialog"` with `aria-modal="true"` on phones only (full screen); on desktop a non-modal `role="complementary"` region labelled "Ask Charis" so the page stays usable; new messages announced through `role="log"`.
- Colour contrast AA; no meaning by colour alone.
- Reduced motion respected.
- Pages tested at 375px and 1440px, explicitly headless, with no side scroll.

## 6. New styles awaiting approval

| # | Style | Where |
|---|---|---|
| P4-1 | Section title with a yellow 48×4px bar | §2.1 |
| P4-2 | Numbered step circles (yellow, number in Nunito 900) | §2.1 |
| P4-3 | Cream "How you earn" formula card | §2.2 |
| P4-4 | Slim card with a 4px yellow left border | §2.2 |
| P4-5 | FAQ accordion | §2.2 |
| P4-5a | "Two ways to earn" cards with the round "or" between them | §2.2 |
| P4-6 | Footer column "Work with Charis" | §2.4 |
| P4-7 | Ask Charis round button and its first-load label pill | §3.1 |
| P4-8 | Ask Charis panel, message bubbles and pills | §3.2 |
| P4-9 | Admin Website answers screens with live preview | §4 |

## 7. Mockups

`docs/phase-4/mockups/` holds the screens, saved from the Claude Design canvas "Charis Phase 4: Distributors, Supermarkets, Ask Charis". Its README lists each screen. Where a mockup and this document differ, this document wins on wording and behaviour, and the mockup on layout. The pictures, shop names and counts in the mockups are examples.
