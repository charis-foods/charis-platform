# Phase 6 Design: the Charis Blog

**Status:** Draft v3, 6 December 2026 (v3: review round 2 of PR #66: same-person stale words, the no-profile Author list, the copy fallback. v2: review round 1 of PR #66: Delete draft, Open the post and Copy the address, one-live-post state, new refusal words), from the Phase 6 investigation canvas after the first five-reviewer review (S12, S15, S16 and the canvas notes fixed).
**Read with:** `docs/DESIGN.md` (colours, sizes, components; it wins on colour, size and state), `docs/phase-4/DESIGN.md` (the website page patterns and animation rule this phase reuses), `docs/phase-6/PRD.md`, `docs/phase-6/ARCHITECTURE.md`, `docs/phase-6/mockups/` (layout).

---

## 1. Look, colour and movement

- **Built from the website's own components** (owner, 6 December 2026, as Phase 4 DESIGN §2.1a): the page tops as About Us (title left, ringed photo right), the cream `About` band for the featured post and the closing band, `Card` (40px radius, `--shadow-card`, 1px white border) for post cards, the `about__button` pill (brown, yellow circle) for main actions, the header and footer unchanged. Nothing is drawn across the whole screen; content stops at 1440px; side margins 100px on desktop, 48px under 1025px, 20px under 650px.
- **Spacing as the Phase 4 pages:** 220px between sections on desktop and 140px on phones, 200px from the page top to the first section (140px on phones), 180px before the footer (140px on phones).
- **Colour:** every readable small text (dates, read time, roles, card summaries, labels above headings, hints) is `--text-body` `#696666`. `#9A9A9A` and the website's `#CAC3AB` label colour are never used for text (main DESIGN §2; the Phase 4 team's choice for labels). Topic tags are `--charis-brown` text on `--charis-cream`. Never white on yellow.
- **Shapes (main DESIGN §3):** standard and admin buttons 15px (`--radius-md`); pills `--radius-pill`; form fields 15px; cards and panels 40px (20px on phones); picture corners inside cards follow the card; tag pills `--radius-pill`.
- **Movement** (owner rule: pictures, buttons and design-like pieces only, never headings or text; card text never fades). AOS defaults as About Us (100px travel, 800ms, ease, `once: false`), turned off with reduced motion (ARCHITECTURE §6.3):

  | Animates | Effect |
  |---|---|
  | Blog home: the See our products pill at the top | `fade-up` |
  | The featured post's cover picture | `fade-right` |
  | The featured post's Read the post pill | `fade-up` |
  | Each card's cover picture (only the picture, inside the card) | `fade-up`, 100ms apart along a row |
  | Load more posts pill | `fade-up` |
  | Post page: the cover picture | `fade-up` |
  | Author box photo and author page photo (yellow-ringed circle) | `zoom-in` |
  | Closing band: its picture `fade-left`, its two pills `fade-up` | |

  **Never animated:** headings, the label above them, summaries, card text, tags, dates, author lines, the post's words, lists and quotes, pictures inside the post (the reading column stays still), topic buttons, share links, the header, footer and the Ask Charis button.
- **Ask Charis** (`docs/phase-4/DESIGN.md` §3.1): on every blog page. These carry `data-bottom-cta`, so the button moves up clear of them at 375px: See our products (top), Read the post, Load more posts, Try again, and the closing band's See our products and Where To Buy.

## 2. Website pages

### 2.1 Blog home (`/blog`), `BlogHome.dc.html` and `BlogHomePhone.dc.html`

- **Top** (About Us page top): label "Stories, recipes and news" (18px 700 `#696666`), title "The Charis Blog" (64px Nunito 900, 40px on phones), one line of lead text (18px `--text-body`), and the See our products pill (to `/#products`). Photo on the right: a Charis kitchen photo in the yellow-ringed circle (the existing About Us photo until Charis supplies one).
- **Topic buttons** under the top, 40px below it: All posts, Recipes, Our products, Healthy living, Distributors and supermarkets, News. 44px high, 15px radius, 1px `#696666` border, `--text-strong` 600 16px; the chosen one brown with white text and `aria-current="true"`. On phones they wrap onto as many lines as needed (no sideways scrolling).
- **Featured post** in the cream About band: cover (16:10, 30px radius) on the left, then the tag, title (44px 700, 28px on phones), summary, author line and the Read the post pill. The whole title is the link; the pill is a second link to the same post with the label "Read the post: {title}" for screen readers.
- **Section title** "Latest from Charis" (40px 700, 30px on phones) with the label "All posts" (or the topic's name). Left out, with its label, when there are no cards (only the featured post is live).
- **Cards:** `Card` look, 360px wide on desktop in a wrapping row, full width (up to 400px, centred) on phones. Inside: the cover (16:9, top corners follow the card), the tag, the title (24px 600), the summary (16px `#696666`, at most 3 lines), and the author line (36px photo or letter circle, name 15px 700, date and read time 14px `#696666`). The whole card is one link.
- **Load more posts** pill, centred, 80px under the cards; gone when there are no more.

### 2.2 Post page (`/blog/{slug}`), `Post.dc.html` and `PostPhone.dc.html`

- Reading column 720px wide, centred (20px sides on phones).
- "All posts" link, tag, title (52px 700; 34px on phones), summary (20px `--text-body`), author line (56px photo, name as a link to the author page, then "{role} · {date} · {n} min read" in 14px `#696666`).
- Cover: full content width on desktop (40px radius, at most 520px tall, `object-fit: cover`), the column width on phones (20px radius).
- **The post's text:** 19px (18px on phones), line height 1.75, `#2D2D2D`. Heading 30px 700 (26px on phones), 56px above; small heading 22px 700; paragraphs 22px apart; lists with 26px indent; quote with a 6px `--charis-yellow` bar on the left, 24px italic `--text-strong`; links `--charis-brown` 700 underlined; pictures full column width, 20px radius, with their description as the picture's `alt` and, when the description is under 120 characters, also shown under it in 15px `#696666`.
- **Share this post:** WhatsApp, Facebook, X, Copy link: 44px links, 15px radius, 1px `#696666` border, each with a 26px yellow circle holding a brown icon. Copy link shows "Link copied." in `--success` for 3 seconds, announced to screen readers.
- **Author box:** 1px `--border`, 40px radius (20px on phones), 100px photo (72px on phones), "Written by" label, name 24px 700, role, bio, "More posts by {first name}" link.
- **More from Charis** (label "Keep reading"): up to three cards; the section is left out when there are none.
- **Closing band** (cream About band): label "Made in Port Harcourt", heading "Try Charis at home", one line, the See our products and Where To Buy pills, and a product photo.

### 2.3 Author page (`/blog/author/{slug}`), `Author.dc.html`

- About Us top: role as the label, name as the title, bio, "{n} posts" ("1 post") in 18px 700, photo in a 300px yellow-ringed circle (200px on phones, above the text), or a cream circle with the first letter in brown when there is no photo.
- "Posts by {first name}" then cards as §2.1, 12 then Load more posts.

### 2.4 Footer, `Footer.dc.html`

- **Switch off** (today until the first posts are live): the website footer's Company column is About Us, Where To Buy, Distributors, Supermarkets, Become a distributor (and Distributor sign in from launch step 9), Contact Us: no Blog. The portal's is unchanged.
- **Switch on:** Blog after About Us, to `/blog` on the website (same tab) and to `https://foodsfromcharis.com/blog` on the portal. Nothing else moves.

### 2.5 States, `States.dc.html`

| State | Where | Look and words |
|---|---|---|
| Loading | home, author page | grey rounded shapes where the featured post and three cards go (`#F0F0F0`, no shimmer), announced "Loading posts" |
| Loading | post page | the "All posts" link and a grey block for the title and cover |
| No posts at all | home | "No posts yet. Come back soon." with the See our products pill |
| No posts in a topic | home | "No posts in {topic} yet." with an All posts button |
| One live post | home | the featured post only; no "Latest from Charis" section and no Load more |
| Can't load | home, post, author | "We can't load the blog right now." with a Try again pill (`data-bottom-cta`) |
| Load more failing | home, author page | the cards stay; under them "We can't load more posts right now." with Try again |
| Not live or unknown | post, author | the website's "Page not found" page |

## 3. Staff admin: Blog

### 3.1 Look

As main DESIGN §8 and the Phase 5 screens: the yellow strip "CHARIS STAFF AREA: distributors can't see this", then "Signed in as {name}" and Sign out; the brown bar with the logo on a white tile, the "Staff admin" badge and the links Queues, Applications, Distributors, Outlets, Website answers, **Blog**, Supermarkets, Business records, Orders, Notifications, Settings; the `--surface-alt` page; white panels (1px `--border`, 40px radius, 24px padding, no shadow); page titles 34px 900; tables with 13px 700 `#696666` headings; 44px controls; standard buttons with 15px radius.

Status badges use main DESIGN status styles, text plus colour: **Live** (success: `--success` background, white text), **Draft** (waiting: `--surface-alt` with a 1px border, `--text-strong`), **Taken down** (neutral: `--charis-cream` with a 1px `--charis-brown` border, brown text).

### 3.2 Blog posts (`/blog`), `AdminPosts.dc.html`

Title "Blog posts", the line "Posts on foodsfromcharis.com/blog. Changes show on the website within about 10 minutes.", My blog profile (link) and New post (button). Filters panel: Show (All, Drafts, Live, Taken down), Topic, search "Search titles and summaries". Table: cover (72 by 48, 10px radius), title (link) with the status line under it ("Live again since {date}" for a post published again after a take down), status badge, topic, author, last change. "{n} posts." under the table. Empty: "Nothing here yet." with New post. Under 650px each row is a card.

### 3.3 Writing template (`/blog/new`, `/blog/{id}`), `AdminPostEdit.dc.html`

- Main panel, in order: Title (22px 700 field, "32 / 90" count), Cover picture (picker, preview, Change picture), Describe the cover picture, Short summary ("83 / 200"), Author and Topic side by side (one column on phones), then Post.
- **Topic reminder** (shown only with Distributors and supermarkets): a neutral panel under the Topic field with the PRD §5 words and links to `/distributors`, `/supermarkets` and the terms page.
- **Post:** Write / Preview tabs (44px, 15px radius), the toolbar (44px square buttons with visible names for screen readers: Heading, Small heading, Bold, Italic, List, Numbered list, Quote, Link, Picture), then the text box (monospace 15px, line height 1.8, at least 520px tall, "1,240 / 20,000"). Help under it: "Use the buttons, or type the marks yourself. Preview shows the post as readers will see it. Links start with https:// or are a page on our website, such as /where. Up to 10 pictures. Prices, phone numbers, emails and @handles can't be saved."
- **Side panel** (under the form on phones): Status (badge, characters, words, read time, address with its fixed or "follows the title until published" note), the buttons (Draft: Save draft, Preview, Publish, then Delete draft in the destructive style; Live: Save changes, Open the post, Copy the address, Take down; Taken down: Save changes, Publish again, View history), the "still missing" line under Publish ("To publish, add: cover picture, summary."), then "What readers will see": the share card preview and the blog card preview, then History.
- **Phones:** the buttons stick to the bottom of the screen in a white bar with a top border (as Outlets).
- **Errors:** each beside its field in 14px 700 `--error` with the field's 2px `--error` border, and "Not saved. Check the fields marked below." at the top. Typed text stays.

### 3.4 Confirms, live and taken down, `AdminPublish.dc.html`

The two-step confirmation (main DESIGN §9 row 17), with the PRD FR-67 words: Publish, Update the live post, Take down (destructive style), Delete draft (destructive style). After each: "Published. It will be on the blog within about 10 minutes.", "Saved. Readers will see it within about 10 minutes.", "Taken down. It will be gone from the blog within about 10 minutes.", "Draft deleted." A stale save shows the PRD words in the error panel at the top, keeping the form.

**Checking the share card** (live posts): under Open the post and Copy the address, the line "Once the post shows on the blog (up to about 10 minutes), paste the address into WhatsApp to yourself. The card should show the title and picture." Copy the address says "Address copied.", or, when the browser refuses, "Copy this address: {address}" with the address selected

### 3.5 History (`/blog/{id}/history`)

A list, newest first: what happened, who, when (Lagos time); each edit opens to show the before and after of each changed field, the before in a `--surface-alt` box and the after in a white box, labelled "Before" and "After" (never colour alone).

### 3.6 My blog profile (`/blog/profile`), `AdminProfile.dc.html`

Name readers see, Role, Photo (round 96px preview, Change photo, Remove photo), Short bio ("118 / 300"), Save profile. The help line under Name: "Your name, role, photo and bio show on your posts and your author page, and stay on your posts if you leave Charis." Beside it, "What readers will see": the author box preview.

### 3.7 Phone, `AdminPhone.dc.html`

At 375px: the list as cards (cover, title, status badge, topic, author, last change), the writing template in one column with the sticky bar, and the side panel under the form.

### 3.8 Words for refusals

| Detail | Words beside the field |
|---|---|
| `too_short`, `too_long` | "Use {min} to {max} characters." (or "Use up to {max} characters.") |
| required at publish | "Add this before publishing." |
| `required` on the title, on any save | "Add a title to save." |
| `no_prices` | "Don't put prices on the website." |
| `no_long_numbers` | "Don't put phone or bank numbers here, and write dates with the month as a word." |
| `no_contact` | "Don't put email addresses or @handles in posts. People can reach Charis from the Contact page." |
| `bad_link` | "Links must start with https:// or be a page on our website, such as /where." |
| `contact_link` | "Don't link to WhatsApp chats, since they carry a phone number. Link to the Contact page instead." |
| `bad_picture` | "Add pictures with the Picture button." |
| `too_many_pictures` | "A post can have up to 10 pictures." |
| `missing_picture` | "A picture in this post didn't finish uploading. Add it again." |
| `not_allowed` (author) | "Choose a current staff member." |
| `invalid_status` | "This post has changed status. Reload to see it." |
| network failure | "Not saved. Check the connection and try again. Your text is still here." |
| a refused Publish (fields at the top) | "Not published. Check the fields marked below." ("Not saved. Check the fields marked below." is for saves only) |
| Save changes with nothing changed | "No changes to save." |
| `gone` | "This post is already deleted." (then back to the list) |
| `not_found` (an action on a post that was never saved) | "This post was not saved. Your text is still here. Save it again." (the screen saves a new post before it publishes it, so this is rare) |
| stale, by someone else | "{name} changed this post at {time}. Your changes are still here: copy anything you need, then reload." |
| stale, by the same person | "You saved this post at {time} from another screen. Your changes are still here: copy anything you need, then reload." |
| no blog profile (Author field) | the list of colleagues as usual, and beside it "Save your blog profile first." with a link to My blog profile; a colleague can be chosen and the post published; typed text stays |

## 4. Accessibility checklist for this phase

- One `h1` per page (the page or post title); headings in order; the post's `##` is `h2` and `###` is `h3`.
- Every picture has its description as `alt`; a decorative grey loading shape is hidden from screen readers.
- Topic buttons are links with `aria-current`; Load more posts is a button that moves focus to the first new card.
- Share links name their target ("Share on WhatsApp"); Copy link's result is announced.
- The toolbar is a `role="toolbar"` with named buttons and arrow-key movement; Write and Preview are tabs.
- 44px targets, visible focus (main DESIGN §8), no side scroll at 375px, AA contrast for every text listed in §1.

## 5. New styles (Pending the owner's approval)

Added to main DESIGN §9 as one Pending row: topic buttons and tag pills; the reading column sizes and the quote's yellow bar; share links with yellow icon circles; the author box; the grey loading shapes; the admin Live, Draft and Taken down badges as mapped in §3.1; the Before and After boxes in History; the Distributors and supermarkets reminder panel.

## 6. Mockups

`docs/phase-6/mockups/` (README there). Where they differ from this file, this file and `docs/DESIGN.md` win on colour, size and state; the mockups win on layout.
