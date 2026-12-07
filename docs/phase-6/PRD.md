# Charis Blog: foodsfromcharis.com/blog (Phase 6)

**Product Requirements Document** | Draft v3 | 6 December 2026 (v3: review round 2 of PR #66: same-person stale words, repeats and gone in the criteria, the no-profile Author list, a date before "at" reworded. v2: review round 1 of PR #66: topic values, the rewording table, the pre-share check, Delete draft on screen, repeats and gone posts, author addresses, "Live again since", no-profile writers. v1: written from the Phase 6 investigation and its five-reviewer review (round 1: B1, B2, S1 to S16, D1 to D7 and the notes), with the owner's answers of 6 December 2026 built in.)
**Read with:** `docs/PRD.md` (Phase 1), `docs/phase-4/PRD.md` (the website pages and Ask Charis, whose text rules this phase reuses), `docs/DESIGN.md` (styles), `docs/phase-6/DESIGN.md` (screens), `docs/phase-6/ARCHITECTURE.md` (how it is built), `docs/phase-6/mockups/`.

Every business choice in this PRD is a **Decision** by the owner (6 December 2026), except those §11 marks as the builder's choices, which the owner can change. The limits (characters, picture sizes, counts) are the team's design. There are no open questions.

---

## 1. Product objective

The owner, 6 December 2026: staff write blog posts in the admin site using a ready template, press Publish, and the post appears on a Medium-style blog that shows every post with its author.

Phase 6 has two parts:

1. **The blog on the website** at `foodsfromcharis.com/blog`: a list of posts, one page per post, one page per author, share links, a sitemap and an RSS feed. It is a section of the existing website (`apps/website`) and uses its header, footer, cards and buttons.
2. **Blog in the staff admin** (`admin.foodsfromcharis.com/blog`): staff write, preview, publish, edit, take down and keep a short author profile.

**Outcomes** (the owner sets any targets): people find Charis through useful posts (recipes, how the foods are made, news), distributors and supermarkets get a plain place to read about working with Charis, and shared links look right on WhatsApp and Facebook. Phase 6 adds no tracking and no analytics service. **The one number to watch:** the number of live posts at each weekly look (ARCHITECTURE §11.1 "When something breaks"), noted with the date in the weekly-look log for the first three months after the footer link goes live, with no claim about what the blog causes. A share card check is part of every publish (FR-64), not a measure.

## 2. Words used in this document

| Word | Meaning |
|---|---|
| **Post** | One blog article: title, cover picture and its description, short summary, author, topic and the text (FR-66). |
| **Draft** | A post that has never been published. Only staff see it. |
| **Live** | A published post. Everyone can read it. Stored as `published`. |
| **Taken down** | A post that was live and was taken down. Only staff see it; it can be edited and published again. Stored as `unpublished`. |
| **Author** | A staff member's blog profile: the name readers see, a role, a photo and a short bio (FR-68). |
| **Topic** | One of five fixed topics; each post has exactly one. |
| **Marks** | The few plain-text signs the post box understands, such as `**bold**` (FR-66). |
| **Share card** | The title, summary and picture WhatsApp, Facebook and X show for a shared link. |
| **Blog switch** | The setting in the website and portal code that shows the footer's Blog link (FR-63). |

## 3. Scope

| Area | In Phase 6 | Later, or never |
|---|---|---|
| Blog home | `/blog` with the page heading and the list of all posts as cards, newest first, then Load more (FR-60) | A home page "From our blog" row (decide after a few posts are live) |
| Post page | `/blog/{post address}` with share links, the author box, three more posts and links to products and Where To Buy (FR-61) | Comments, likes, reactions, follows |
| Author page | `/blog/author/{author address}` (FR-62) | Guest or outside authors; several authors on one post |
| Getting there | Footer Blog link on the website and portal, behind the blog switch (FR-63) | A header menu item |
| Sharing and search | Share cards from the website's Worker, a sitemap, `/blog/rss.xml` (FR-64) | Newsletter sign-up, email to readers, tracking links |
| Writing | One writing template in the admin with a small toolbar, Preview, pictures (FR-66, FR-69) | A Word-like editor (it can replace the post box later and still save the same marks); scheduled publishing; tags |
| Publishing | Publish, edit a live post, take down, publish again, delete a draft that was never published (FR-67) | Approval steps; rolling back to an old version (history keeps the old text, FR-67) |
| Authors | Staff only, one profile each (FR-68) | Reader accounts |

## 4. Roles and permissions

As in earlier phases, there is one staff role, **admin**, and admins need their second factor (main ARCHITECTURE §5.4). Every staff member is an admin, so every staff member can write and publish (owner, 6 December 2026: no approval step).

| Capability | Visitor | Distributor (portal) | Admin |
|---|---|---|---|
| Read live posts, author pages, the sitemap and RSS | Yes, no sign-in | Yes, on the website | Yes, on the website |
| See drafts and taken down posts | No | No | Yes, in the admin |
| Write, publish, edit, take down, delete a never-published draft | No | No | Yes |
| Choose the author of a post | No | No | Yes: any current admin who has a blog profile (§11, builder's choice) |
| Edit a blog profile | No | No | Only their own (My blog profile) |

## 5. Content rules (every post and profile)

- **No prices** (Phase 1 rule): a naira price or a price-like number is refused, with the same rule and words as Website answers (`docs/phase-4/PRD.md` FR-45): "Don't put prices on the website."
- **No phone, bank or other long numbers:** 8 or more digits in a row (after spaces, dots, slashes, commas, brackets, `+` and hyphens between them are removed) are refused with "Don't put phone or bank numbers here, and write dates with the month as a word." So a date is written "6 December 2026", never "06/12/2026".
- **No email addresses or social handles** in what readers see (FR-66): something shaped like `name@place.com` or a word starting with `@` is refused with "Don't put email addresses or @handles in posts. People can reach Charis from the Contact page."
- **Checks run on the words readers see only.** Link addresses and picture addresses are checked separately (ARCHITECTURE §4.2), so a picture's file name never trips the number check.
- **No shop contact details** (owner, 6 December 2026, Phase 2): a post may link to Where To Buy, never give a shop's phone, WhatsApp, email or website.
- **Distributors and supermarkets posts** (owner, D6): no second check. When that topic is chosen, the writing template shows: "Link to the For distributors page, For supermarkets page or the terms rather than writing earnings, delivery or terms here. Those pages are kept up to date."
- **Pictures** (owner, D4 Q11): Charis's own photos only, and a photo with a person in it only with that person's OK. Each picture needs a description for people who cannot see it.
- **No long dashes** in any text we write (screens, seeded words, the Worker's tags, the sitemap and RSS) (CLAUDE.md). Staff-typed posts are shown as typed.
- **Plain English**, short sentences.
- **Known rewordings** (the checks are simple, so some ordinary phrases trip them; staff reword, as in Phase 4):

| Typed | Why it is refused | Write instead |
|---|---|---|
| "Bake at 180 for 25 minutes" | a number of 100 or more before "for" looks like a price | "Bake at 180 degrees for 25 minutes" |
| "Serves 100 per tray" | a number of 100 or more before "per" | "Serves about a hundred" or "Serves 100 people on a tray" |
| "06/12/2026" | the digits join into 8 or more | "6 December 2026" |
| "the 2026/27 season" | a number of 100 or more followed by "/" looks like a price | "the 2026 to 2027 season" |
| "In 2026 for the first time" | a number of 100 or more before "for" looks like a price | "For the first time this year" or "In 2026, for the first time" |
| "On 6 December 2026 at the market" | a year before "at" looks like a price | "At the market on 6 December 2026" |

In general a year (any number of 100 or more) straight before "for", "per", "at", "from", "each" or "/" looks like a price: move the year to the end of the sentence or add a comma after it.
| "Call 0803 123 4567" | a phone number | link to the Contact page |
| "Follow @charisfoodng" | an @handle | "Follow us on Instagram" (the footer has the links) |
| "500 naira", "N500", "#500" | prices | leave prices out; the portal shows them after approval |

Prices written fully in words ("five hundred naira") are not caught (a known limit, as Phase 4). Staff are trusted.

## 6. Website

### FR-60: Blog home (`/blog`)

- **Owner decision (owner, 7 December 2026, looking at `/blog`: "we dont need all this" … "we just need the all posts the page is too noisy"):** the home is only the page heading and the list of all posts. The intro line, the See our products button at the top, the topic buttons (and `?topic=` on the home) and the featured "Newest post" block are gone. Topics still exist on posts: staff choose one in the admin and it shows as the card's tag; the home simply has no topic filter. The older mockup boards (`BlogHome`, `BlogHomePhone`, `States`) are superseded on these points and are not redrawn.
- The page top as About Us (the Phase 4 page tops): the small label "Stories, recipes and news" and the title "The Charis Blog", with the ringed photo. No lead line and no button.
- **Cards** for every live post, newest first (the newest post is simply the first card): cover, topic tag, title, summary, author photo and name, date and read time. The first load shows every card the database returns (up to 13), then **Load more posts** adds the next 12, until there are no more (then the button goes). A `?topic=` in the address is ignored.
- **States:** Loading (grey shapes where the cards will be), no posts at all ("No posts yet. Come back soon." with See our products), can't load ("We can't load the blog right now." with Try again) and Load more failing ("We can't load more posts right now." with Try again, keeping the cards already shown) (DESIGN §2.5).

**Acceptance criteria**
- **AC-60.1:** Only live posts show, as cards, newest first by first publish date; the first card is the newest post. No intro line, See our products button, topic buttons, featured post or "Latest from Charis" heading show (owner, 7 December 2026).
- **AC-60.2:** With 13 live posts, 13 cards show and Load more posts never shows; with 14, 13 cards show, Load more adds the 14th and then goes. A post published between two loads never makes a card show twice. With one live post, one card shows.
- **AC-60.3:** The home has no topic filter: `/blog?topic=...` shows all posts, and each card shows its post's topic as its tag (owner, 7 December 2026; this replaces the earlier topic-button criterion).
- **AC-60.4:** Every state in DESIGN §2.5 has its words and its Try again where named.
- **AC-60.5:** No side scroll at 375px, and the layout matches DESIGN §2 at desktop and 375px.

### FR-61: Post page (`/blog/{post address}`)

- All posts link, topic, title, summary, author line (photo, name linking to the author page, role, first publish date, read time), cover picture, the post, share links, the author box (photo, name, role, bio, More posts by {name}), three **More from Charis** cards (the newest other live posts of the same topic, filled up with the newest others), and a closing band with See our products and Where To Buy.
- The post shows only what the marks allow (FR-66). Typed HTML shows as plain text. Links to `foodsfromcharis.com` pages open in the same tab; other links open in a new tab. A picture whose address is not one of Charis's blog pictures is not shown.
- The date shown is the first publish date, also after an edit or a re-publish.
- **Read time** is the number of words divided by 200, rounded up, at least 1 ("4 min read").
- An address that is not a live post (never existed, a draft, taken down) shows the website's "Page not found" page.

**Acceptance criteria**
- **AC-61.1:** A live post shows every part listed; a draft or taken down post's address shows "Page not found" (with the 404 status once the Worker is live, FR-64).
- **AC-61.2:** Every mark in FR-66 shows as DESIGN §2.2 draws it; typed `<script>`, `<img>` and other HTML show as text; a `javascript:`, `data:` or other non-https link shows as plain text, not a link.
- **AC-61.3:** Read time is 1 min for 1 to 200 words, 2 min for 201 to 400 (199, 200 and 201 words tested).
- **AC-61.4:** More from Charis shows up to three other live posts, never the post itself, and leaves the section out when there are none.

### FR-62: Author page (`/blog/author/{author address}`)

- Top as About Us: role as the small label, name as the title, bio, the number of live posts ("3 posts", "1 post"), and the photo in a yellow-ringed circle (a yellow circle with the first letter of the name when there is no photo).
- Their live posts as cards, newest first, 12 then Load more posts.
- An author with no live posts, or an unknown address, shows "Page not found".

**Acceptance criteria**
- **AC-62.1:** The post count equals the number of cards the page can load; drafts and taken down posts are never counted or shown.
- **AC-62.2:** An author with only drafts or taken down posts, and a former staff member with live posts, behave as stated (the second shows normally, D5).

### FR-63: Getting to the blog

- **Footer:** the website footer's Company column's Blog link goes to `/blog` (an in-app link). The old link to `http://blog.charisfood.com` is removed. The link shows only when the **blog switch** is on (owner, D4 Q1).
- **Portal footer** (owner, D7): Blog after About Us, to `https://foodsfromcharis.com/blog`, behind the portal's own blog switch, turned on in the same release as the website's.
- **When the switch goes on:** only after the first posts are live, the Worker is live and its checks pass (ARCHITECTURE §10), so a shared link never shows the plain site card (owner, D4 Q12; risk in the investigation).
- **Website link on now** (owner, 7 December 2026: "link the blog to the about us and footer"): the website's switch is on in the code, so Blog shows in the About menu (desktop dropdown and phone menu) and the footer's Company column, going to `/blog`. The portal's own switch stays off until launch step 9, since the portal links to the live `foodsfromcharis.com`, still the old site until the domain moves. The website is not live until the domain moves, so nothing public changes yet.
- **No header menu item** (owner, D4 Q2); **no home page blog row** in Phase 6 (D4 Q3).
- Each post ends with links to Our Products (`/#products`) and Where To Buy (`/where`). Posts may link to `/product/{syrup,grain,meal,oats,date}`, `/where`, `/distributors`, `/supermarkets` and `/contact`.

**Acceptance criteria**
- **AC-63.1:** With a switch off, its footer does not show Blog (the website's is on from 7 December 2026, the portal's stays off until launch step 9); with it on, the website footer's Company column is About Us, Blog, Where To Buy, Distributors, Supermarkets, Become a distributor (and Distributor sign in from launch step 9), Contact Us, with Blog going to `/blog`, and the portal's shows Blog after About Us going to `https://foodsfromcharis.com/blog`.
- **AC-63.2:** The header menu is unchanged (Phase 4 AC-42.2 still passes).
- **AC-63.3:** Phase 4 AC-42.1's footer list is read with Blog present only when the blog switch is on (this criterion replaces its Blog item; its other items are unchanged).

### FR-64: Sharing, search engines and RSS

- **Share links** (owner, D4 Q9): WhatsApp, Facebook, X and Copy link, as plain links with no tracking. Copy link says "Link copied." (or "Copy this link: {address}" with the address selected when the browser refuses).
- **Share cards** (owner, D2): when a post, the blog home or an author page is shared, WhatsApp, Facebook and X show its own title, summary and picture. The website's Cloudflare Worker fills these in for `/blog` addresses (ARCHITECTURE §7).
- **Sitemap** at `/sitemap.xml`: the website's real pages and every live post and author page. `robots.txt` names it.
- **RSS** at `/blog/rss.xml` (owner, D4 Q10): the newest 20 live posts.
- **Pre-share check** (staff): a live post's side panel has **Open the post** and **Copy the address**. Once the post shows on the blog (not "Page not found"; this can take up to about 10 minutes after publishing), staff paste the address into WhatsApp to themselves once; the card should show the post's title and picture. If it shows "Charis Foods Limited" with no picture, they tell the lead developer (ARCHITECTURE §10 failure table).

**Acceptance criteria**
- **AC-64.1:** A post's address returns its own `<title>`, description, canonical address, `og:title`, `og:description`, `og:image`, `og:url`, `og:type` `article` and `twitter:card` `summary_large_image`, with `&`, `<`, `"` and `'` escaped; a draft or taken down post's address returns status 404 with the "Page not found" page.
- **AC-64.2:** If the database is slow (over 3 seconds) or fails, a `/blog` address still returns the plain website page with status 200, never a 404.
- **AC-64.3:** `/sitemap.xml` and `/blog/rss.xml` are valid XML listing exactly the live posts (and, for the sitemap, the real pages and the author pages with a live post).

## 7. Staff admin

### FR-65: Blog posts list (`/blog` in the admin)

- **Blog** in the admin bar after Website answers (DESIGN §3.1).
- Every post with its cover, title, status (Draft, Live, Taken down) with a line under the title ("Not published yet", "Live since 3 December 2026", "Live again since 5 December 2026" for a post published again after a take down, "Taken down 2 December 2026 by Ada O."), topic, author and last change.
- A Show filter (All, Drafts, Live, Taken down), a Topic filter, search on titles and summaries, New post and My blog profile.
- Phones: the table becomes cards (as Website answers).
- Empty: "Nothing here yet." with New post. Loading and can't-load as the other admin lists.

**Acceptance criteria**
- **AC-65.1:** Only admins can open it (signed out, a distributor and an admin without the second code are turned away as elsewhere).
- **AC-65.2:** Each filter and the search show exactly the matching posts; the list works at 375px with no side scroll.

### FR-66: Writing a post (`/blog/new`, `/blog/{id}`)

One screen, the writing template:

| Field | Rule |
|---|---|
| **Title** | 3 to 90 characters. Needed to save anything. |
| **Cover picture** | Needed to publish (FR-69). |
| **Describe the cover picture** | 3 to 150 characters; needed to publish. |
| **Short summary** | 10 to 200 characters; needed to publish. |
| **Author** | A current admin's blog profile; starts as the writer's own. Needed to publish. A writer with no blog profile still sees the list of colleagues with profiles, with "Save your blog profile first" and a link to My blog profile beside it; they can choose a colleague and publish, and everything typed stays. |
| **Topic** | One of Recipes, Our products, Healthy living, Distributors and supermarkets, News (owner, D4 Q6). Needed to publish. |
| **Post** | Up to 20,000 characters; at least 200 characters to publish; up to 10 pictures. |

- **Characters** are the one length unit: every limit counts characters after the start and end spaces are trimmed; a line break counts as one.
- **Saving a draft** needs only a title. Every maximum and every text rule (§5) applies to every save. The minimums and the needed fields apply when publishing and to every save of a live post, so a live post always meets them.
- **The post box** (owner, D4 Q8): plain text with marks, a toolbar and a Write / Preview switch. The marks: `## ` heading, `### ` small heading, `**bold**`, `*italic*`, `- ` list, `1. ` numbered list, `> ` quote, `[words](address)` link, `![description](picture)` picture. The toolbar buttons (Heading, Small heading, Bold, Italic, List, Numbered list, Quote, Link, Picture) put the marks around the chosen words. Link asks for the address; Picture opens the picture picker and asks for its description. No colours, fonts or sizes.
- **Links** must start with `https://` or be a page on the website (starting with a single `/`). Anything else is refused with "Links must start with https:// or be a page on our website, such as /where."
- **Preview** shows the post exactly as the website will (the same rules, ARCHITECTURE §6).
- **Side panel:** status, characters and words, read time, the post's address (made from the title; fixed from the first publish), a preview of the share card and of the blog card, and the buttons Save draft, Preview, Publish and Delete draft (or, once live, Save changes, Open the post, Copy the address and Take down; once taken down, Save changes and Publish again). Under Publish a line says what is still missing.
- **Distributors and supermarkets** topic reminder (§5, D6).
- **Typed text is never lost:** a refused or failed save (rules, a stale screen, a lost connection) keeps everything typed on the screen, with the problem beside its field and "Not saved." at the top. Leaving with unsaved changes asks "Leave without saving? Your changes will be lost." (Stay, Leave).

**Acceptance criteria**
- **AC-66.1:** Each length is refused one character over and accepted at the limit; the publish minimums are refused one under at Publish and on a live post's save, and allowed in a draft.
- **AC-66.2:** Each §5 rule refuses with its words beside the field, in the title, summary, cover description and the post's visible words; a picture or link address never trips them; a phone number next to a picture is still refused.
- **AC-66.3:** Preview and the website show the same result for the shared test fixture (ARCHITECTURE §6).
- **AC-66.4:** After any refused or failed save every typed field is still there.
- **AC-66.5:** The template works at 375px with the buttons in a bar at the bottom.

### FR-67: Publish, edit a live post, take down, delete a draft

| Action | Allowed from | Result |
|---|---|---|
| Save draft | Draft | stays Draft |
| Save changes | Live, Taken down | stays as it is; on a live post the change shows on the website **within about 10 minutes** |
| Publish | Draft, Taken down | Live; the first publish fixes the address and the first publish date |
| Take down | Live | Taken down; it stays in the list and can be edited and published again |
| Delete draft | a Draft never published | gone from the list; its history stays |

- **Publish** asks once (owner, D4 Q4): "Publish this post? "{title}" by {author} will be on foodsfromcharis.com/blog for everyone within about 10 minutes. Its address, foodsfromcharis.com/blog/{address}, can't be changed after this." (Not yet, Publish).
- **Save changes on a live post** asks once (owner, D4 Q5): "Update the live post? Readers will see your changes within about 10 minutes." (Not yet, Update).
- **Take down** asks once: "Take down this post? It will be gone from the blog within about 10 minutes, and its address will show Page not found. It stays here as Taken down, and you can edit it and publish it again." (Keep it live, Take down).
- **Delete draft** asks once: "Delete this draft? It has never been published. This can't be undone." (Keep it, Delete).
- **No other delete** (builder's choice, §11): a published post is taken down, never deleted.
- A deleted draft's history stays in the database; no screen shows it.
- **History** (`History` link): every create, edit, publish, take down and delete with who and when, and for each edit the words before and after for the title, summary, post, cover, cover description, topic and author, so a wrong edit can be checked and typed back. There is no restore button.
- **Stale screens:** if someone else saved the post since the screen loaded, Save says "Ada O. changed this post at 10:42. Your changes are still here: copy anything you need, then reload." and nothing is saved. If the same person saved it from another screen, it says "You saved this post at 10:42 from another screen. Your changes are still here: copy anything you need, then reload."
- **Repeats:** pressing Save, Publish or Take down again after the first press already worked (a lost reply, a double tap) is not an error: if nothing differs from what was saved and the same person made the last change, the screen shows the saved result.
- **Gone:** acting on a draft deleted from another screen says "This post is already deleted." and goes back to the list.

**Acceptance criteria**
- **AC-67.1:** Only the moves in the table succeed; every other move is refused and changes nothing (no history line).
- **AC-67.2:** The address is fixed from the first publish; the first publish date never changes.
- **AC-67.3:** Each action writes exactly one history line; a refused action writes none; edit lines hold before and after.
- **AC-67.4:** By two different admins, or with different fields: two saves of the same version end as one saved and one stale; two publishes at once end as one Live and one stale.
- **AC-67.5:** Every confirm says "within about 10 minutes" where shown above.
- **AC-67.6:** A repeat by the same person with nothing different (Save, Publish or Take down pressed again after it worked) ends as done, with no second history line.
- **AC-67.7:** Any action on a deleted draft, including saving a new post with its id, answers "This post is already deleted." and changes nothing.

### FR-68: My blog profile (`/blog/profile`)

- **Name readers see** (2 to 60 characters, needed), **Role** (up to 60), **Photo** (optional; FR-69), **Short bio** (up to 300). The §5 rules apply to all three texts.
- A staff member can be chosen as an author only once their profile has a name.
- The screen says: "Your name, role, photo and bio show on your posts and your author page, and stay on your posts if you leave Charis." (owner, D5).
- The author's address is made from the name and follows it until the author's first post goes live; after that it is fixed, so links never break.
- **Former staff** (owner, D5): a removed admin's profile stays, with their name and photo, on their posts and author page. They can no longer be chosen as the author of a post they are not already on. A picture that is wrong or was used without consent is removed by the lead developer (ARCHITECTURE §9).

**Acceptance criteria**
- **AC-68.1:** A staff member can save only their own profile; the rules and limits apply as listed.
- **AC-68.2:** A removed admin's posts still show their name and photo; they are not offered in the Author list for other posts.

### FR-69: Pictures

- JPEG, PNG or WebP (HEIC and other types refused: "{file} couldn't be added. Use JPG, PNG or WebP. On an iPhone, take a screenshot of the photo and choose that.", the receipts precedent, main ARCHITECTURE §4.5).
- A picture over 20 MB is refused before anything else: "{file} is over 20 MB. Choose a smaller picture."
- The admin shrinks each picture in the browser to at most 1600 pixels wide and saves it as JPEG (PNG stays PNG). The **5 MB** limit applies to the shrunk file: "{file} is still over 5 MB after shrinking. Save it as a JPEG and try again."
- Up to 10 pictures in a post, plus the cover; the eleventh is refused: "A post can have up to 10 pictures."
- A failed upload says "{file} didn't upload. Check the connection and try again." and changes nothing else on the screen.

**Acceptance criteria**
- **AC-69.1:** Each refusal above shows its words; a 5 MB shrunk file uploads, one byte over is refused by the bucket.
- **AC-69.2:** A picture uploaded on Safari's engine (WebKit) is shrunk and uploaded; a real iPhone is checked by hand before the footer link goes on.

## 8. Notifications

None. The blog sends no emails.

## 9. Release quality requirements

- The blog pages and the admin section work at 375px and on desktop, with a keyboard and a screen reader, to WCAG AA; the screen-reader pass and the colours are checked by hand before the footer link goes on.
- Only pictures, buttons and design-like pieces animate, never headings or text, and card text never fades (only the card's cover picture moves); nothing moves with reduced motion (DESIGN §1).
- Card pictures load lazily and at card size (ARCHITECTURE §6).
- A direct database call from the internet can read only live posts' public fields and their authors' public fields, and cannot write anything.
- Browser tests cover the blog pages, the footer in both switch states and the admin section, on desktop and phone, explicitly headless.

## 10. Definition of done

A staff member signs in to the admin on a phone, writes a recipe post with a cover and two pictures, previews it, publishes it, and within about 10 minutes sees it on `foodsfromcharis.com/blog`. They share it on WhatsApp and the card shows the post's own title, summary and picture. They fix a word in the live post, then take it down and see "Page not found" at its address within about 10 minutes. A visitor on a phone filters by Recipes, opens a post, opens the author page and finds Where To Buy.

## 11. Business decisions

| Decision | Status |
|---|---|
| The blog lives at `foodsfromcharis.com/blog` inside `apps/website` (`/blog`, `/blog/{slug}`, `/blog/author/{slug}`, `/blog?topic=`); the admin and portal keep their own addresses; staff write in the existing admin | **Decided 6 Dec 2026** |
| D1: two matching copies of the small marks reader, one in `apps/website` and one in `apps/admin`, both tested against one shared fixture file (the Phase 4 `text_rules.json` pattern); the website still imports nothing from `packages/shared` | **Decided 6 Dec 2026** |
| D2: a Cloudflare Worker script on the website for `/blog` share tags, the sitemap and RSS. This is new machinery and the owner said yes to it (CLAUDE.md "No extra machinery") | **Decided 6 Dec 2026** |
| D3: publish, edit and take down may take up to about 10 minutes to show; confirms and screens say "within about 10 minutes" (Phase 4 AC-45.2 precedent) | **Decided 6 Dec 2026** |
| D4: all 12 answers in §12 accepted | **Decided 6 Dec 2026** |
| D5: former staff always keep their name and photo on their posts (the owner's choice, not the review's recommendation); profile data is kept by this decision; the lead developer has a removal path for a wrong or unconsented picture | **Decided 6 Dec 2026** |
| D6: no second check on Distributors and supermarkets posts; the template shows a reminder to link the agreed pages instead of restating earnings, delivery or terms | **Decided 6 Dec 2026** |
| D7: the portal footer gets Blog to `https://foodsfromcharis.com/blog`, in the same release as the website footer, behind its own switch | **Decided 6 Dec 2026** |
| No prices and no shop contact details (Phase 1 and Phase 2 rules) | **Decided** |
| **Builder's choices** (changeable by the owner; listed in full in ARCHITECTURE §12): one length unit (characters) with minimums at Publish only; Taken down is its own status; a never-published draft can be deleted and no other post is ever deleted; any current admin's profile can be chosen as author, recorded in history; addresses made by the database; edit history keeps before and after; email and @handle check; pictures saved as JPEG or PNG; 200 characters to publish | **Builder, 6 Dec 2026** |

## 12. Questions for the owner

**Answered 6 December 2026:** the owner accepted every Proposed answer ("D4: accept all 12"), so each is now a **Decision**.

| # | Question | Proposed, now decided |
|---|---|---|
| Q1 | The footer Blog link points to `http://blog.charisfood.com`. Change it to `/blog`, hidden until the first post is live? | Yes, through the footer switch pattern |
| Q2 | Add Blog to the header menu? | No, footer only |
| Q3 | A "From our blog" row on the home page? | Not in Phase 6 |
| Q4 | Who can publish? | Every staff member (admin), no approval |
| Q5 | Edits to a live post: live at once, or wait as a draft? | Live after one confirm (within about 10 minutes, D3) |
| Q6 | Topics? | Recipes, Our products, Healthy living, Distributors and supermarkets, News; one per post |
| Q7 | Authors: staff only, or outside writers? | Staff only; outside help credited in the text ("Written with...") |
| Q8 | Post box: marks with a toolbar and Preview, or Word-like? | Marks, toolbar and Preview |
| Q9 | Share buttons? | WhatsApp, Facebook, X and Copy link, plain links, no tracking |
| Q10 | RSS at `/blog/rss.xml`? | Yes |
| Q11 | Pictures: whose, and people in them? | Charis's own photos only, with the person's OK |
| Q12 | First posts? | Written by staff before the footer link goes live |

## 13. Architecture and design

Screens, styles and states are in `docs/phase-6/DESIGN.md` and the mockups in `docs/phase-6/mockups/`. How it is built (tables, functions, access, the picture bucket, the marks reader, the Worker, tests, build order and release) is in `docs/phase-6/ARCHITECTURE.md`, summarised in `docs/ARCHITECTURE.md`.
