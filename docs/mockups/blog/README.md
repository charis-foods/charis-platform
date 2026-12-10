# Charis Blog (Phase 6) mockups

Saved on 6 December 2026 from the Phase 6 canvas **"Charis Phase 6: Blog"** (first drawn for the investigation, published at https://claude.ai/artifact/59h77GpzwHRJTxrTc2URBW, and updated after the first five-reviewer review with the owner's answers D1 to D7).

This folder is a snapshot of that canvas, so the screens stay in the repo even if the canvas changes. The `.dc.html` files need the canvas runtime, so open them in the canvas, not from the repo. None of the boards is interactive: each state is drawn side by side. Requirements are in `docs/PRD.md` Part B and screen rules in `docs/DESIGN.md` Part B; where they differ, `docs/DESIGN.md` Part B and `docs/DESIGN.md` win on colour, size and state, and these mockups win on layout.

**All names, posts and dates are made-up examples.** Pictures are coloured placeholders until Charis supplies photos, and the logo is drawn as a yellow "C" circle (the apps use the real logo). The small dashed "moves" labels mark the only things that animate (DESIGN §B1); they are not part of the design.

## Screens

| File | Screen |
|---|---|
| `BlogHome.dc.html` | Blog home, desktop: About Us top, topic buttons, featured post in the cream band, 12 cards, Load more posts, footer with Blog |
| `BlogHomePhone.dc.html` | Blog home at 375px |
| `Post.dc.html` | Post page, desktop: every mark, share links, author box, More from Charis, closing band |
| `PostPhone.dc.html` | Post page at 375px |
| `Author.dc.html` | Author page: 3 posts and 3 cards |
| `States.dc.html` | Website states: loading, no posts, no posts in a topic, can't load, Load more failing, Page not found |
| `Footer.dc.html` | Website and portal footers with the blog switch off and on |
| `AdminPosts.dc.html` | Blog posts list and its empty state |
| `AdminPostEdit.dc.html` | The writing template with the Distributors and supermarkets reminder and a refused save keeping the text |
| `AdminPublish.dc.html` | Publish, update a live post, take down, Taken down, delete a draft, a stale save, history before and after |
| `AdminProfile.dc.html` | My blog profile |
| `AdminPhone.dc.html` | The admin at 375px: list cards and the writing template with the sticky bar |
| `canvas.json` | Canvas layout |

## What changed from the investigation canvas

- Readable small text is `#696666` (never `#9A9A9A` or `#CAC3AB`); buttons and fields use the 15px radius, cards 40px, pills the pill radius (review S12).
- 12 cards before Load more posts; the author page's count matches its cards; phone frames are 375px; topic buttons wrap instead of scrolling sideways (notes).
- The admin bar has Business records and the strip reads "CHARIS STAFF AREA: distributors can't see this" (`docs/DESIGN.md` §R1).
- Take down says the post "stays here as Taken down"; every confirm says "within about 10 minutes" (owner, D3).
- The Distributors and supermarkets reminder (owner, D6); the footer in both switch states on the website and the portal (owner, D7); the website's loading, empty and failure states (review S15).
- Only pictures and buttons are marked to move; card text stays still (review note).

## Files

The `.dc.html` files are Claude Design components. They render inside the Design canvas, not as plain web pages, and none of their code is copied into the apps.

**Superseded on covers (owner, 10 December 2026):** the boards draw covers cropped to fill their frame. Covers are shown whole on a cream background (DESIGN §B2.1 and §B2.2); the written design wins.
