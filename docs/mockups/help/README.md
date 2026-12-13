# Phase 7 mockups: Help in the admin and the portal

Drawn on 13 December 2026 for `docs/PRD.md` Part H and `docs/DESIGN.md` Part H. The Help box is the website's Ask Charis box (same button, panel, header, bubbles, pills, typing area and phone full screen as `docs/mockups/for-pages/`), with the words "Ask Charis", the Ask and Your questions tabs, the link pill and the Part H words. The admin screens follow the Staff admin layout (`docs/DESIGN.md` §8). Where a mockup and DESIGN Part H differ, **DESIGN Part H wins**; the mockups win on layout. Names, references and dates are examples. The files load `./support.js` and the shared `/_blob/` logo pictures the same way the `for-pages` files do, so view them on the Claude Design canvas.

| File | Screen |
|---|---|
| `AdminHelpBox.dc.html` | Admin page (1280px wide) with the Help box open on the Ask tab: a question, a written answer in steps and its Open Outlets link pill. The button shows Close while the box is open, as Ask Charis does |
| `PortalHelpPhone.dc.html` | Portal on a phone (375px), box full screen: "can I pay in two parts", "Nobody has written an answer for that yet.", Send to the Charis team and See common questions |
| `YourQuestions.dc.html` | The Your questions tab: one Waiting for a reply, one Answered (reply from Charis team, unseen yellow left bar) and one Closed |
| `AdminHelpAnswers.dc.html` | Help answers list (DESIGN §H5.1): tabs Answers and Questions for the team (2 waiting), Audience filter, Staff and Distributors rows |
| `AdminHelpAnswerEdit.dc.html` | Add or edit an answer (§H5.2): Audience first, Answer with a 1,000 counter, Link, live preview in the admin Help box |
| `AdminHelpQuestions.dc.html` | Questions for the team (§H5.3): a waiting card with the Reply field open and the close confirm, a second waiting card, an answered card with Change reply |
| `canvas.json` | Canvas layout |

## Known differences (DESIGN Part H wins)

- The page behind the box on AdminHelpBox is an example Outlets page, and its staff bar wraps to two lines at 1280px.
- The second waiting card on AdminHelpQuestions shows a small Reply button that opens the field; DESIGN §H5.3 does not name it.
- The Close confirm is drawn inline under the buttons; the build may use a dialog.
- The Help button's new-reply dot, the Did you mean, Sending, Sent, Too many waiting, Can't send and Can't load states, the empty Your questions state, the phone versions of the admin screens and the admin home tile (§H5.4) are not drawn.
- The typing area label "Type your question" is drawn visible (DESIGN §F3.2), unlike the older Ask Charis mockups.
