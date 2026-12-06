# Phase 4 mockups: For distributors, For supermarkets, Ask Charis

Saved on 6 December 2026 from the Claude Design canvas **"Charis Phase 4: Distributors, Supermarkets, Ask Charis"**:
https://claude.ai/artifact/JichTJGgWRvQyBVXJjahvu

This folder is a snapshot of that canvas, so the screens stay in the repo even if the canvas changes. The live canvas is the easiest way to view them: open it and press **Play** on the Ask Charis desktop screen to try it (press the suggestions, or type "bulk", "Port Harcourt", "Kano", "price" or "delivery"). Requirements are in `../PRD.md` and screen rules in `../DESIGN.md`; where a mockup differs from them, **those documents win** on wording and behaviour, and the mockup wins on layout. The new styles still need the owner's approval (`../DESIGN.md` §6).

Page tops follow the About Us page (PRD FR-47): title on the left; a photo in a yellow-ringed circle on the right on For distributors and For supermarkets, and no picture on Where To Buy. Only pictures, buttons and design-like text (numbered circles, icon circles, the round "or", the formula card, the shop-card logos) animate; plain text never does. Open a page screen full window on the canvas and scroll to see it. The photos are the website's own (`assets/`: `About.png` for distributors, `HomeImage2.png` for supermarkets, `LadyWithABaby.png` for Where To Buy, plus product pictures) until Charis supplies new ones (PRD Q7). Shop names and counts are examples from Where To Buy. Items marked Proposed in the PRD (the menu items, the Questions with no answer screen) are drawn as proposed, waiting for the owner's answers in PRD §12.

## Screens

| File | Canvas page | Screen |
|---|---|---|
| `Main.dc.html` | Website: new pages | For distributors, desktop (`/distributors`) |
| `DistributorsPhone.dc.html` | Website: new pages | For distributors, phone (390px) |
| `Supermarkets.dc.html` | Website: new pages | For supermarkets, desktop (`/supermarkets`) |
| `SupermarketsPhone.dc.html` | Website: new pages | For supermarkets, phone (390px) |
| `WhereToBuy.dc.html` | Website: new pages | Where To Buy's new top with no picture (PRD FR-47); shop cards fade in |
| `AskCharis.dc.html` | Website: Ask Charis | The box on desktop (interactive) |
| `AskCharisStates.dc.html` | Website: Ask Charis | Did you mean, shops in a place, no shops there, price question, no answer yet, can't load |
| `AskCharisPhone.dc.html` | Website: Ask Charis | The box on a phone, full screen |
| `AskPanel.dc.html` | Website: Ask Charis | The chat panel itself, shared: every page screen opens it from its Ask Charis button (press Play on a page screen) |
| `AdminAnswers.dc.html` | Staff admin: Website answers | Answers list |
| `AdminAnswerEdit.dc.html` | Staff admin: Website answers | Add or edit an answer, with live preview |
| `AdminUnanswered.dc.html` | Staff admin: Website answers | Questions with no answer (Proposed, PRD Q8) |
| `canvas.json` | | Canvas layout: pages, positions, notes |
