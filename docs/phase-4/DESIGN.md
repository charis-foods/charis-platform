# Phase 4 Design: For Distributors, For Supermarkets, and Ask Charis

**Draft v21** | 6 December 2026 (v21: the Distributors limit message and Topic help. v20: the long-number message names dates. v19: about 90 days; the 500-row list. v18: the privacy line's "clearly" marked as the team's; the website tokens become global. v17: the plain price refusal; the box line says "can't answer clearly". v16: the list shows texts first asked in the last 90 days. v15: readable small labels; Did you mean offers Contact us; the menu-fit fallback; the price refusal (since made plain again, v17). v14: the button's lift clears the main button in view; clearer suggested-order help. v13: the overlap rule names each page's main buttons; the two ways to earn stack below 1025px; animation listed per page; a confirm before using a colleague's version. v12: product tiles slide in whole (owner's "scroll this from left"); the Questions section appears only once loaded; px spacing, not vh. v11: the menu measured before merging (owner); the phone box closes on in-site links; two more admin messages. v10: the phone menu below 1025px (owner); no Restore this version; a "Looking for shops…" line. v9: the header checked at every width the inline menu shows; the price answer's buttons; the fallback and one-shop states; where a refused restore says so. v8: no shop-name state; every page button counts for the overlap check; restore a version from History. v7: the page top described as new; the overlap check moved to PR 3. v6: the Ask Charis button never covers a page button; loading and refresh states; How supplying works as numbered steps. v5: Who can apply gains the approval step; Our products reuses the products scroller; refused saves keep what was typed. v4: after the third review round: no new header styles; sign in in the footer from launch; reduced-motion rule with `!important`; per-page animation of step circles; a visible label in Ask Charis; admin wording for every refusal. v3: the header menu gains Distributors and Supermarkets (owner, 6 December 2026); reduced motion by CSS as PR #49; Ask Charis box sizes, states and pills settled after the second review round. v2: after the five-reviewer review; the owner approved the new styles in §6, kept the header menu, and chose the privacy line; Where To Buy's top moved to its own restyle, PR #49)
**Read with:** `docs/DESIGN.md` (verified website styles; it wins on colour, size and state), `docs/phase-2/DESIGN.md` (Where To Buy, whose look these pages share), `docs/phase-4/PRD.md` (what to build; it wins on wording and behaviour), `docs/phase-4/mockups/` (it wins on layout).

Every colour and size below is a `docs/DESIGN.md` token (on the website these are declared on `:root` from PR 1, moved from Where To Buy's `.whereTo` block with the same values) unless it is listed in §6, *New styles* (approved by the owner, 6 December 2026).

---

## 1. What to keep from the website

- Header, menu, footer and fonts as on the other website pages, with the menu and footer links in §2.4. Nunito everywhere.
- **The About Us page's look for every page top** (owner, 6 December 2026: "i dont like this headers with the images on where to buy and distributor etc.. it should look like about us.. with the scrolling effects and all.."). No cream band and no product pictures in the corners. Instead, as `apps/website/src/components/AboutUs`: a large Nunito 900 64px title in `--text-strong` at the top left (left margin 10%, 80px below the header), the lead text in 18px `--text-body` under it, the page's buttons under that, and a large photo on the right (about 40% wide). Below 1025px (phones and tablets, as §2.2) the photo comes first, centred, then the title (40px) and text.
- **Animation: selective, "be smart with it"** (owner, 6 December 2026: "what i meant is that not everything on the page should be animated.. pictures can be animated and buttons.. texts dont animate.. except its text that look like designs.. we just ahve to be smart with it").

  | Animates | Effect |
  |---|---|
  | Pictures: the page-top photo, and the picture in the "Already sold near you" band on For supermarkets | `fade-up` (rises 100px and fades in) |
  | The "Our products" tiles on For supermarkets | `fade-right` (slide in from the left, 100px), 100ms apart (owner, 6 December 2026: "scroll this from left") |
  | The Become a distributor button next to "Ready to start?" (the closing band only) | `fade-up` (owner, 6 December 2026: "this one should be animated the on next to Ready to start?") |
  | Buttons and button-links: on For distributors the hero's Distributor sign in; on For supermarkets the hero's and the closing Contact us about stocking Charis, and Find shops on Where To Buy | `fade-up` |
  | Text that is a design element: the yellow numbered step circles on For distributors (not the "How supplying works" steps on For supermarkets, which never move), the yellow icon circles on the cards, the round "or" | `zoom-in` (grows from 60% and fades in) |
  | Design box made of words: the "How you earn" formula card | `fade-up` |

  **Never animated:** headings, paragraphs, step text, question rows, card text, shop names and addresses, the "How supplying works" steps on For supermarkets, numbers and all (owner, 6 December 2026: "this should not be animatec"), the "Do one, or do both. It's up to you." line (owner, 6 December 2026: "this should not be animated"), the Call or message Charis button, and the Become a distributor buttons except the one next to "Ready to start?" (owner, 6 December 2026: "thi should not be animated Call or message Charis", "this should not be animated Become a distributor"), the header, menu, footer and the Ask Charis button. Strength as About Us: AOS defaults, 100px travel, 800ms, ease (owner, 6 December 2026: "the animations are not as strong as the about page"). Each animated item plays as it comes into view (10% showing) and again when the visitor scrolls back down to it (AOS `once: false`); only lists of like items (the For distributors step circles, the product tiles) are 100ms apart. Uses the site's existing AOS (`useAos()`); no new library. Reduced motion turns it off with the rule the Where To Buy restyle (PR #49) ships, scoped to each page and with `!important` because AOS's own selectors are stronger: `@media (prefers-reduced-motion: reduce) { .distributorsPage [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important } }`, and the same for `.supermarketsPage`.
- Headings, one size per level as on About Us and the mockups: the page title 64px Nunito 900; a big section heading under a small label 64px 700 (`about__headerText`); a centred section heading 46px 600 (`why__header`); a plain section title 40px 700; all `--text-strong`, no bar under them, and on phones 30px.
- Brown primary buttons (`--charis-brown`, white text, `--radius-pill`) and outlined secondary buttons (1px `--charis-brown`, brown text), at least 44px tall.
- The yellow icon circles (`--charis-yellow` circle, `--text-strong` icon), never white text on yellow.
- Product pictures already in `apps/website/src/assets` (Syrup, Oats, Multigrain, Wholemeal, Dates) until Charis supplies new photos (PRD Q7).

## 2. Website pages

### 2.1 Shared page layout (desktop, ≥1025px)

- **Generous space between blocks, as the other pages** (owner, 6 December 2026: "we do not have enough space on the page after a block the next block comes too close not like other pages.."). The product pages leave 200px above and below each content block, Home gives its About section nearly a full screen, and About Us steps its blocks well apart. These pages use **220px between sections on desktop and 140px on phones**, 200px between the page top and the first section, and 180px before the footer. On Where To Buy, 200px between the search card and the results (owner asked twice for more space, 6 December 2026: "more space").
- Section titles, cards, margins, widths and the closing block come from the website's own components in §2.1a; §2.1a wins over any size elsewhere in this document. Section titles never animate (§1).
- Body text 18px `--text-body`, lines at most 680px wide.
- Numbered steps: a 40px `--charis-yellow` circle with the number in Nunito 900 `--text-strong`, then a 20px Nunito 700 step title and 16px body. Steps in a row of three on desktop (wrapping to a second row), stacked on phones.

### 2.1a Built from the website's own components (owner, 6 December 2026)

The owner: "use the same type of grids labels and frames used in the other pages on the website and this is meant to be responsive.. it looks like yours is drawn across the whole screen follow the designs used in the other pages =.. in home, our products about us.. do not use where to buy..". So both pages are made of the patterns Home, Our Products and About Us already use, ideally the same React components and CSS, not new look-alikes:

| Use on the new pages | Website source to reuse | What it looks like |
|---|---|---|
| Page top | new, built on `AboutUs`'s type and photo placement (title left, photo right); its own `data-aos` on text is not reused | 64px Nunito 900 title, a small label above it, lead text, buttons; ringed photo |
| Small label over a big heading ("For distributors", "Getting started", "Earn as the middleman", "Already in stores") | `About` (`about__headerLearn` 18px 700, but in `#696666` on the new pages (About's `#CAC3AB` is 1.8:1 on white, below AA; the team's choice) over `about__headerText` 64px 700) | |
| Centred section heading ("Two ways to earn with Charis", "Who can apply", "Questions", "Our products", "How supplying works") | `Why` (`why__header`, 46px 600) and `ProductsScroller` (`productsScroller__headerText`) | |
| The two ways to earn; How supplying works (numbered: a yellow number circle in place of the icon, as the mockup) | `WhyCard` (360 by 340, 40px radius, 1px `#DCDCDC` border, 100px yellow circle on top, centred 24px title, 16px line) | the "or" circle sits between the two cards |
| How it works steps | `Card` (360 wide, 40px radius, the site's soft shadow), with a yellow number circle in place of the product picture | `cards`: flex wrap, space-around, side margins 100px |
| Earn by introducing supermarkets; Sold near you | `About` band (full-width `#FFF6D6`, picture or card on one side, label, heading and text on the other) | the formula card takes the picture's place on For distributors |
| Our products (For supermarkets) | `ProductsScroller` (46px heading, round yellow arrow, a row of product cards that scrolls sideways) | the same product cards and pictures |
| Buttons | `about__button` (brown pill with a yellow circle icon) and `contact__button` (yellow pill with a white circle) | |
| Closing call to action ("Ready to start?", "Interested? Tell us about your store.") | `Contact` block (brown, 40px radius, 58px white text, yellow pill button) | |
| Margins and phones | the site's 100px side margins on desktop, 48px under 1025px, 20px and stacked under 650px (the site's 649px breakpoint) | one responsive layout, never drawn across the whole screen; content stops at 1440px |

Where To Buy is **not** a pattern for these pages. In the mockups the desktop and phone frames of each page are the same responsive file.

**Animation when reusing.** Some of these components carry their own `data-aos` today: `ProductsScroller`'s heading (`fade-right`), `WhyCard` (`flip-right` on the whole card), `Card` (`fade-up` on the whole card) and the `About` section (`fade-up-left`). On the new pages use their markup and CSS, but only §1's items animate: the heading and whole cards stay still (except the Our products tiles, which slide in whole from the left, §1), and the icon circle, picture or button inside them carries the animation. Do this with a prop or a page-level wrapper, without changing how Home, Our Products and About Us animate.

### 2.2 For distributors (`/distributors`)

Order and wording from PRD FR-40.

| Section | Desktop (1025px and wider) | Phone and tablet (below 1025px) |
|---|---|---|
| Page top (About Us style, §1) | Title "Become a Charis distributor" 64px Nunito 900 on the left, lead text 18px with "or" in bold (PRD FR-40), two buttons side by side: **Become a distributor** (brown) and **Distributor sign in** (outlined). On the right the father-and-son photo (`apps/website/src/assets/About.png`) cropped into the same yellow-ringed circle as For supermarkets (22px `--charis-yellow` ring, white gap, thin outer ring), fading up | Photo circle first (260px), then title 40px, text, buttons full width and stacked |
| Two ways to earn | Below 1025px the two cards stack, with the "or" circle between them, as on phones. From 1025px: two equal cards side by side (yellow icon circle: `BsBoxSeam`, `FaHandshake`; a 14px uppercase "Way 1" / "Way 2" label; a 24px title; body; a "Read more" link to its section below), with a 56px brown circle reading "or" in `--charis-yellow` Nunito 900 between them. Under them a cream pill, 20px Nunito 700, "Do one, or do both. It's up to you." | Cards stacked with the "or" circle (48px) centred between them; the pill below |
| How it works | Six numbered steps, three per row | Stacked list |
| Earn by introducing supermarkets | Two columns: steps on the left; on the right a cream card "How you earn" showing the formula as words: "(Supermarket price − distributor price) × quantity invoiced, for each product, − your share of delivery = what you earn on each order" with "(a product sold at or below the distributor price earns nothing)" under it (no numbers), and the note about returns. Button **Call or message Charis** (outlined) | One column; the card after the steps |
| Who can apply | "Anyone can become a Charis distributor. Apply, and once Charis approves you, all you need to do is order and pay, or introduce us to a supermarket." in a slim white card with a yellow left border (4px) | Same |
| Questions | Accordion: each question a 20px Nunito 700 button with a chevron; the answer 16px below; buttons from the answer at the end. Live from the answers list (PRD FR-40, AC-40.3); the whole section, heading included, appears only once the answers have loaded (nothing, not even a placeholder, before), and is left out when there are none or they can't load | Same, full width |
| Closing band | "Ready to start?" with **Become a distributor** | Button full width |

The minus signs in the formula card are the "−" character used as a maths sign, not a dash in a sentence.

### 2.3 For supermarkets (`/supermarkets`)

Order and wording from PRD FR-41.

| Section | Desktop | Phone |
|---|---|---|
| Page top (About Us style, §1) | Title "Stock Charis Foods in your store" on the left, lead text, one brown button **Contact us about stocking Charis**. On the right the family breakfast photo (`HomeImage2.png`) cropped into a circle with a 22px `--charis-yellow` ring and a thin outer ring, as About Us's photo | Photo circle first (260px), then title 40px, text, button full width |
| Our products | The site's `ProductsScroller` (§2.1a): a row of the five product cards that scrolls sideways inside itself, each linking to its product page | Same; only the row scrolls, never the page (AC-41.3) |
| How supplying works | Four numbered steps in a row | Stacked |
| Already sold near you | The About band: a picture on one side (it fades up, §1), one line and an outlined **Find shops on Where To Buy** button on the other | Picture above, button full width |
| Closing band | "Interested? Tell us about your store." with the brown Contact button | Full width |

### 2.4 Menu and footer

- **Header menu** (owner, 6 December 2026: "it should be distributor and supermarkets there thats it"): Home, Our Products, About Us, Where To Buy, **Distributors**, **Supermarkets**, then the Get In Touch button, with no sign-in link and no Become a distributor (PR #49 removes it). The menu keeps its existing sizes and styles (no new underline or font size); below 1025px the phone menu lists the items in the same order. With seven items the full menu shows from 1025px up and the phone menu (☰) below 1025px (owner, 6 December 2026, "Phone menu below 1025px"; only the menu rules move from Header.css's 649px block to 1024px; the logo size, width, padding and margin stay as they are), so PR 1 checks the phone menu at 375, 650, 768 and 1024px and measures the full menu at 1025, 1280, 1440 and 1920px; if the seven items don't fit on one line at any of those, the phone menu's breakpoint moves up to the narrowest width where they fit (menu rules only), and the screenshots go on PR 1 for the owner (the team's choice under the owner's later "answer all your own questions", replacing "Measure first, then ask"). Built in PR 1 at 1200px (`MENU_BREAKPOINT`), because the seven items don't fit on one line at 1025px.
- **Footer: the website's existing footer** (`apps/website/src/components/Footer`; owner, 6 December 2026: "use the correct footer"): logo, "Charis Foods" and "Functional and wholesome foods."; Discover (the five products); Company; Social (yellow round Instagram, Facebook and Twitter icons); and the copyright line. The one change: Company becomes About Us, Blog, Where To Buy, **Distributors** (to `/distributors`), **Supermarkets** (to `/supermarkets`), Become a distributor (still the portal register page), Contact Us, in the same link style, and from launch step 9 **Distributor sign in** (the portal sign-in page) after Become a distributor. No new footer column.

## 3. Ask Charis

### 3.1 The button

- The website's pill button, as `about__button`: brown (`--charis-brown`) with a 48px `--charis-yellow` circle holding a brown speech-bubble icon, and the words "Ask Charis" in white Nunito 700 16px. Fixed bottom right, 28px from the edges, with the site's soft shadow. On phones (under 650px) only the round icon shows, 16px from the edges. It never animates. While the box is open the same pill shows an X and the word "Close" (owner, 6 December 2026: "what about the chat", after the page rebuild in the site's own style; the button was missing from the rebuilt pages).
- Accessible name "Ask Charis, open questions". Focus ring as every button (2px `--charis-brown`, 2px offset; on brown, the ring is `--charis-yellow`).
- On phones it sits above the browser's bottom bar (`env(safe-area-inset-bottom)` added). It never covers a page's main button (PRD FR-43). The main buttons carry `data-bottom-cta`: on For distributors the hero's Become a distributor and Distributor sign in and the closing Become a distributor; on For supermarkets the hero's and the closing Contact us about stocking Charis; on Contact, Send for each form; on Where To Buy, Search; on Home and About Us, the hero buttons. While one is in view (an IntersectionObserver) the button moves up just enough to clear every one in view that it would overlap (at least 72px, with no transition, so it is in place on the next frame), and on phones the two new pages' closing blocks also leave 96px below their button. PR 3 (which builds the button) tests at 375px, sweeping the scroll in steps of 20px or less past each `data-bottom-cta`, that, once each step has settled (two animation frames), the button's box never meets it. Other buttons, such as Where To Buy's wrapped town chips, may sit under it briefly as the visitor scrolls.

### 3.2 The box (desktop)

- **Website look** (6 December 2026), matching the mockups.
- A panel 380px wide, up to 600px tall (never taller than the window minus 48px), anchored bottom right above the button; white, the site's 40px corners, `--shadow-card`.
- **Header**: 56px, `--charis-brown` background, white Nunito 700 18px "Ask Charis", the Charis logo mark in a white circle at the left, a white X button (44px target) at the right, accessible name "Close Ask Charis".
- **Conversation**: scrolls; 16px padding.
  - Charis's messages: left, `--charis-cream` background, `--text-strong` 16px, 24px radius with the bottom-left corner 6px.
  - Visitor's messages: right, `--charis-brown` background, white 16px, bottom-right corner 6px.
  - Buttons under an answer: the site's brown pills with a 34px `--charis-yellow` circle and arrow, white 15px Nunito 600 text, at least 44px tall, wrapping.
  - Suggested questions and "Did you mean" items: white pills (1px `#DCDCDC`, fully rounded) with a small yellow dot, one per line, full width, left-aligned text, at least 44px tall.
  - A live shops answer shows up to three small rows (shop name 16px bold, area and town 14px `--text-body`) inside the message, then **See all shops**.
- **Typing area**: pinned to the bottom, 1px `--border` top line; a visible label "Type your question" (13px Nunito 700, `--text-strong`) above a 16px text field, placeholder "e.g. How do I become a distributor?" in `--text-body`; a 46px `--charis-yellow` round Send button with a dark arrow (like the products scroller's arrow), accessible name "Send".
- A small line under the field, 13px `--text-body`: "Answers come from Charis. Ask Charis is not a person. Questions we can't answer clearly are kept for about 90 days to improve our answers. Don't include personal details." (owner, 6 December 2026, with "clearly" and "about" added by the team, PRD §11).

### 3.3 The box (phone, ≤649px)

- Opens full screen (fixed, `100dvh`), header as desktop, conversation fills the space, typing area pinned to the bottom above the keyboard.
- The page behind does not scroll while it is open; closing returns to the same scroll position. A button or link in the box that opens another page of the site closes the box (the conversation is kept).

### 3.4 States

| State | What shows |
|---|---|
| First open | Greeting, then "Popular questions" and up to 6 suggested questions (the heading is left out when none is suggested) |
| Loading answers | Three grey bars in place of the suggestions for up to 8 seconds, then the suggestions or, if the answers haven't arrived or failed, the can't-load state. A question sent meanwhile shows under it with "Loading answers…" and is answered when they arrive. A failed later refresh keeps the answers already loaded |
| Answer | The question (right), the answer (left), its buttons |
| Did you mean | "Did you mean:", up to 3 question pills, and **Contact us** |
| Price question | Fixed price answer (PRD FR-44) with **Become a distributor**, **Distributor sign in** and **Contact us about stocking Charis** |
| Live shops | "There are 9 shops that sell Charis Foods in Port Harcourt, Rivers.", three shop rows, **See all shops** |
| Live shops, one | "There is 1 shop that sells Charis Foods in …", one row, **See all shops** |
| Live shops, state instead | "We don't have shops in Ikeja yet. There are 4 in Lagos State.", up to 3 rows, **See all shops** |
| Shops lookup failed | "Couldn't look up shops right now." with **See all shops** (to Where To Buy on that place); nothing is recorded |
| Looking for shops | "Looking for shops…" under the question while the shop search runs (at most 8 seconds) |
| Live shops, none | "We don't have shops in Kano State yet." with **Contact us** and **Become a distributor** |
| Live shops, more than one place | "Surulere matches more than one place. See them on Where To Buy." with **See all shops** |
| Answer no longer there | A pressed pill whose answer was switched off: "That answer isn't available any more." with **See common questions** |
| Live products | The "What products do you make?" answer's own text, then the product names as pills linking to each product page (`show_products`) |
| No match | "Sorry, I don't have an answer for that yet." with **Contact us** and **See common questions** |
| Can't load | "Ask Charis isn't available right now." with **Try again** and **Contact us**; Try again, or opening the box again, tries once more |
| Empty Send | Nothing is sent; the field shows "Type a question first." under it |

### 3.5 Behaviour

- Opening moves focus to the text field; Escape or X closes and returns focus to the button.
- The conversation (`role="log"`, `aria-live="polite"`) announces each new Charis message.
- A suggested or "Did you mean" pill shows its own answer directly, without matching its words again; pressed twice, it shows the answer twice.
- No typing indicator delay: answers appear at once (no pretend "thinking").
- Motion: the panel fades and rises 8px in 150ms; none when the visitor prefers reduced motion.

## 4. Staff admin: Website answers

Admin layout as every section (yellow staff strip, brown bar, grey work surface; `docs/DESIGN.md` §8). New menu item **Website answers** after Outlets.

### 4.1 List (`/website-answers`)

- Title "Website answers", an **Add answer** brown button, and a **Questions with no answer (12)** link.
- Filters: Topic (select), Show (All, On, Off, Suggested), search "Search questions and answers" (matches the main question, other ways and the answer text; Show Suggested lists only answers that are on).
- Table: Main question, Topic, Suggested (shows "Suggested 1" to "Suggested 6" in order, only for answers that are on), Status (On / Off badge, the existing neutral and success badge styles), Last changed. Click a row to edit.
- Phone: rows become cards with the same fields.

### 4.2 Add / edit (`/website-answers/new`, `/website-answers/:id`)

Two columns on desktop, form left about 60%, **live preview** right (the box's message bubble and buttons as the visitor sees them). On phone one column, preview behind a **Preview** button (as Phase 2's outlet form).

Form, in order:
1. **Main question** (text field, counter "84 / 120").
2. **Other ways people ask** (one per line in a text area, help "Up to 10, one per line. For example, on two lines: become a distributor / how to join" (a comma does not split phrases)).
3. **Answer** (text area, counter "/ 600", help "Plain text. No prices, no phone or bank numbers (write dates with the month as a word). Use the buttons below for links.").
4. **Buttons** (two selects, each with "None" and the fixed list from PRD FR-45).
5. **Topic** (select, with no topic chosen on a new answer; help "Up to 6 answers that are on can be Distributors. They show on the For distributors page.").
6. **Show as a suggested question** (tick) and **Order** (number, shown only when ticked; help "Up to 6 suggested questions show when the box opens. When all six numbers are in use, untick another suggested answer first to free its number.").
7. **Status**: On / Off (radio). A new answer starts On and not suggested.
8. Footer bar: **Save** (brown), **Cancel**; on an existing answer also **History** (read only). After a save the form returns to the list with "Saved. Visitors see this within 10 minutes."; Cancel with unsaved changes asks "Discard what you typed?" first.

Errors beside the field, as everywhere: "Write the main question", "Don't put prices on the website.", "Don't put bank account or phone numbers here, and write dates with the month as a word. Bank details come only from the invoice.", "Another answer already has this question.", "Only 6 answers can be suggested. Untick one first.", "That number is used by another suggested answer. Untick it first, or choose a number nobody uses.", "Order must be 1 to 6.", "The For distributors page shows at most 6 answers. Switch one off or choose another topic." (beside Topic), "Each way of asking needs a real word, not just words like 'how do I'." (and beside Main question: "The main question needs a real word, not just words like 'how do I'.") (beside the field holding it), "Keep each way of asking to 2 to 80 characters.", "Up to 10 ways of asking.", "Keep the answer to 600 characters.", "Keep the main question to 3 to 120 characters.", "Write the answer.", "Choose two different buttons, or None for one."; anything else: "That didn't save. Try again." A refused save always keeps everything typed in the form. Above the form when someone else saved first: "{name} changed this answer at {time}. Reload to see their change before saving yours." with **Show their version** (opens it beside the form without clearing what was typed) and **Use their version** (replaces the form, after a confirm: "Replace what you typed with their version?").

### 4.3 Questions with no answer (`/website-answers/unanswered`)

- Empty states: the answers list with no match for its filters shows "No answers match.", and this list with nothing kept shows "No questions waiting." Write an answer on a row that has gone shows "That question has already been cleared." and returns to the list.
- Table: What visitors typed, Times asked, Last asked; sorted by times asked, most first, then newest last asked; the 500 most asked show, with "Showing the 500 most asked" when more are kept. Only texts first asked in the last 90 days show.
- Each row: **Write an answer** (opens Add answer with the text in Main question, cut to 120 characters; saving removes the row) and **Dismiss** (a plain text link, set apart from the Write an answer button). Above the table, **Dismiss all** with a choice of All, Older than 1 day, Older than 7 days or Older than 30 days (Older than 30 days chosen to start with), and a confirm that names the choice ("Dismiss every question last asked 7 days ago or more? This can't be undone.", or "Dismiss every question in the list? This can't be undone." for All), then "Dismissed {n} questions." with the number the function returns.
- A note at the top: "Hidden after 90 days and then deleted. Only the typed words are kept, nothing about the visitor." and the count "{n} of 5,000 kept". When 5,000 are kept, a yellow notice: "The list is full, so new questions aren't being kept. Dismiss old ones to make room."

## 5. Accessibility checklist for this phase

- One `h1` per page; sections use `h2`; accordion questions are buttons with `aria-expanded`.
- Every button and link in the page's own content and in Ask Charis at least 44px tall on phones (the shared header and footer stay as on the other pages); text never below 16px in fields.
- Ask Charis: keyboard only works end to end; `role="dialog"` with `aria-modal="true"` on phones only (full screen); on desktop a non-modal `role="complementary"` region labelled "Ask Charis" so the page stays usable; new messages announced through `role="log"`.
- Colour contrast AA; no meaning by colour alone.
- Reduced motion respected.
- Pages tested at 375px and 1440px, explicitly headless, with no side scroll.

## 6. New styles (approved by the owner, 6 December 2026)

| # | Style | Where |
|---|---|---|
| P4-1 | The new page top for For distributors and For supermarkets, as drawn on the canvas: About Us's title and photo placement, plus a small label, the page's buttons and the yellow-ringed photo, which About Us does not have | §1 |
| P4-2 | Numbered step circles (yellow, number in Nunito 900) | §2.1 |
| P4-3 | Cream "How you earn" formula card | §2.2 |
| P4-4 | Slim card with a 4px yellow left border | §2.2 |
| P4-5 | FAQ accordion | §2.2 |
| P4-5a | "Two ways to earn" cards with the round "or" between them | §2.2 |
| P4-6 | Withdrawn 6 December 2026: the existing footer is used unchanged | §2.4 |
| P4-7 | Ask Charis button (brown pill with a yellow circle; round icon on phones) | §3.1 |
| P4-8 | Ask Charis panel, message bubbles and pills | §3.2 |
| P4-9 | Admin Website answers screens with live preview | §4 |

## 7. Mockups

`docs/phase-4/mockups/` holds the screens, saved from the Claude Design canvas "Charis Phase 4: Distributors, Supermarkets, Ask Charis". Its README lists each screen. Where a mockup and this document differ, this document wins on wording and behaviour, and the mockup on layout. The pictures, shop names and counts in the mockups are examples.
