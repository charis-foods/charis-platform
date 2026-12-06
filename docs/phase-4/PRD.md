# Charis Website: Distributor and Supermarket Pages, and Ask Charis (Phase 4)

**Product Requirements Document** | Draft v40 | 6 December 2026 (v40: the team's recent choices listed in §11. v39: at most 6 Distributors answers that are on, so none drops off the For distributors page silently. v38: the long-number message names dates; a few price and registration-cost phrasings recorded as known limits. v37: the three answers await Charis or the owner's go-ahead; Contact us and Where To Buy hidden on their own pages. v36: three answers Charis must supply named as a launch gate; other forms of the joining words; a failed shop search has its own message. v35: "long" counts again; approval-time questions a known limit; Dismiss all names its choice. v34: shoppers asking which supermarket sells Charis reach Where To Buy; billing questions are not price questions; "long" is ignored in matching. v33: membership and fee questions are joining questions; billing questions (owe, balance, invoice, charged, refund) and other forms of the joining words (becoming, registered, signing, account) are not price questions, so they reach staff answers and are recorded; approval, registration and payment-time questions get the delivery answer until Charis supplies an approval time for a starting answer (a known limit; ignoring "long" broke delivery-time questions); "which supermarket sells" reaches Where To Buy; "how much do I receive" reaches the earnings answer; a town with no shops named alone; monthly counts at the month's last weekly look. v32: earnings on the invoiced quantity; the long-number rule in FR-45; town names as on Where To Buy; Where To Buy answer by town or state. v31: no bank account or phone numbers in answers; shop answers show names and areas; Tab stays in the phone box. v30: a state is named "{state} State" in the box; the admin counts the outcome. v29: a blank answer is refused; the outcome count sits in the weekly look; "sign in" and "log in" reach the joining answer; staff see a saved message. v28: earnings per product times quantity; the price answer says sign in once approved; who counts the outcome. v27: the minimum-order and payment answers say what applies to distributors and to supermarkets. v26: more price forms refused; payment questions skip the shop search; admin home deletion named. v25: what the server keeps names platform logs; the price answer's three buttons; payment terms agreed by phone. v24: the joining answer offers Distributor sign in; supermarket questions skip the shop search; launch checks in production; outcome counts tracked month on month. v23: the products answer offers Contact us; a question naming distributors skips the shop search. v22: "registration" reaches the joining answer; edits show within 10 minutes. v21: the supermarket price line fits Phase 3's one supermarket price list; the privacy line says about 90 days; one more way to ask how to pay; an outcome to watch. v20: every Where To Buy Become a distributor in AC-42.3; the privacy line's "clearly" marked as the team's; real-phone keyboard check; the calls outcome not measured. v19: staff opening the list deletes old questions again; the box line says "can't answer clearly"; every Where To Buy Become a distributor goes to `/distributors`; the plain price refusal. v18: one 90-day deletion rule; Did you mean offers Contact us and its recording is marked as the team's; payouts under Payouts; "Measure first, then ask" marked as superseded. v17: the team's choices are listed in §11; the supermarket earnings answer says while linked; Did you mean questions are recorded for staff. v16: the team's choices under the owner's "answer all your own questions": the earnings step says while the branch stays linked; more ways to ask about joining costs; an earnings phrase removed; AA contrast checked by hand. v15: two starting answers trimmed to the 600-character limit; one other way changed; the For supermarkets top line makes no claim about shoppers. v14: earnings, active and payout-call wording match Phases 1 and 3; the portal footer links switch on at launch. v13: "active after the first paid order" applies to buying and reselling only (owner); three other ways reworded so each reaches its own answer; empty Send ignored. v12: the owner's answers after the tenth review round: registering is free, active after the first paid order; "per"/"each" numbers of 100 or more count as prices; the menu is measured before merging; the portal strip unchanged. v11: after the ninth review round: the phone menu below 1025px (owner); "up to three" Did you mean; who decided what; more ways to ask about becoming a distributor. v10: the owner's answers after the eighth review round: the price answer gains a supermarket line; the For distributors page exception confirmed; prices stay blocked in answers but quantities are allowed; the flood limit accepted. v9: after the seventh review round: Ask Charis is on the website only (roles table); How do I pay uses the dealer reference and invoice number; approved, not registered; the button is a pill. v8: after the sixth review round: the shop search before the price check; up to six searches; the delivery and minimum-order answers shown on For distributors; the invoice reference in How do I pay. v7: after the fifth review round: the delivery answer says it is for distributor orders (Phase 3 has no 7-day minimum for supermarkets); answer buttons on the For distributors page; refresh and loading rules; button labels. v6: after the fourth review round, with the owner's answers: the approval step on Who can apply, Ask Charis's Become a distributor goes to the For distributors page, the 90-day line kept as worded; earnings only on new orders after the link. v5: after the third review round: Distributor sign in also in the footer from launch (owner, 6 December 2026, "Footer only" for sign in); For supermarkets steps say payment terms are agreed; matching for place-plus-distributor questions and "how much do I pay"; answers refresh after 5 minutes; a before-and-after check. v4: the header menu gains Distributors and Supermarkets with no sign-in link (owner, 6 December 2026: "it should be distributor and supermarkets there thats it"); payout wording matches Phase 3; matching, loading and unanswered rules tightened after the second review round. v2: the owner accepted every answer in §12, "Accept all suggestions". v3: the owner's answers after the five-reviewer review of 6 December 2026: delivery stays at least 7 days, the For distributors questions are live, the new pages go in the footer only, and the starting answers, the privacy line and the new styles are approved; the matching, price and unanswered rules made exact. Ready to build, `docs/phase-4/ARCHITECTURE.md`)
**Read with:** `docs/PRD.md` (Phase 1, distributor portal), `docs/phase-2/PRD.md` (Where To Buy), `docs/phase-3/PRD.md` (supermarket orders and distributor earnings), `docs/DESIGN.md` (styles), `docs/phase-4/DESIGN.md` (screens for this phase), `docs/phase-4/mockups/`

Every business choice in this PRD is a **Decision** by the owner (6 December 2026), except those §11 marks as the team's choices, made under the owner's "keep going on until it merges.. answer all your own questions". §11 lists them and §12 records how each question was answered. The limits and matching numbers (character limits, the 5,000 cap, the hourly limit, scores) are the team's design. There are no open questions. Three answer texts await Charis before launch, or the owner confirms launching without them (an approval time, a billing answer and a returns answer; ARCHITECTURE §9).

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

**Outcomes** (the owner sets any targets): more distributor applications that arrive already knowing how ordering and payment work; more supermarket enquiries through the Contact page; fewer calls asking the same questions. Phase 4 adds no tracking, and there is no before-launch baseline (the portal and these pages go live together). Fewer repeat calls is not measured in Phase 4. The one number to watch: Supermarket-form enquiries and new applications each month for the first three months after launch, each tracked month on month (the figure for a month is the one noted at its last weekly look, with the date) (counted by the admin during the weekly look and noted, dated, in the weekly-look log ARCHITECTURE §11 names), with no claim about cause (the team's choice under the owner's "answer all your own questions"). What staff can watch: month by month after launch, distributor applications (the admin's Applications) and Supermarket enquiries (Web3Forms emails). Phase 4 doesn't claim to cause any change in them. Questions with no answer (FR-46) is a to-do list for writing answers, not a measure: it falls whenever staff clear it.

## 2. Words used in this document

| Word | Meaning |
|---|---|
| **Visitor** | Anyone on the public website. Never signed in. |
| **Ask Charis** | The question-and-answer box on the website (FR-43). |
| **Answer** | One entry staff write in the admin: a main question, other ways people ask it, the answer text and up to two buttons (FR-45). |
| **Live answer** | An answer the box builds from public data at the moment it is asked: shops in a place (from Where To Buy) or the list of products (FR-44). |
| **Suggested question** | A question shown as a button in the box before the visitor types. |
| **Unmatched question** | Something a visitor typed that no answer matched (FR-46). |

## 3. Scope

| Area | In Phase 4 | Later, or never |
|---|---|---|
| For distributors page | New page `/distributors` with the sections in FR-40 | Video, testimonials from real distributors |
| For supermarkets page | New page `/supermarkets` with the sections in FR-41 | Supermarkets ordering or signing in online (Phase 3 "Later") |
| Navigation | Links to both pages from the website header menu, footer and related pages (FR-42) | |
| Ask Charis | Box on every website page; suggested questions; typed questions matched to answers; buttons to the right page; "I don't know that yet" with Contact | Talking to a person in the box; WhatsApp hand-off; other languages |
| Answers | Kept in the database, managed by staff in the admin (FR-45) | Answers per state or per distributor |
| Live answers | Shops in a place, and the product list, from data the website already reads (FR-44) | Stock levels, delivery dates for an order |
| Unmatched questions | Staff can see what visitors asked that had no answer (FR-46) | |
| Paid AI | **Not in Phase 4.** No AI service, no per-question cost (owner: "not with extra cost") | A paid AI only if the owner asks later |

## 4. Roles and permissions

As in earlier phases, there is one staff role, **admin**, and admins need their second factor (ARCHITECTURE §5.4).

| Capability | Visitor | Distributor (portal) | Admin |
|---|---|---|---|
| Read the two new pages | Yes | Yes | Yes |
| Use Ask Charis (on the website only, not in the portal or admin) | Yes, no sign-in | Yes, on the website | Yes, on the website |
| Add, edit, order and switch off answers | No | No | Yes |
| See unmatched questions | No | No | Yes |

## 5. Content rules (every page and every answer)

- **Decision (owner rule, Phase 1):** **no prices** on the website. Prices, margins, the supermarket price and distributor earnings in naira are never shown. An answer about price says to register as a distributor (prices are shown after approval).
- **Decision (owner, 6 December 2026):** **no shop contact details.** A live answer about shops shows names, areas and a link to Where To Buy, never a phone, WhatsApp, email or website (`docs/phase-2/PRD.md` §5.5).
- **No private data.** Ask Charis reads only what signed-out visitors can already read. It never reads orders, distributors, supermarket accounts, payments or payouts.
- **Facts come from Charis.** Minimum quantities, delivery times, delivery areas and terms are written by Charis staff, never invented.
- **No long dashes** in anything a visitor sees, including answers loaded by a migration or seed (CLAUDE.md "No long dashes"). Staff-typed answers are shown as typed.
- **Plain English**, short sentences, and one clear next step at the end of each section and answer.

Facts the owner gave on 6 December 2026, used in the pages and starting answers:

| Topic | Owner's words | How the website says it |
|---|---|---|
| Delivery time | "7 days or less depending on delivery time and order quantity, so we advice you order early" | "Delivery is at least 7 days after we confirm your payment, depending on where you are and how much you order, so we advise ordering early." The owner kept the Phase 1 rule that delivery is never sooner than 7 days (6 December 2026, "Keep 7 days"), so the website never says "sometimes less". |
| Minimum orders | "yes products have minimums" | "Each product has a minimum order, which you'll see when you order." No numbers on the website. |
| Supermarket introductions | "dristibutors call charis and strike a deal then charis will update once we get the first orders" | "Register and be approved as a distributor first. Then call Charis to tell us about the supermarket and agree a deal. Once its first orders come in, we link that branch to you, and you earn on every new order Charis takes from it after that, while the branch stays linked to you and your account is open." (Phase 3: only an approved distributor can be linked, and an order earns only if it is entered after the link.) |

## 6. Website pages

### FR-40: For distributors page (`/distributors`)

A visitor understands what a Charis distributor does, what they earn from, and how to start.

Sections, in this order:

1. **Hero.** Title "Become a Charis distributor". One line: "Buy Charis Foods in bulk at distributor prices and resell in your area, **or** earn by bringing Charis to supermarkets. Do either, or both." (**Decision**, owner, 6 December 2026: "This should be or....  and earn by bringing Charis to supermarkets. we want people to know they can do either or both... it has to be clear".) Buttons: **Become a distributor** (portal register page) and **Distributor sign in** (portal sign-in page).
2. **Two ways to earn with Charis.** Two cards side by side with an "or" between them: *Way 1: Buy in bulk and resell* (order cartons and packs at distributor prices, pay, and sell on at your own price) and *Way 2: Bring Charis to supermarkets* (as an approved distributor, introduce a supermarket; Charis supplies it and, once we link it to you, you earn on its orders as the middleman, with no stock to buy). Under them: "Do one, or do both. It's up to you." It must be clear a visitor can do either one, or both (owner).
3. **How it works.** Numbered steps: (1) Apply online: tell us about your business and where you are. (2) Charis reviews your application. (3) Once approved, see prices and order in your distributor account; each product has a minimum order, and any delivery charge is shown when you order. (4) Pay by bank transfer using your invoice and upload your receipt. (5) We confirm your payment and deliver at least 7 days later, depending on where you are and how much you order, so order early. (6) Resell.
4. **Earn by introducing supermarkets.** How it works in steps: (1) Register and be approved as a distributor, then call Charis about the supermarket and agree a deal. (2) After its first orders, Charis links that branch to you. (3) On every new order Charis takes from it after that, while the branch stays linked to you and your account is open, you earn the difference between the supermarket price and the distributor price on each product, times the quantity on the current invoice (what is delivered, less any returns), less the part of the delivery charge Charis sets for you (a product sold to the supermarket at or below the distributor price earns nothing). (4) Once the supermarket has paid that invoice in full, Charis calls you on the phone number Charis has confirmed with you and pays your share by bank transfer, cash or cheque. (5) See earnings under "My supermarkets" and payouts under "Payouts". A short note: returned goods reduce the earnings on that order. Button: **Call or message Charis** (Contact page).
5. **Who can apply.** "Anyone can become a Charis distributor. Apply, and once Charis approves you, all you need to do is order and pay, or introduce us to a supermarket." (**Decision**, owner, 6 December 2026: "this is wrong Anyone in Nigeria with a business that can receive deliveries... anyone can we dont care..as long as you pay or introduce us"; the approval step added by the owner the same day, "Add the approval step".)
6. **Questions.** Up to 6 answers tagged *Distributors*, read live from the answers list when the page opens (fetched as the page mounts, shown once loaded) (the same answers Ask Charis gives; owner, 6 December 2026, "Live from answers"), shown as an accordion. On this page an answer's Become a distributor goes to the portal register page, as the page's own button, and a For distributors button is not shown (ARCHITECTURE §6.4; owner, 6 December 2026, "Yes, sign-up on that page"). Built with Ask Charis (ARCHITECTURE §8, PR 3).
7. **Closing call to action.** "Ready to start?" with **Become a distributor**.

**Acceptance criteria**
- **AC-40.1:** The page's own text shows no ₦ or naira amount and no number followed by "carton", "cartons", "pack" or "packs". (The Questions section shows staff answers as typed: prices are refused there by FR-45, quantities are allowed, owner, 6 December 2026, "No: block prices, allow quantities".)
- **AC-40.2:** Become a distributor goes to the portal register page; Distributor sign in to the portal sign-in page; both use the one sign-up address constant the website already has (`apps/website/src/distributorSignUp.ts`, extended for sign-in).
- **AC-40.3:** The Questions section shows only answers that are switched on and tagged Distributors: suggested ones first in their suggested order, then the rest by main question, at most 6 (FR-45 refuses a 7th Distributors answer that is on, so none drops off silently). If there are none, or the answers can't be loaded, the section is left out and the rest of the page is unaffected.
- **AC-40.4:** The page works at 375px with no side scroll, every button in the page's own content at least 44px tall (the shared header and footer stay as on the other pages), and headings in order (one `h1`).
- **AC-40.5:** Page title "Become a Charis distributor | Charis Foods".

### FR-41: For supermarkets page (`/supermarkets`)

A supermarket owner or buyer understands that Charis supplies shops and knows exactly how to get in touch.

Sections:

1. **Hero.** Title "Stock Charis Foods in your store". One line: "Wholesome breakfast and family foods from Charis Foods." Button: **Contact us about stocking Charis**, to `/contact?type=supermarket` (opens the Supermarket choice of the Contact form, as built in PR #38).
2. **Our products.** The product range, with a picture and name each, linking to the existing product pages. No prices.
3. **How supplying works.** Short steps: (1) Tell us about your store using the Supermarket form. (2) Charis calls you to agree products, quantities and payment terms (agreed by phone; the system keeps no payment terms, Phase 3 §6.1). (3) We deliver to your branch. (4) Pay as agreed, by bank transfer, cash or cheque. The page never says when supermarkets pay (**Decision**, Q6: "we'll agree payment terms with you").
4. **Already sold near you.** One line and a button to Where To Buy.
5. **Closing call to action.** "Interested? Tell us about your store." with the same Contact button.

**Acceptance criteria**
- **AC-41.1:** Every Contact button opens `/contact?type=supermarket` with the Supermarket form showing.
- **AC-41.2:** No prices, no other shops' contact details.
- **AC-41.3:** 375px, 44px buttons, one `h1`, as AC-40.4; the page itself never scrolls sideways, and only the Our products row scrolls inside itself, as on Home. Page title "Stock Charis Foods in your store | Charis Foods".

### FR-47: Page tops in the About Us style (the two new pages)

The owner, 6 December 2026: "i dont like this headers with the images on where to buy and distributor etc.. it should look like about us.. with the scrolling effects and all.."

- **Decision:** For distributors and For supermarkets open like the About Us page: a large title, text and buttons on the left, a photo in a yellow-ringed circle on the right, with no cream band and no product pictures in the corners. Only pictures, buttons and text that works as a design element (numbered circles, icon circles, the round "or", the formula card) animate as they come into view; plain text never animates (owner, 6 December 2026: "what i meant is that not everything on the page should be animated.. pictures can be animated and buttons.. texts dont animate.. except its text that look like designs.. we just ahve to be smart with it"). Details in DESIGN §1.
- **Where To Buy's top** is restyled separately, in the Where To Buy restyle (PR #49), which records the owner's later decisions for that page (a photo, and cards that don't animate). This PRD does not set it.

**Acceptance criteria**
- **AC-47.1:** Neither new page's top shows the cream band or corner product pictures (the cream About band may be used lower down, DESIGN §2.1a).
- **AC-47.2:** On the two new pages only the items listed in DESIGN §1 animate (pictures, buttons, design-like text); no heading, paragraph or other plain text animates; nothing moves when the visitor prefers reduced motion.

### FR-42: Getting to the pages

- **Decision** (owner, 6 December 2026: "it should be distributor and supermarkets there thats it"): the header menu, on desktop and in the phone menu, is Home, Our Products, About Us, Where To Buy, **Distributors**, **Supermarkets**, then Get In Touch. There is no sign-in link and no Become a distributor in the menu (the Where To Buy restyle, PR #49, removes Become a distributor; this is built on top of it). Distributors find sign in on the For distributors page.
- The website's existing footer is used on both pages (owner, 6 December 2026: "use the correct footer"). Its Company column gains **Distributors** (to `/distributors`) and **Supermarkets** (to `/supermarkets`) after Where To Buy. About Us, Blog, Where To Buy, Become a distributor (still the portal register page) and Contact Us stay as they are. At launch (ARCHITECTURE §11.1 step 9) **Distributor sign in** (the portal sign-in page) is added next to Become a distributor (owner, 6 December 2026: "Footer only" for sign in). The portal's footer, which copies the website's, changes the same way, with its Distributors and Supermarkets links switched on at launch (when those website pages go live); the portal's top strip keeps today's links (owner, 6 December 2026, "Leave them out"), since linked distributors already have My supermarkets and Payouts there.
- The Contact page's Distributor choice keeps going to the portal register page (PR #38); the Supermarket choice keeps its form. **Decision:** a line under the switch, "New to Charis? Read about becoming a distributor", linking to `/distributors`, shown only with the General choice (owner, 6 December 2026: "super markets does not need this in the contact form").
- Where To Buy's "We don't have shops for … yet" state keeps its Contact us and Become a distributor buttons; **Decision** (Q2): that Become a distributor links to `/distributors` instead of straight to the portal. The page's other Become a distributor link (in the note at the foot of the page) goes to `/distributors` too, so every one on Where To Buy does (the team's choice under the owner's "answer all your own questions").
- Both pages are in the website's list of real pages (ARCHITECTURE §2).

**Acceptance criteria**
- **AC-42.1:** The footer's Company column lists About Us, Blog, Where To Buy, Distributors, Supermarkets, Become a distributor and Contact Us (and, from launch step 9, Distributor sign in after Become a distributor), with Distributors and Supermarkets going to the new pages, Become a distributor to the portal register page and Distributor sign in to the portal sign-in page.
- **AC-42.2:** The header menu, desktop and phone, is exactly Home, Our Products, About Us, Where To Buy, Distributors, Supermarkets, Get In Touch (the phone menu's last item keeps its label "Get in Touch"), with Distributors and Supermarkets going to the new pages.
- **AC-42.3:** The Contact page line and every Become a distributor on Where To Buy (the no-shops state and the note at the foot of the page) go to `/distributors`.

## 7. Ask Charis

### FR-43: The box

- An **Ask Charis** pill button (DESIGN §3.1; only its round icon on phones) sits at the bottom right of every website page (not the portal or admin). It never covers a page's main button on a phone (see DESIGN §3.1).
- Pressing it opens the box: a panel on desktop, full screen on a phone. It opens with a greeting, "Hi, I'm Ask Charis. I can answer common questions about Charis Foods.", up to 6 suggested questions as buttons, and a text field "Type your question".
- A visitor presses a suggested question or types one and presses Send. The box shows the question, then the answer, then up to two buttons (the fixed price answer has three, FR-44) (for example **Become a distributor**, **Where To Buy**). Earlier questions stay above while the box is open.
- If nothing matches, the box says "Sorry, I don't have an answer for that yet." with buttons **Contact us** and **See common questions** (which shows the suggested questions again).
- If no answer is clearly best but up to three are close, it says "Did you mean:" with those questions as buttons, and a **Contact us** button.
- The box remembers the conversation while the visitor moves between pages, until they close the tab. The app saves nothing on the server except unmatched questions (FR-46); the hosting platforms keep their ordinary request logs (ARCHITECTURE §9).
- Pressing a suggested question or a "Did you mean" question shows that answer.
- Under the text field, in small text: "Answers come from Charis. Ask Charis is not a person. Questions we can't answer clearly are kept for about 90 days to improve our answers. Don't include personal details." (the last two sentences are the owner's **Decision**, 6 December 2026, with "clearly" and "about" added by the team, §11.)
- Close (X) and the Escape key close the box and return focus to the Ask Charis button.

**Acceptance criteria**
- **AC-43.1:** Works with a keyboard alone: Tab reaches the button, Enter opens, focus goes to the text field, Escape closes; on phones, while the full-screen box is open, Tab and Shift+Tab stay inside it.
- **AC-43.2:** New answers are announced to screen readers (`aria-live="polite"`).
- **AC-43.3:** At 375px the box is full screen with no side scroll, the text field stays in view when the phone keyboard takes the lower half of the screen (tested for layout by shrinking the window to 375 by 400, and on a real iPhone and Android phone before launch, ARCHITECTURE §9), and every button is at least 44px tall.
- **AC-43.7:** Pressing Send with an empty or space-only field adds nothing and shows "Type a question first."
- **AC-43.4:** If the answers can't be loaded, the button still opens the box, which says "Ask Charis isn't available right now." with Try again and Contact us. It never shows a technical error.
- **AC-43.5:** The box adds no AI service, sets no cookie, and every request the box itself makes (after the page has loaded) goes to the Supabase host, to the functions in ARCHITECTURE §4 and §6 only (it keeps the conversation in the tab's session storage only).
- **AC-43.6:** The page's own content loads first; the answers are fetched once per page load, when the box is first opened or the For distributors page shows its Questions (FR-40), and then refreshed only at the AC-45.2 moments when the copy is over 5 minutes old. A question sent before they arrive waits for them. If that fails, the box offers **Try again**, and opening it again tries once more.

### FR-44: How a question is answered

In this order:

1. **Exact question.** A question typed exactly as an answer's main question shows that answer (a main question can't hold a price, FR-45).
2. **Shops in a place (live).** If the question is about finding or buying (one of the shop words in ARCHITECTURE §6.1, such as where, buy, shop, store, find, sold or available), has none of the words that stop the shop search (the full list is in ARCHITECTURE §6.1: joining, supermarket, earnings, payment, delivery and resale words), and names a town, state or area that Where To Buy knows (shop names are not answered here) ("where can I buy in Port Harcourt", "shops in Lagos"), the answer is built from the same public search as the Where To Buy page: "There are 9 shops that sell Charis Foods in Port Harcourt, Rivers." with up to 3 shop names and areas, and **See all shops** opening that place on Where To Buy. If Where To Buy knows the place but has no shops there: "We don't have shops in {place} yet." (as on Where To Buy: a state is "{state} State", and a town is named alone in this sentence and "{town}, {state}" in a shops answer) with **Contact us** and **Become a distributor**; if it is a town with none but its state has some, "We don't have shops in {town} yet. There are {n} in {state} State." with up to 3 of them and **See all shops** (as Where To Buy's own fallback, ARCHITECTURE §6.1). If the place matches more than one (for example a town name in two states), the box says so and links to Where To Buy. Words after "in" that are not a place ("can I buy in bulk", "near me"), and questions that name a place but aren't about finding shops ("where can I become a distributor in Lagos"), go on to step 3.
3. **Price questions.** A question asking what something costs (for example "how much is a carton of syrup", "what are your prices") gets the fixed answer: "Prices are shown to approved distributors in their account. Register as a distributor, or sign in once you're approved, to see them. Supermarkets: tell us about your store and we'll share our supermarket prices with you." with **Become a distributor**, **Distributor sign in** and **Contact us about stocking Charis** (owner, 6 December 2026, "Add a supermarket line"; the supermarket sentence's words are the team's, §11; the fixed answer may have three buttons). A question about earnings or pay ("how much do I earn", "how much does a supermarket pay me") is not a price question, but "how much do I pay for a carton" is. The exact trigger words are in ARCHITECTURE §6.1; the answer's words are the ones above.
4. **Staff answers.** The text is matched against each switched-on answer's main question and other ways of asking (ignoring case, punctuation, plurals and small words such as "the", "a", "how", "do"). The best match is shown if it is clearly better than the rest; otherwise "Did you mean:" with up to 3. The starting answer "What products do you make?" shows the products on the website's product pages, each linking to its page, under its text (ARCHITECTURE §6).
5. **No match:** as in FR-43.

**Acceptance criteria**
- **AC-44.1:** The price answer never shows a number (the test checks the answer's bubble, not the visitor's own question above it), and the admin refuses each price form listed in ARCHITECTURE §3.1 in the main question, other ways and answer.
- **AC-44.2:** A shops answer never shows a phone, WhatsApp, email or website.
- **AC-44.3:** Matching runs in the visitor's browser on the answers already loaded; each question makes at most 6 Where To Buy searches, one at a time (ARCHITECTURE §6.1), and at most one record of an unmatched question.
- **AC-44.5:** The worked examples in ARCHITECTURE §6 give the answers listed there.
- **AC-44.4:** Typed text longer than 200 characters is cut to 200 before matching.

### FR-45: Website answers in the admin

A new admin section, **Website answers**.

- **List:** every answer with its main question, topic, on or off, suggested or not, and last changed date. Filter by topic. Search.
- **Add or edit:**
  - **Main question** (required, 3 to 120 characters).
  - **Other ways people ask** (up to 10 short phrases, each 2 to 80 characters).
  - **Answer** (required, not blank, up to 600 characters, plain text, line breaks kept; the help text asks staff to use the buttons for links).
  - **Buttons**: up to two, each chosen from a fixed list: Become a distributor, Distributor sign in, Contact us, Contact us about stocking Charis, Where To Buy, For distributors, For supermarkets (where each goes: ARCHITECTURE §6.4).
  - **Topic**: Distributors, Supermarkets, Products, Buying and delivery, About Charis, Other.
  - **Show as a suggested question** (tick), and order.
  - **On or off.**
  - A live preview of how it looks in the box.
- **Rules:** a main question, other way or answer that looks like a price (the forms in ARCHITECTURE §3.1, such as "₦5,000", "#5,000", "N5,000" or "naira") is refused with "Don't put prices on the website." (AC-40.1, §5); one with 8 or more digits in a row (a bank account or phone number) is refused with "Don't put bank account or phone numbers here, and write dates with the month as a word. Bank details come only from the invoice." (dates are written with the month as a word). Two answers can't have the same main question, ignoring case, spaces and end punctuation.
- Every change is recorded (who, when, what changed), like outlets in Phase 2.

**Acceptance criteria**
- **AC-45.1:** Only admins can add, edit or switch off answers; the website reads only answers that are on.
- **AC-45.2:** A change shows on the website within 10 minutes, including on a page already open (up to 5 minutes on the page, plus up to 5 minutes of shared caching; the page half is tested, the cache half is measured by hand before launch, ARCHITECTURE §9): the website fetches the answers past the browser's cache and reloads them when its copy is over 5 minutes old and the box is opened, a question is sent, a pill is pressed or the Questions are shown.
- **AC-45.3:** No more than 6 answers can be suggested at once, and no more than 6 answers that are on can have the topic Distributors; the screen says so.
- **AC-45.4:** The admin works at 375px as other admin sections.

### FR-46: Unmatched questions

- **Decision** (Q8, extended by the team in §11 to texts answered only with "Did you mean"): when nothing matches clearly, the box sends the typed text (nothing else: no name, no address, no device details) so staff can see what people ask and add answers. The box tells visitors so (FR-43).
- An admin list **Questions with no answer** shows each text, how many times, and the last date, with **Write an answer** (opens a new answer with the text filled in, cut to 120 characters) and **Dismiss**, plus **Dismiss all** (everything, or only those older than 1, 7 or 30 days). It shows how many are kept out of 5,000, and a notice when the list is full.
- Saving an answer from **Write an answer** removes that row.
- Texts are hidden 90 days after they were first asked and deleted at the next question Ask Charis can't answer clearly or the next time staff open the admin home or the list. Texts shorter than 3 characters, with 7 or more digits in a row (ignoring spaces, dashes, dots, slashes, commas, brackets and "+" between them), or that look like an email address are not saved.
- Each browser tab sends at most 10 in any rolling 60 minutes (kept across a reload of the tab; a text not sent because of the limit is not sent later), and the database keeps at most 5,000; beyond that new ones are dropped (a text already kept still counts up).

**Acceptance criteria**
- **AC-46.1:** An unmatched question is kept once; the same text from another tab or visitor adds to its count (a tab sends each text once).
- **AC-46.2:** "Call me on 0803 123 4567" and "me@example.com" are not kept.
- **AC-46.3:** A text first asked 90 days ago or more is never shown, and is deleted at the next question Ask Charis can't answer clearly or the next time staff open the list; asking it again after that starts it again at 1. (The owner accepted that in a quiet spell it can stay in the database a little past 90 days, unseen: "Keep wording, accept", 6 December 2026.)
- **AC-46.4:** With 5,000 kept, a new text is dropped and a kept text still counts up.
- **AC-46.5:** Only admins can see, dismiss or answer them.

## 8. Starting answers

Staff can change all of these in the admin. Drafted from the owner's words of 6 December 2026 and the Phase 1 and Phase 3 rules. **Decision** (owner, 6 December 2026, "Seed the 12 answers now"): loaded by the Phase 4 migration, all switched on; the owner checks them in the admin before launch (ARCHITECTURE §9). The text below is loaded exactly; "Other ways" are extra phrases for matching, separated here by semicolons, and "Suggested" is the order shown when the box opens.

| Topic | Main question | Answer | Buttons | Other ways | Suggested |
|---|---|---|---|---|---|
| Distributors | Tell me about being a distributor | A Charis distributor buys Charis Foods products directly from us at distributor prices and sells them on in their area, or earns by bringing Charis to supermarkets. You can do either, or both. Anyone can become one: apply, and once Charis approves you, all you need to do is order and pay, or introduce us to a supermarket. Registering online is free. Charis reviews every application, and once you're approved you can see prices and place orders in your distributor account. If you buy and resell, your account becomes active once you've placed and paid for your first order. | Become a distributor, Distributor sign in | become a distributor; what is a distributor; apply; register; sign up; registration; joining fee; cost to join; sign in; log in | 1 |
| Distributors | Can I buy in quantity and resell? | Yes, that's what distributors do. Once approved, you order at distributor prices and resell at your own price. Each product has a minimum order, which you'll see when you order. You pay by bank transfer using your invoice, upload your receipt, and we confirm the payment. Prices are shown only to approved distributors. | Become a distributor | buy in bulk; buy wholesale; resell; buy and resell | 2 |
| Distributors | If I introduce a supermarket, do I make money? | Yes. Register and be approved as a distributor first. Then call Charis to tell us about the supermarket and agree a deal with us. Once the supermarket's first orders come in, we link that branch to you, and you earn on every new order Charis takes from it after that, while the branch stays linked to you and your account is open. | Contact us, For distributors | introduce a supermarket; middleman; earn from supermarkets; make money | 3 |
| Distributors | How do I get paid for a supermarket I introduce? | For each order to a branch linked to you, you earn (supermarket price minus distributor price) times the quantity invoiced, for each product sold above the distributor price, less the part of the delivery charge Charis sets for you. Your earnings are due once the supermarket has paid that invoice in full. Charis then calls you on the number it has confirmed with you, and pays your share by bank transfer, cash or cheque. See earnings under "My supermarkets" and payouts under "Payouts". If fewer goods are delivered or some are returned, your earnings go down. | For distributors | how do I get paid; how much do I earn; how much do I receive; earnings; payout | |
| Distributors | How long does delivery take? | For distributor orders, delivery is at least 7 days after we confirm your payment, depending on where you are and how much you order, so we advise ordering early. Supermarkets agree delivery dates with Charis. | Become a distributor | delivery time; when will my order arrive; how fast is delivery | 4 |
| Distributors | Is there a minimum order? | For distributor orders, yes. Each product has a minimum order, which you'll see in your distributor account when you order. Supermarkets agree quantities with Charis. | Become a distributor | minimum quantity; smallest order; how much do I need to order | |
| Buying and delivery | How do I pay? | For distributor orders: when you place an order you get an invoice with Charis's bank details. Pay by bank transfer, putting your dealer reference and invoice number in the transfer narration (both are on your invoice), then upload your receipt in your account. We check our bank and confirm your payment. Supermarkets pay as agreed with Charis. | Distributor sign in | payment; bank transfer; pay for my order; paid for my order | |
| Buying and delivery | Do you deliver to my state? | When you register, choose your state and your city or LGA, and we'll confirm whether we deliver there. | Become a distributor | do you deliver; delivery areas; which states | |
| Supermarkets | I own a supermarket. How can I stock Charis? | Tell us about your store using the Supermarket form on our Contact page, and we'll call you to agree products and quantities. | Contact us about stocking Charis, For supermarkets | stock Charis; supply my store; stock my shop | 5 |
| Products | What products do you make? | Here are the Charis Foods products. Tap one to see more. | Contact us | what do you sell; your products; products | |
| About Charis | Where can I buy Charis Foods? | Find supermarkets and stores that sell Charis Foods, by town or state, on our Where To Buy page. | Where To Buy | where to buy; find a shop; stores near me; where is Charis sold; which supermarket sells | 6 |
| About Charis | How do I contact Charis? | Use the Contact page to send us a message, or call or email us using the details there. | Contact us | contact; phone number; talk to someone | |

The box shows the product list under the "What products do you make?" answer (ARCHITECTURE §6, `show_products`).

## 9. Notifications

None. Ask Charis sends no emails. The Contact page's existing forms are unchanged.

## 10. Release quality requirements

- Both pages and the box work at 375px and on desktop, with a keyboard and with a screen reader, to WCAG AA (as DESIGN §2); the screen-reader pass and the AA colour contrast of the new styles are checked by hand before launch.
- The box opens in under one second on a slow 3G phone after the first load (checked by hand with the browser's slow-3G setting before launch, not by an automated test); the screen reader pass is also by hand.
- A direct database call from the internet can read only switched-on answers' public fields (the list in ARCHITECTURE §4) and cannot write anything, except unmatched questions (FR-46).
- Browser tests cover both pages, the box's suggested, typed, did-you-mean, price, live shops, live products, no-match and can't-load cases, and the admin section, on desktop and phone, explicitly headless.

## 11. Business decisions

| Decision | Status |
|---|---|
| A free assistant with no AI service | **Decided 6 Dec 2026** ("not with extra cost") |
| Answers kept in the database | **Decided 6 Dec 2026** ("can the answers come from our db") |
| Delivery wording "at least 7 days after we confirm your payment, so order early"; the Phase 1 rule of at least 7 days stays (owner, 6 Dec 2026, "Keep 7 days", replacing Q5's 2 days) | **Decided 6 Dec 2026** |
| Products have minimum orders; no numbers shown | **Decided 6 Dec 2026** |
| Supermarket introductions: call Charis, agree a deal, linked after first orders | **Decided 6 Dec 2026** |
| Two ways to earn, either or both: buy in bulk and resell, or bring Charis to supermarkets ("This should be or....  and earn by bringing Charis to supermarkets. we want people to know they can do either or both... it has to be clear") | **Decided 6 Dec 2026** |
| Who can be a distributor: anyone, once Charis approves them, as long as they order and pay or introduce Charis to a supermarket (approval step added by the owner the same day, "Add the approval step"; "this is wrong Anyone in Nigeria with a business that can receive deliveries... anyone can we dont care..as long as you pay or introduce us") | **Decided 6 Dec 2026** |
| No prices, no shop contact details | **Decided** (Phase 1 rule; 6 Dec 2026) |
| Everything in §12 | **Decided 6 Dec 2026** ("Accept all suggestions"; Q1, Q5, Q9, Q14 and Q15 as answered again after the reviews) |
| The For distributors questions are live from the answers list ("Live from answers") | **Decided 6 Dec 2026** |
| The price answer adds a supermarket line and the Contact us about stocking Charis button ("Add a supermarket line"; the line's words are the team's, see the team's row); on the For distributors page, Become a distributor in answers opens the portal sign-up ("Yes, sign-up on that page"); website answers refuse prices but allow quantities ("No: block prices, allow quantities"); a scripted flood of unanswered questions is an accepted limit ("Accept it") | **Decided 6 Dec 2026** |
| Registering is free, and a distributor who buys and resells becomes active once they've placed and paid for their first order; someone who only introduces supermarkets can earn once approved (owner: "free to register but you only get activated after you make and pay for an order", then "Only for buy-and-resell"); this is wording only, with no new status in the system: "active" is the owner's word and changes nothing in the portal, where an approved distributor can already order; in answers, a number of 100 or more followed by "per" or "each" counts as a price ("Block only 100 or more"); the seven-item menu is measured in PR 1 and the owner chooses from screenshots if it doesn't fit ("Measure first, then ask"; superseded by the team's menu-fit fallback below, under the owner's later "answer all your own questions"); the portal's top strip keeps today's links ("Leave them out") | **Decided 6 Dec 2026** |
| **Team's choices** (owner: "keep going on until it merges.. answer all your own questions"): the earnings wording adds "while the branch stays linked to you and your account is open" and the full earnings rules go in the distributor terms before any distributor is invited; joining-cost phrases; 90 days counted from first asked, deleted at the next question; questions answered only with Did you mean are recorded for staff, with Contact us; if seven menu items don't fit, the phone menu shows up to the narrowest width where they do, with screenshots on PR 1; the small labels use a darker grey for contrast; the price refusal stays plain (it does not name the word); staff opening the list deletes old questions; the box line says "can't answer clearly"; every Where To Buy Become a distributor goes to `/distributors`; the list-full count is of questions not yet old; delivery and resale words stop the shop search; price forms such as "5,000/carton" and "5,000 a bag" refused; dismissing questions is not audited; questions are collected in production from the launch release (there is no standing hosted stack; launch checks run in production at step 9, as Phase 2's did), with the adviser's check before the box is public; the weekly look is the detection time for a flood; "how much do I earn" shows the supermarket earnings answer; the website's colour tokens move to the whole site; the supermarket price line says "we'll share our supermarket prices with you" (fitting Phase 3's one supermarket price list) under the owner's "Add a supermarket line"; the privacy line says "about 90 days"; "paid for my order" added to How do I pay?; "registration" replaces "how to become a distributor" on the joining answer; edits show within 10 minutes; the earnings wording says per product, times the quantity on the current invoice, so short deliveries and returns lower it (Phase 3 §6.6); membership and fee questions are joining questions; billing questions (owe, balance, invoice, charged, refund) and other forms of the joining words (becoming, registered, signing, account) are not price questions, so they reach staff answers and are recorded; approval, registration and payment-time questions get the delivery answer until Charis supplies an approval time for a starting answer (a known limit; ignoring "long" broke delivery-time questions); "which supermarket sells" reaches Where To Buy and "how much do I receive" an earnings one; the weekly look is twice a week in the first month after launch; the Where To Buy answer says "by town or state" (Phase 2 has no near-me search), in the page step, the formula card and the starting answer; the joining answer also offers Distributor sign in, and "sign in" and "log in" replace "join as a distributor" and "cost to register" among its other ways ("cost to register" still reaches it through "register"; "join as a distributor" now gets Did you mean with it); any question naming supermarkets skips the shop search; the minimum-order and payment answers start "For distributor orders" and add the supermarket line (Phase 3 has no supermarket minimums and no supermarket account); a bare place name is a no-match; answers refuse 8 or more digits in a row (no bank account or phone numbers, so the bank lock can't be bypassed); the products answer offers Contact us (so a question it catches by mistake, such as a return, still has a next step); any question naming distributors skips the shop search; price words need a number of 100 or more; a shop search that fails says "Couldn't look up shops right now." with See all shops; the box hides Contact us on the Contact page and Where To Buy on the Where To Buy page, as it does the page buttons on the two new pages; at most 6 answers that are on can have the topic Distributors, so none drops silently off the For distributors page; the three answers only Charis can write (approval time, billing, returns) are supplied before launch or the owner confirms launching without them, with their topics named in ARCHITECTURE §9 | **Team, 6 Dec 2026** |
| Starting answers loaded now and checked by the owner before launch; the privacy line under Ask Charis; the new styles in DESIGN §6 approved | **Decided 6 Dec 2026** |

## 12. Questions for the owner

**Answered 6 December 2026:** the owner accepted every answer in the Proposed column ("Accept all suggestions"), so each is now a **Decision**. Q4 was answered separately (anyone can apply). After the five-reviewer review the same day, the owner answered Q1, Q5, Q9, Q14 and Q15 again; the **Final** notes below win.

| # | Question | Options | Proposed |
|---|---|---|---|
| Q1 | Where do the two new pages go in the menu? | (a) two new items "Distributors" and "Supermarkets"; (b) one item "Work with us" opening both; (c) footer and Contact page only | **Final:** (a), in the header and the footer, with no sign-in link in the menu ("it should be distributor and supermarkets there thats it") |
| Q2 | Should "Become a distributor" buttons elsewhere on the website (Contact page Distributor choice, Where To Buy) go to the new `/distributors` page first, or straight to the portal register page as today? | (a) the new page first; (b) straight to register | (a) for Where To Buy; (b) for the Contact page, which you designed on 5 Dec |
| Q3 | Should distributors earn on a supermarket's first orders, before Charis links the branch? Today the system only counts orders after the link. | (a) no, only after linking, as today; (b) yes, which needs a change to Phase 3 | (a) |
| Q4 | Who can become a distributor? | **Answered 6 Dec 2026:** anyone, once Charis approves them; "as long as you pay or introduce us", then "Add the approval step" (§11) | |
| Q5 | Delivery setting: the portal makes the earliest delivery date 7 days after payment is confirmed. To deliver sooner, lower it (for example to 1 or 2 days) and staff choose the date. Change it? | (a) lower it to __ days; (b) keep 7 | **Final:** (b) keep 7 ("Keep 7 days"). Lowering it would reverse the Phase 1 rule (`docs/PRD.md` §4.4) and the database check |
| Q6 | On the For supermarkets page, may we say supermarkets pay after delivery (the Phase 3 rule)? | (a) yes; (b) no, just "we'll agree payment terms with you" | (b), safer in public |
| Q7 | Pictures for the two pages: use existing website photos, or will Charis supply photos of distributors, a warehouse or a supermarket shelf? | (a) existing photos; (b) Charis supplies new ones | (a) to start |
| Q8 | Ask Charis: collect questions it couldn't answer (FR-46), so staff can add answers? Only the typed text is kept, for 90 days. | (a) yes; (b) no | (a) |
| Q9 | Are the starting answers in §8 right? Change any wording, and add other questions people often ask you. | | **Final:** load them now; the owner checks them in the admin before launch ("Seed the 12 answers now") |
| Q10 | Which states or areas does Charis deliver to? Or should the website just say "choose your state when you register and we'll confirm"? | | "choose your state and we'll confirm" |
| Q11 | Should Ask Charis appear on every website page, or only on Home, For distributors, For supermarkets and Contact? | (a) every page; (b) those four | (a) |
| Q12 | The button name: "Ask Charis", or something else (for example "Questions?", "Help")? | | "Ask Charis" |
| Q13 | Should the For distributors page show the distributor's earning formula ("supermarket price minus distributor price, less any delivery share"), or only "you earn on every order"? | (a) the formula, without numbers; (b) just "you earn" and "call us for details" | (a) |
| Q14 | Distributor sign in: the website menu has no sign-in link yet. Add "Distributor sign in" on the For distributors page now? | (a) yes; (b) no | (a); **Final:** sign in is on the For distributors page and, from launch step 9, in the footer next to Become a distributor (owner, "Footer only"), never in the menu |
| Q15 | The footer's Company "Distributors" link goes to Where To Buy today. Point it at the new For distributors page, and add a "Supermarkets" link under it? | (a) Distributors to the new page, add Supermarkets; (b) Distributors to the new page only; (c) leave the footer exactly as it is | **Final:** the footer has no Distributors link today (it has Where To Buy and Become a distributor); Company gains Distributors and Supermarkets, and the rest stays |

## 13. Definition of done

A visitor on a phone opens the For distributors page, reads how ordering and supermarket earnings work, asks Ask Charis "can I buy in bulk and resell", gets the staff answer with Become a distributor, asks "where can I buy in Port Harcourt" and gets the shops from Where To Buy with no phone numbers, asks a price question and is told to register. A supermarket owner opens For supermarkets and reaches the Supermarket form. A staff member changes an answer in the admin and sees it on the website.

## 14. Architecture and design

Screens, styles and states are in `docs/phase-4/DESIGN.md`, and the mockups in `docs/phase-4/mockups/`. How it is built (the answers table, its access rules, the public functions, matching, caching, tests and release) is in `docs/phase-4/ARCHITECTURE.md`, summarised in `docs/ARCHITECTURE.md`.
