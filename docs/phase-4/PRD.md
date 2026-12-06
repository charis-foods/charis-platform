# Charis Website: Distributor and Supermarket Pages, and Ask Charis (Phase 4)

**Product Requirements Document** | Draft v2 | 6 December 2026 (v2: the owner accepted every answer in §12, "Accept all suggestions"; ready to build, `docs/phase-4/ARCHITECTURE.md`)
**Read with:** `docs/PRD.md` (Phase 1, distributor portal), `docs/phase-2/PRD.md` (Where To Buy), `docs/phase-3/PRD.md` (supermarket orders and distributor earnings), `docs/DESIGN.md` (styles), `docs/phase-4/DESIGN.md` (screens for this phase), `docs/phase-4/mockups/`

**Decision** marks something the owner has agreed. **Proposed** marks a recommendation waiting for the owner. The owner's open questions are collected in §12; nothing marked Proposed is built until it is answered.

---

## 1. Product objective

Explain on the public website what it means to work with Charis, and answer visitors' common questions without a person and without a running cost.

The owner, 6 December 2026:
- "can we build a simple assistant on the website that answers questions.. not with extra cost.. is that possible?" and "can the answers come from our db"
- "things like tell me about beig a distributor. what if i introduce a supermarket do i make money? how do i make money or get paid if i introduce a supermarket? can i buy in quantity andresell"
- "we also need a distributor page and supermarket that explains what it is to be a distributor, pay and order in bulk and resell, introduce charis to supermarkets and make money as the middle man.. then we need a page for supermarket , if you want charis products and you are interested then contact us on the contact page.."

Phase 4 has three parts:

1. **For distributors** (`/distributors`): what a Charis distributor is, how to apply, ordering in bulk and reselling, paying and delivery, and earning as the middleman by introducing supermarkets.
2. **For supermarkets** (`/supermarkets`): why stock Charis Foods, how supplying works, and one clear next step: the Supermarket form on the Contact page.
3. **Ask Charis**: a small question-and-answer box on every website page. It answers from a list of answers kept in the Charis database, which staff manage in the admin, and from data the website already shows (shops and products). It is not an AI and costs nothing to run.

**Proposed outcomes** (the owner sets any targets): more distributor applications that arrive already knowing how ordering and payment work; more supermarket enquiries through the Contact page; fewer calls asking the same questions.

## 2. Words used in this document

| Word | Meaning |
|---|---|
| **Visitor** | Anyone on the public website. Never signed in. |
| **Ask Charis** | The question-and-answer box on the website (FR-43). |
| **Answer** | One entry staff write in the admin: a main question, other ways people ask it, the answer text and up to two buttons (FR-45). |
| **Live answer** | An answer the box builds from public data at the moment it is asked: shops in a place (from Where To Buy) or the list of products (FR-44). |
| **Suggested question** | A question shown as a button in the box before the visitor types. |
| **Unmatched question** | Something a visitor typed that no answer matched (FR-46, Proposed). |

## 3. Scope

| Area | In Phase 4 | Later, or never |
|---|---|---|
| For distributors page | New page `/distributors` with the sections in FR-40 | Video, testimonials from real distributors |
| For supermarkets page | New page `/supermarkets` with the sections in FR-41 | Supermarkets ordering or signing in online (Phase 3 "Later") |
| Navigation | Links to both pages from the website menu, footer and related pages (FR-42) | |
| Ask Charis | Box on every website page; suggested questions; typed questions matched to answers; buttons to the right page; "I don't know that yet" with Contact | Talking to a person in the box; WhatsApp hand-off; other languages |
| Answers | Kept in the database, managed by staff in the admin (FR-45) | Answers per state or per distributor |
| Live answers | Shops in a place, and the product list, from data the website already reads (FR-44) | Stock levels, delivery dates for an order |
| Unmatched questions | **Proposed:** staff can see what visitors asked that had no answer (FR-46) | |
| Paid AI | **Not in Phase 4.** No AI service, no per-question cost (owner: "not with extra cost") | A paid AI only if the owner asks later |

## 4. Roles and permissions

As in earlier phases, there is one staff role, **admin**, and admins need their second factor (ARCHITECTURE §5.4).

| Capability | Visitor | Distributor (portal) | Admin |
|---|---|---|---|
| Read the two new pages | Yes | Yes | Yes |
| Use Ask Charis | Yes, no sign-in | Yes | Yes |
| Add, edit, order and switch off answers | No | No | Yes |
| See unmatched questions (Proposed) | No | No | Yes |

## 5. Content rules (every page and every answer)

- **Decision (owner rule, Phase 1):** **no prices** on the website. Prices, margins, the supermarket price and distributor earnings in naira are never shown. An answer about price says to register as a distributor (prices are shown after approval).
- **Decision (owner, 6 December 2026):** **no shop contact details.** A live answer about shops shows names, addresses and a link to Where To Buy, never a phone, WhatsApp, email or website (`docs/phase-2/PRD.md` §5.5).
- **No private data.** Ask Charis reads only what signed-out visitors can already read. It never reads orders, distributors, supermarket accounts, payments or payouts.
- **Facts come from Charis.** Minimum quantities, delivery times, delivery areas and terms are written by Charis staff, never invented.
- **No long dashes** in anything a visitor sees, including answers loaded by a migration or seed (CLAUDE.md "No long dashes"). Staff-typed answers are shown as typed.
- **Plain English**, short sentences, and one clear next step at the end of each section and answer.

Facts the owner gave on 6 December 2026, used in the pages and starting answers:

| Topic | Owner's words | How the website says it |
|---|---|---|
| Delivery time | "7 days or less depending on delivery time and order quantity, so we advice you order early" | "Delivery takes up to 7 days after we confirm your payment, sometimes less, depending on where you are and how much you order. We advise ordering early." |
| Minimum orders | "yes products have minimums" | "Each product has a minimum order, which you'll see when you order." No numbers on the website. |
| Supermarket introductions | "dristibutors call charis and strike a deal then charis will update once we get the first orders" | "Call Charis to tell us about the supermarket and agree a deal. Once its first orders come in, we link that branch to you, and you earn on every order Charis delivers to it." |

## 6. Website pages

### FR-40: For distributors page (`/distributors`)

A visitor understands what a Charis distributor does, what they earn from, and how to start.

Sections, in this order:

1. **Hero.** Title "Become a Charis distributor". One line: "Buy Charis Foods in bulk at distributor prices and resell in your area, **or** earn by bringing Charis to supermarkets. Do either, or both." (**Decision**, owner, 6 December 2026: "This should be or....  and earn by bringing Charis to supermarkets. we want people to know they can do either or both... it has to be clear".) Buttons: **Become a distributor** (portal register page) and **Distributor sign in** (portal sign-in page).
2. **Two ways to earn with Charis.** Two cards side by side with an "or" between them: *Way 1: Buy in bulk and resell* (order cartons and packs at distributor prices, pay, and sell on at your own price) and *Way 2: Bring Charis to supermarkets* (introduce a supermarket; Charis supplies it and you earn on every order as the middleman, with no stock to buy). Under them: "Do one, or do both. It's up to you." It must be clear a visitor can do either one, or both (owner).
3. **How it works.** Numbered steps: (1) Apply online: tell us about your business and where you are. (2) Charis reviews your application. (3) Once approved, see prices and order in your distributor account; each product has a minimum order. (4) Pay by bank transfer using your invoice and upload your receipt. (5) We confirm your payment and deliver within 7 days, sometimes sooner, depending on where you are and how much you order, so order early. (6) Resell.
4. **Earn by introducing supermarkets.** How it works in steps: (1) Call Charis about the supermarket and agree a deal. (2) After its first orders, Charis links that branch to you. (3) On every order Charis delivers to it, you earn the difference between the supermarket price and the distributor price, less any share of the delivery cost agreed with you. (4) Once the supermarket has paid that invoice in full, Charis calls you on your trusted number and pays into the bank account saved in your account. (5) Follow your supermarkets, earnings and payouts under "My supermarkets". A short note: returned goods reduce the earnings on that order. Button: **Call or message Charis** (Contact page).
5. **Who can apply.** "Anyone can become a Charis distributor. All you need to do is order and pay, or introduce us to a supermarket." (**Decision**, owner, 6 December 2026: "this is wrong Anyone in Nigeria with a business that can receive deliveries... anyone can we dont care..as long as you pay or introduce us".)
6. **Questions.** Up to 6 answers from the answers list tagged *Distributors*, shown as an accordion. The same answers Ask Charis gives.
7. **Closing call to action.** "Ready to start?" with **Become a distributor**.

**Acceptance criteria**
- **AC-40.1:** The page shows no price, margin, earning amount in naira or minimum quantity number.
- **AC-40.2:** Become a distributor goes to the portal register page; Distributor sign in to the portal sign-in page; both use the one sign-up address constant the website already has (`apps/website/src/distributorSignUp.ts`, extended for sign-in).
- **AC-40.3:** The Questions section shows only answers that are switched on and tagged Distributors, in staff's order; if none, the section is left out.
- **AC-40.4:** The page works at 375px with no side scroll, every button at least 44px tall, and headings in order (one `h1`).
- **AC-40.5:** Page title "Become a Charis distributor | Charis Foods".

### FR-41: For supermarkets page (`/supermarkets`)

A supermarket owner or buyer understands that Charis supplies shops and knows exactly how to get in touch.

Sections:

1. **Hero.** Title "Stock Charis Foods in your store". One line: "Wholesome breakfast and family foods your customers already ask for." Button: **Contact us about stocking Charis**, to `/contact?type=supermarket` (opens the Supermarket choice of the Contact form, as built in PR #38).
2. **Our products.** The product range, with a picture and name each, linking to the existing product pages. No prices.
3. **How supplying works.** Short steps: (1) Tell us about your store using the Supermarket form. (2) Charis calls you to agree products and quantities. (3) We deliver to your branch and send the invoice. (4) Pay by bank transfer, cash or cheque. **Proposed:** whether to say publicly that supermarkets pay after delivery (Phase 3 rule); see Q6.
4. **Already sold near you.** One line and a button to Where To Buy.
5. **Closing call to action.** "Interested? Tell us about your store." with the same Contact button.

**Acceptance criteria**
- **AC-41.1:** Every Contact button opens `/contact?type=supermarket` with the Supermarket form showing.
- **AC-41.2:** No prices, no other shops' contact details.
- **AC-41.3:** 375px, 44px buttons, one `h1`, as AC-40.4. Page title "Stock Charis Foods in your store | Charis Foods".

### FR-47: Page tops in the About Us style (both new pages and Where To Buy)

The owner, 6 December 2026: "i dont like this headers with the images on where to buy and distributor etc.. it should look like about us.. with the scrolling effects and all.."

- **Decision:** For distributors, For supermarkets and Where To Buy open like the About Us page: a large title, text and buttons on the left, with no cream band and no product pictures in the corners. For distributors and For supermarkets have a photo in a yellow-ringed circle on the right; Where To Buy has no picture. Only pictures, buttons and text that works as a design element (numbered circles, icon circles, the round "or", the formula card) animate as they come into view; plain text never animates. Where To Buy has no picture at its top, and its shop-card logos and Get directions buttons animate (owner, 6 December 2026: "what i meant is that not everything on the page should be animated.. pictures can be animated and buttons.. texts dont animate.. except its text that look like designs.. we just ahve to be smart with it", and "remove that funny header image and maybe no image on it"). Details in DESIGN §1 and §2.5. Details in DESIGN §1 and §2.5.
- Where To Buy keeps its search, results and cards exactly as built in Phase 2; only its top changes. `docs/phase-2/DESIGN.md` §2.1 is updated to point here when this is built.

**Acceptance criteria**
- **AC-47.1:** None of the three pages shows the cream band or corner product pictures.
- **AC-47.2:** Only the items listed in DESIGN §1 animate (pictures, buttons, design-like text); no heading, paragraph or other plain text animates; nothing moves when the visitor prefers reduced motion.
- **AC-47.3:** On Where To Buy the search field is still the first field on the page and visible without scrolling at 375px and on desktop.

### FR-42: Getting to the pages

- **Proposed:** the menu gains **Distributors** and **Supermarkets**, after Where To Buy, on desktop and in the phone menu. See Q1 for other options.
- The website's existing footer is used unchanged on both pages (owner, 6 December 2026: "use the correct footer"); its Company **Distributors** link goes to `/distributors` instead of Where To Buy (**Proposed**, Q15).
- The Contact page's Distributor choice keeps going to the portal register page (PR #38); the Supermarket choice keeps its form. **Proposed:** a line under the switch, "New to Charis? Read about becoming a distributor" linking to `/distributors`.
- Where To Buy's "We don't have shops for … yet" state keeps its Contact us and Become a distributor buttons; **Proposed:** Become a distributor links to `/distributors` instead of straight to the portal (Q2).
- Both pages are added to the website's list of real pages (ARCHITECTURE §2 lists `/`, `/about`, `/where`, `/contact`, `/product/...`); that ARCHITECTURE change needs the owner's yes.

## 7. Ask Charis

### FR-43: The box

- A round **Ask Charis** button sits at the bottom right of every website page (not the portal or admin). It never covers a page's main button on a phone (see DESIGN §3.1).
- Pressing it opens the box: a panel on desktop, full screen on a phone. It opens with a greeting, "Hi, I'm Ask Charis. I can answer common questions about Charis Foods.", up to 6 suggested questions as buttons, and a text field "Type your question".
- A visitor presses a suggested question or types one and presses Send. The box shows the question, then the answer, then up to two buttons (for example **Become a distributor**, **Find shops**). Earlier questions stay above while the box is open.
- If nothing matches, the box says "Sorry, I don't have an answer for that yet." with buttons **Contact us** and **See common questions** (which shows the suggested questions again).
- If two or three answers are close, it says "Did you mean:" with those questions as buttons.
- The box remembers the conversation while the visitor moves between pages, until they close the tab. Nothing is saved on the server except unmatched questions if FR-46 is approved.
- Close (X) and the Escape key close the box and return focus to the Ask Charis button.

**Acceptance criteria**
- **AC-43.1:** Works with a keyboard alone: Tab reaches the button, Enter opens, focus goes to the text field, Escape closes.
- **AC-43.2:** New answers are announced to screen readers (`aria-live="polite"`).
- **AC-43.3:** At 375px the box is full screen with no side scroll, the text field stays above the phone keyboard, and every button is at least 44px tall.
- **AC-43.4:** If the answers can't be loaded, the button still opens the box, which says "Ask Charis isn't available right now." with Contact us. It never shows a technical error.
- **AC-43.5:** The box adds no AI service, no tracking and no cookies.
- **AC-43.6:** The page's own content loads first; the answers are fetched only when the box is opened for the first time.

### FR-44: How a question is answered

In this order:

1. **Price questions.** Any question about price, cost or how much (for example "how much is a carton of syrup") gets the fixed answer: "Prices are shown to approved distributors in their account. Register as a distributor to see them." with **Become a distributor**.
2. **Staff answers.** The text is matched against each switched-on answer's main question and other ways of asking (ignoring case, punctuation and small words such as "the", "a", "how", "do"). The best match is shown if it is clearly better than the rest; otherwise "Did you mean:" with up to 3.
3. **Shops in a place (live).** If the question names a town or state that Where To Buy knows ("where can I buy in Port Harcourt", "shops in Lagos"), the answer is built from the same public search as the Where To Buy page: "There are 9 shops that sell Charis Foods in Port Harcourt, Rivers." with up to 3 shop names and areas, and **See all shops** opening that place on Where To Buy. If the place has none: "We don't have shops in {place} yet." with **Contact us** and **Become a distributor**.
4. **Products.** "What products do you sell?" lists the products on the website's product pages, each linking to its page (builder's choice, ARCHITECTURE §6: the product pages are the website's own list).
5. **No match:** as in FR-43.

**Acceptance criteria**
- **AC-44.1:** A price question never shows a number, even if a staff answer mentions price.
- **AC-44.2:** A shops answer never shows a phone, WhatsApp, email or website.
- **AC-44.3:** Matching runs in the visitor's browser on the answers already loaded; each question makes at most one call to the database (only for a live shops answer).
- **AC-44.4:** Typed text longer than 200 characters is cut to 200 before matching.

### FR-45: Website answers in the admin

A new admin section, **Website answers**.

- **List:** every answer with its main question, topic, on or off, suggested or not, and last changed date. Filter by topic. Search.
- **Add or edit:**
  - **Main question** (required, up to 120 characters).
  - **Other ways people ask** (up to 10 short phrases, each up to 80 characters).
  - **Answer** (required, up to 600 characters, plain text, line breaks kept; no links typed into the text).
  - **Buttons**: up to two, each chosen from a fixed list: Become a distributor, Distributor sign in, Contact us, Contact us about stocking Charis, Where To Buy, For distributors page, For supermarkets page, Our products.
  - **Topic**: Distributors, Supermarkets, Products, Buying and delivery, About Charis, Other.
  - **Show as a suggested question** (tick), and order.
  - **On or off.**
  - A live preview of how it looks in the box.
- **Rules:** an answer that mentions "₦" or a number followed by "naira" is refused with "Don't put prices on the website." (AC-40.1, §5). Two answers can't have the same main question.
- Every change is recorded (who, when, what changed), like outlets in Phase 2.

**Acceptance criteria**
- **AC-45.1:** Only admins can add, edit or switch off answers; the website reads only answers that are on.
- **AC-45.2:** A change shows on the website within the website's cache time (as Where To Buy).
- **AC-45.3:** No more than 6 answers can be suggested at once; the screen says so.
- **AC-45.4:** The admin works at 375px as other admin sections.

### FR-46: Unmatched questions (Proposed)

- **Proposed:** when nothing matches, the box sends the typed text (nothing else: no name, no address, no device details) so staff can see what people ask and add answers.
- An admin list **Questions with no answer** shows each text, how many times, and the last date, with **Write an answer** (opens a new answer with the text filled in) and **Dismiss**.
- Texts are deleted after 90 days. Texts that look like a phone number or email are not saved.
- A visitor can send at most 10 per hour, and the database keeps at most 5,000; beyond that new ones are dropped.
- See Q8: the owner decides whether to collect these at all.

## 8. Starting answers

Staff can change all of these in the admin. Drafted from the owner's words of 6 December 2026 and the Phase 1 and Phase 3 rules. **⚠️ needs the owner's confirmation before launch** (Q9).

| Topic | Main question | Answer | Buttons |
|---|---|---|---|
| Distributors | Tell me about being a distributor | A Charis distributor buys Charis Foods products directly from us at distributor prices and sells them on in their area, or earns by bringing Charis to supermarkets. You can do either, or both. Anyone can become one: all you need to do is order and pay, or introduce us to a supermarket. Register online, tell us where you are, and accept the terms. Charis reviews every application, and once you're approved you can see prices and place orders in your distributor account. | Become a distributor, For distributors page |
| Distributors | Can I buy in quantity and resell? | Yes, that's what distributors do. Once approved, you order at distributor prices and resell at your own price. Each product has a minimum order, which you'll see when you order. You pay by bank transfer using your invoice, upload your receipt, and we confirm the payment. Prices are shown only to approved distributors. | Become a distributor |
| Distributors | If I introduce a supermarket, do I make money? | Yes. Call Charis to tell us about the supermarket and agree a deal with us. Once the supermarket's first orders come in, we link that branch to you, and you earn on every order Charis delivers to it. | Contact us, For distributors page |
| Distributors | How do I get paid for a supermarket I introduce? | For each order to a branch linked to you, you earn the difference between the supermarket price and the distributor price, less any share of the delivery cost agreed with you. Your earnings become due once the supermarket has paid that invoice in full. Charis then calls you on your trusted phone number to confirm, and pays into the bank account saved in your distributor account. You can follow your supermarkets, earnings and payouts under "My supermarkets". If goods are returned, your earnings on that order go down to match. | For distributors page |
| Buying and delivery | How long does delivery take? | Delivery takes up to 7 days after we confirm your payment, sometimes less, depending on where you are and how much you order. We advise ordering early. | Become a distributor |
| Buying and delivery | Is there a minimum order? | Yes. Each product has a minimum order, which you'll see in your distributor account when you order. | Become a distributor |
| Buying and delivery | How do I pay? | When you place an order you get an invoice with Charis's bank details. Pay by bank transfer, then upload your receipt in your account. We check our bank and confirm your payment. | Distributor sign in |
| Buying and delivery | Do you deliver to my state? ⚠️ | We deliver to many states across Nigeria. When you register, choose your state and town, and we'll confirm. ⚠️ Charis to confirm the wording (Q10). | Become a distributor |
| Supermarkets | I own a supermarket. How can I stock Charis? | Tell us about your store using the Supermarket form on our Contact page, and we'll call you to agree products and quantities. | Contact us about stocking Charis, For supermarkets page |
| Products | What products do you make? | (Live answer: the products that are switched on.) | Our products |
| About Charis | Where can I buy Charis Foods? | (Live answer if a place is named; otherwise:) Find supermarkets and stores near you that sell Charis Foods on our Where To Buy page. | Where To Buy |
| About Charis | How do I contact Charis? | Use the Contact page to send us a message, or call or email us using the details there. | Contact us |

## 9. Notifications

None. Ask Charis sends no emails. The Contact page's existing forms are unchanged.

## 10. Release quality requirements

- Both pages and the box work at 375px and on desktop, with a keyboard and with a screen reader, to WCAG AA (as DESIGN §2).
- The box opens in under one second on a slow 3G phone after the first load; answers are cached as the Where To Buy data is.
- A direct database call from the internet can read only switched-on answers' public fields (question, other ways of asking, answer, buttons, topic, suggested, order) and cannot write anything, except unmatched questions if FR-46 is approved.
- Browser tests cover both pages, the box's suggested, typed, did-you-mean, price, live shops, live products, no-match and can't-load cases, and the admin section, on desktop and phone, explicitly headless.

## 11. Business decisions

| Decision | Status |
|---|---|
| A free assistant with no AI service | **Decided 6 Dec 2026** ("not with extra cost") |
| Answers kept in the database | **Decided 6 Dec 2026** ("can the answers come from our db") |
| Delivery wording "up to 7 days, sometimes less, order early" | **Decided 6 Dec 2026** |
| Products have minimum orders; no numbers shown | **Decided 6 Dec 2026** |
| Supermarket introductions: call Charis, agree a deal, linked after first orders | **Decided 6 Dec 2026** |
| Two ways to earn, either or both: buy in bulk and resell, or bring Charis to supermarkets ("This should be or....  and earn by bringing Charis to supermarkets. we want people to know they can do either or both... it has to be clear") | **Decided 6 Dec 2026** |
| Who can be a distributor: anyone, as long as they order and pay or introduce Charis to a supermarket ("this is wrong Anyone in Nigeria with a business that can receive deliveries... anyone can we dont care..as long as you pay or introduce us") | **Decided 6 Dec 2026** |
| No prices, no shop contact details | **Decided** (Phase 1 rule; 6 Dec 2026) |
| Everything in §12 | **Decided 6 Dec 2026** ("Accept all suggestions") |

## 12. Questions for the owner

**Answered 6 December 2026:** the owner accepted every answer in the Proposed column ("Accept all suggestions"), so each Proposed answer below, and each **Proposed** rule elsewhere in this PRD, is now a **Decision**. Q4 was answered separately (anyone can apply).

| # | Question | Options | Proposed |
|---|---|---|---|
| Q1 | Where do the two new pages go in the menu? | (a) two new items "Distributors" and "Supermarkets"; (b) one item "Work with us" opening both; (c) footer and Contact page only | (a) |
| Q2 | Should "Become a distributor" buttons elsewhere on the website (Contact page Distributor choice, Where To Buy) go to the new `/distributors` page first, or straight to the portal register page as today? | (a) the new page first; (b) straight to register | (a) for Where To Buy; (b) for the Contact page, which you designed on 5 Dec |
| Q3 | Should distributors earn on a supermarket's first orders, before Charis links the branch? Today the system only counts orders after the link. | (a) no, only after linking, as today; (b) yes, which needs a change to Phase 3 | (a) |
| Q4 | Who can become a distributor? | **Answered 6 Dec 2026:** anyone; "as long as you pay or introduce us" (§11) | |
| Q5 | Delivery setting: the portal makes the earliest delivery date 7 days after payment is confirmed. To deliver sooner, lower it (for example to 1 or 2 days) and staff choose the date. Change it? | (a) lower it to __ days; (b) keep 7 | (a) 2 days, so "up to 7 days, sometimes less" is true |
| Q6 | On the For supermarkets page, may we say supermarkets pay after delivery (the Phase 3 rule)? | (a) yes; (b) no, just "we'll agree payment terms with you" | (b), safer in public |
| Q7 | Pictures for the two pages: use existing website photos, or will Charis supply photos of distributors, a warehouse or a supermarket shelf? | (a) existing photos; (b) Charis supplies new ones | (a) to start |
| Q8 | Ask Charis: collect questions it couldn't answer (FR-46), so staff can add answers? Only the typed text is kept, for 90 days. | (a) yes; (b) no | (a) |
| Q9 | Are the starting answers in §8 right? Change any wording, and add other questions people often ask you. | | |
| Q10 | Which states or areas does Charis deliver to? Or should the website just say "choose your state when you register and we'll confirm"? | | "choose your state and we'll confirm" |
| Q11 | Should Ask Charis appear on every website page, or only on Home, For distributors, For supermarkets and Contact? | (a) every page; (b) those four | (a) |
| Q12 | The button name: "Ask Charis", or something else (for example "Questions?", "Help")? | | "Ask Charis" |
| Q13 | Should the For distributors page show the distributor's earning formula ("supermarket price minus distributor price, less any delivery share"), or only "you earn on every order"? | (a) the formula, without numbers; (b) just "you earn" and "call us for details" | (a) |
| Q14 | Distributor sign in: the website menu has no sign-in link yet (launch step 9 adds one). Add "Distributor sign in" on the For distributors page now? | (a) yes; (b) no | (a) |
| Q15 | The footer's Company "Distributors" link goes to Where To Buy today. Point it at the new For distributors page, and add a "Supermarkets" link under it? | (a) Distributors to the new page, add Supermarkets; (b) Distributors to the new page only; (c) leave the footer exactly as it is | (a) |

## 13. Definition of done

A visitor on a phone opens the For distributors page, reads how ordering and supermarket earnings work, asks Ask Charis "can I buy in bulk and resell", gets the staff answer with Become a distributor, asks "where can I buy in Port Harcourt" and gets the shops from Where To Buy with no phone numbers, asks a price question and is told to register. A supermarket owner opens For supermarkets and reaches the Supermarket form. A staff member changes an answer in the admin and sees it on the website.

## 14. Architecture and design

Screens, styles and states are in `docs/phase-4/DESIGN.md`, and the mockups in `docs/phase-4/mockups/`. How it is built (the answers table, its access rules, the public read function, caching and tests) will be written in `docs/phase-4/ARCHITECTURE.md` once the owner has answered §12, and summarised in `docs/ARCHITECTURE.md` with the owner's yes.
