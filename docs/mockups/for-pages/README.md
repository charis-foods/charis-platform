# Phase 4 mockups: For distributors, For supermarkets, Ask Charis

Saved on 6 December 2026 from the Claude Design canvas **"Charis Phase 4: Distributors, Supermarkets, Ask Charis"**:
https://claude.ai/artifact/JichTJGgWRvQyBVXJjahvu

This folder is a snapshot of that canvas, so the screens stay in the repo even if the canvas changes. The live canvas is the easiest way to view them: open it and press **Play** on the Ask Charis desktop screen to try it (press the suggestions, or type "bulk", "Port Harcourt", "Kano", "price" or "delivery"). The box's answers on the canvas come from a simple keyword stand-in, not the real matching: the real rules and their expected results are `docs/ARCHITECTURE.md` §F6.1 and §F6.2 (for example, "how much do I earn" is not a price question there). Requirements are in `docs/PRD.md` Part F and screen rules in `docs/DESIGN.md` Part F; where a mockup differs from them, **those documents win** on wording and behaviour, and the mockup wins on layout. The new styles were approved by the owner on 6 December 2026 (`docs/DESIGN.md` §F6).

Page tops follow the About Us page (PRD FR-47): title on the left and a photo in a yellow-ringed circle on the right on For distributors and For supermarkets. Only pictures, buttons and design-like text (numbered circles, icon circles, the round "or", the formula card) animate; plain text never does. The header menu gains Distributors and Supermarkets (no sign-in link, no Become a distributor) and so does the footer's Company column (PRD FR-42). The footer is drawn as it will be after launch, with Distributor sign in. Known differences, where the docs win: the For distributors Questions list is drawn with example questions (the real list is live and only Distributors answers, AC-40.3); the Ask Charis field label is drawn hidden (DESIGN §F3.2 makes it visible); the For supermarkets steps are drawn with older wording (PRD FR-41 wins); the Admin answer screen states an older price rule (ARCHITECTURE §F3.1 wins: ₦, #, N or NGN with a number, or the word naira); the price answer is drawn with one button (PRD FR-44 gives three); the admin list tags "How long does delivery take?" and "Is there a minimum order?" as Buying and delivery (PRD §F8 tags them Distributors); the Did you mean example "how do i pay" would really show the "How do I pay?" answer directly (exact question, ARCHITECTURE §F6.1); Did you mean is drawn without its Contact us button (DESIGN §F3.4 adds it); the first starting answer is drawn without "Registering online is free" and without "If you buy and resell, your account becomes active once you've placed and paid for your first order." (PRD §F8 wins); Questions with no answer says "Kept for 90 days." where DESIGN §F4.3 says "Hidden after 90 days and then deleted."; the price answer is drawn without the supermarket line and sign-in wording (PRD FR-44 wins); the can't-load state is drawn without Try again (DESIGN §F3.4 and AC-43.4 add it); the header's yellow current-page underline is not built (DESIGN §F2.4: no new underline); the admin list draws "Do you deliver to my state?" as Off (all 12 start On, PRD §F8), and the edit screen's other ways and help text are older (PRD §F8 and DESIGN §F4.2 win). Open a page screen full window on the canvas and scroll to see it. The photos are the website's own (`assets/`: `About.png` for distributors, `HomeImage2.png` for supermarkets, plus product pictures) until Charis supplies new ones (PRD Q7). Shop names and counts are examples from Where To Buy. Everything drawn here is decided (PRD §F11, §F12), except the known differences above.

## Screens

| File | Canvas page | Screen |
|---|---|---|
| `Main.dc.html` | Website: new pages | For distributors, desktop (`/distributors`) |
| `DistributorsPhone.dc.html` | Website: new pages | For distributors, phone (390px) |
| `Supermarkets.dc.html` | Website: new pages | For supermarkets, desktop (`/supermarkets`) |
| `SupermarketsPhone.dc.html` | Website: new pages | For supermarkets, phone (390px) |
| `WhereToBuy.dc.html` | Website: new pages | Superseded: Where To Buy's top is set by the Where To Buy restyle (PR #49); kept only as a record |
| `AskCharis.dc.html` | Website: Ask Charis | The box on desktop (interactive) |
| `AskCharisStates.dc.html` | Website: Ask Charis | Did you mean, shops in a place, no shops there, price question, no answer yet, can't load |
| `AskCharisPhone.dc.html` | Website: Ask Charis | The box on a phone, full screen |
| `AskPanel.dc.html` | Website: Ask Charis | The chat panel itself, shared: every page screen opens it from its Ask Charis button (press Play on a page screen) |
| `AdminAnswers.dc.html` | Staff admin: Website answers | Answers list |
| `AdminAnswerEdit.dc.html` | Staff admin: Website answers | Add or edit an answer, with live preview |
| `AdminUnanswered.dc.html` | Staff admin: Website answers | Questions with no answer (PRD FR-46); the count, full-list notice and Dismiss all older than 30 days are in DESIGN §F4.3 |
| `canvas.json` | | Canvas layout: pages, positions, notes |
