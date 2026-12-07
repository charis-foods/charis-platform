# Supermarket Orders and Distributor Earnings (Phase 3) — mockups

Saved on 4 December 2026 from the Claude Design canvas **"Charis Supermarket Orders — Phase 3 mockups"**:
https://claude.ai/artifact/6wCSFywfQk2ANGhgonDL6F

This folder is a snapshot of that canvas, so the agreed screens stay in the repo even if the canvas changes. The live canvas is the easiest way to view them: open it and press **Play** on a screen marked interactive to click through it. Requirements are in `docs/PRD.md` Part S and screen rules in `docs/DESIGN.md` Part S.

These mockups were drawn before v2 of `docs/DESIGN.md` Part S (the review of PR #26). Where they differ, for example colours, the adjustment tick, where the payout account is entered, the phone-change warning and the record-payment fields, `docs/DESIGN.md` Part S wins.

**All prices, quantities, delivery charges, invoice numbers and people are made-up examples.** Shop names are from Where To Buy; the distributors are made up.

## Screens

| File | Canvas page | Screen |
|---|---|---|
| `AdminOrders.dc.html` | Staff admin | Supermarket orders list with tabs: to deliver, delivered not paid, complete, cancelled (interactive) |
| `AdminAccounts.dc.html` | Staff admin | Supermarket accounts list |
| `AdminPayouts.dc.html` | Staff admin | Distributor payouts list: each linked distributor with due, pending, adjustments and payable now |
| `Main.dc.html` | Staff admin | New order: pick a branch, change quantities and the delivery charge; the summary shows the invoice total and the distributor's share (interactive) |
| `AdminOrder.dc.html` | Staff admin | Order page: mark delivered with fewer cartons, then record payments (interactive) |
| `AdminAccount.dc.html` | Staff admin | Account page: branches with their own distributors, and the statement |
| `AdminOwed.dc.html` | Staff admin | Who owes us, oldest delivery first |
| `AdminPayout.dc.html` | Staff admin | Distributor payout with the phone check (interactive) |
| `AdminPhoneOrder.dc.html` | Staff admin | Order page on a staff phone |
| `PortalSupermarkets.dc.html` | Distributor portal | My supermarkets, with a shop filter (interactive) |
| `PortalPayouts.dc.html` | Distributor portal | Payout account and payouts (interactive) |
| `PortalPhone.dc.html` | Distributor portal | My supermarkets on a phone |
| `AdminAccountForm.dc.html` | Staff admin | New or edit supermarket account |
| `AdminPrices.dc.html` | Staff admin | Settings › Prices with the supermarket price and margin columns |
| `AdminDistributor.dc.html` | Staff admin | Distributor admin page, Supermarkets tab |
| `canvas.json` | — | Canvas layout: pages, positions, notes |

## Files and images

- The `.dc.html` files are Claude Design components. They render inside the Design canvas, not as plain web pages. Use them as the design reference with `docs/DESIGN.md`; none of their code is copied into the apps.
- The logo in the files points to the canvas's upload `/_blob/66d925aa2205f58106aac6f2641fe818`, which is `assets/charis-logo.png` (the same file as in `docs/mockups/where-to-buy/assets/`).
