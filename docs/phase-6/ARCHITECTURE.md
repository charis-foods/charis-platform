# Phase 6 Architecture: the Charis Blog

**Status:** Draft v3, 6 December 2026 (v3: review round 2 of PR #66: the Website Worker CI job on the local-stack action and in `all`, the author's slug fixed on every publish and author change, exact keyset cursors, repeats and gone in the criteria, create with a deleted draft's id, test clean-up by author or creator, the no-profile Author list, the admin copy fallback. v2: review round 1 of PR #66: CI and test wiring, the Worker typecheck split, release order before launch, the order of answers and same-person repeats, keyset paging, author slugs and accents, Delete draft on screen, the pre-share check, topic values, WhatsApp links refused). Written from the Phase 6 investigation and the first five-reviewer review (B1, B2, S1 to S16, D1 to D7, notes), with the owner's answers of 6 December 2026 and the builder's choices in §12.
**Read with:** `docs/ARCHITECTURE.md` (the whole system; it wins on anything shared), `docs/phase-6/PRD.md` (what), `docs/phase-6/DESIGN.md` (screens), `docs/phase-4/ARCHITECTURE.md` (the text rules and public-function pattern this phase reuses), `docs/phase-2/ARCHITECTURE.md` (the draft, publish and delete-draft pattern).

Everything about Phase 6 lives in `docs/phase-6/`. The lines it adds to `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `CLAUDE.md` point here (§13).

---

## 1. How the parts connect

- **Website pages** `/blog`, `/blog/:slug` and `/blog/author/:slug` are ordinary routes in `apps/website`, written in React like the other pages and built from the website's own components (DESIGN §2). The topic filter is a query (`/blog?topic=recipes`), not a route. They read four public database functions with the publishable key and no sign-in, as Where To Buy and Ask Charis do.
- **The Worker** (owner, D2): the website's Cloudflare Worker `charis-website` gains a small script that runs first for `/blog`, `/blog/*` and `/sitemap.xml`. For a post or author page it asks the database for that one row and writes the page's title and share tags into the built `index.html`; it also writes the sitemap and the RSS feed. Every other address is served from the built files exactly as today (§7).
- **Staff** write in a new admin section, **Blog** (`/blog/*` in `apps/admin`), through staff-only database functions, and upload pictures straight to a public bucket, `blog-images`, which only admins can add to (§8).
- **The marks reader** (owner, D1): two matching copies of one small module, `apps/website/src/components/Blog/marks.ts` and `apps/admin/src/blog/marks.ts`, both tested against one fixture file, so the website still imports nothing from `packages/shared` (§6).
- No AI service, no new runtime library, no background job, no email. The new pieces are four tables, one bucket, eleven functions, two views, the Worker script and its tests.

```mermaid
flowchart LR
  V(["Visitor or a share preview"]) --> WK["charis-website Worker<br/>/blog, /blog/*, /sitemap.xml"]
  WK -- "blog_post(slug), blog_author(slug), blog_post_slugs() (anon, GET)" --> DB[("Supabase")]
  WK -- "everything else, and the page itself" --> AS["Built files (apps/website/dist)"]
  AS --> APP["apps/website: /blog pages"]
  APP -- "blog_posts, blog_post, blog_author (anon, GET)" --> DB
  APP -- "pictures (public URL)" --> ST[("Storage: blog-images")]
  S(["Staff"]) --> ACC["Cloudflare Access"] --> ADM["apps/admin: Blog"]
  ADM -- "save_blog_post, publish, take down, delete draft, save_blog_author (admin, aal2)" --> DB
  ADM -- "upload (insert only, admins)" --> ST
```

## 2. What changes where

| Place | Change | PR |
|---|---|---|
| `supabase/migrations/2026121X000100_blog.sql` (next free date and number at build time) | the tables, history, rules, RLS, grants, functions, views and the `blog-images` bucket and its policies (§3 to §5, §8) | 1 |
| `packages/shared` database types | `npm run db:types` after the migration | 1 |
| `tests/shared/fixtures/blog_marks.json` | the shared marks and address fixture (§6.2), added with the SQL functions it checks | 1 |
| `apps/admin/src/blog/` | `Posts.tsx`, `PostEdit.tsx`, `History.tsx`, `Profile.tsx`, `marks.ts`, `pictures.ts`, `data.ts`, `blog.css`; routes `/blog`, `/blog/new`, `/blog/:id`, `/blog/:id/history`, `/blog/profile` in `routes.tsx`; `{ to: '/blog', label: 'Blog' }` after Website answers in `layout/Header.tsx` | 2 |
| `apps/website/src/components/Blog/` | `BlogHome.tsx`, `BlogPost.tsx`, `BlogAuthor.tsx`, `PostCard.tsx`, `Marks.tsx`, `marks.ts`, `api.ts`, `launch.ts` (`showFooterBlog = true` from 7 December 2026, item 78), `Blog.css`; routes in `App.tsx` | 3 |
| `apps/website/src/components/Footer/Footer.tsx` | Blog becomes `<Link to="/blog">`, shown only when `showFooterBlog` (a `blog` prop, as `signIn`); the `http://blog.charisfood.com` link is removed | 3 |
| `apps/portal/src/layout/Footer.tsx` | Blog after About Us, to `https://foodsfromcharis.com/blog` (localhost in dev, as its other website links), behind its own `showFooterBlog = false` and a `blog` prop | 3 |
| `apps/website/public/robots.txt` | adds `Sitemap: https://foodsfromcharis.com/sitemap.xml` | 3 |
| `tests/shared/footer_switch.test.ts`, `tests/e2e/website/pages.spec.ts` (line 649), `tests/e2e/portal/layout.spec.ts` (line 58) | the footer link lists without Blog while the switch is off, and with Blog to `/blog` and to the website's `/blog` when on (§11) | 3 |
| `apps/website/worker/` | `index.ts` (the fetch handler), `decide.ts` (what to answer, with the fetch passed in), `meta.ts` (tags, sitemap and RSS text, and escaping), `tsconfig.json`, `worker-configuration.d.ts` (from `wrangler types`) | 4 |
| `apps/website/wrangler.jsonc` | `main`, the `ASSETS` binding, `run_worker_first`, `keep_vars` (§7.4); this file is launch work in main ARCHITECTURE §11.4 step 1, and the Worker PR adds these lines to it (or creates it with them, if launch work has not yet) | 4 |
| `scripts/website-dev-vars.ts` | writes the git-ignored `apps/website/.dev.vars` from `.env.local` for `wrangler dev` | 4 |
| `tsconfig.json`, `package.json` `typecheck`, `eslint.config.ts` | the root tsconfig gains `"exclude": ["apps/website/worker"]`; `typecheck` becomes `tsc -p tsconfig.json && tsc -p apps/website/worker/tsconfig.json` (§7.5); the Worker folder is under the website's lint rule and also may not import `apps/website/src`, `packages/shared`, the portal or the admin | 4 |
| `playwright.config.ts`, `.github/workflows/tests.yml`, `package.json` | **PR 2:** an `admin-safari` project, `{ name: 'admin-safari', testDir: 'tests/e2e/admin', testMatch: 'blog-upload.spec.ts', use: { ...desktop, browserName: 'webkit', baseURL: 'http://localhost:4174' } }`, a matrix entry `{ project: admin-safari, engine: webkit }` and `--project=admin-safari` in `test:e2e`. **PR 4:** a `website-worker` project with its own folder, `{ name: 'website-worker', testDir: 'tests/e2e/website-worker', use: { ...desktop, headless: true, baseURL: 'http://localhost:8787' } }` (its own folder, so `website-desktop` and `website-phone` never pick it up); a `test:website-worker` script (`npm run build -w apps/website && playwright test --project=website-worker --workers=1`); a CI job "Website Worker" that uses `./.github/actions/local-stack` with `browsers: chromium` (it runs `npm ci`, which installs the pinned `wrangler` and its `workerd`, then `ci-env.ts`, `db:start` and `ci-key.ts`, as the browser jobs), then builds the website and runs `npm run -s test:website-worker` with `PLAYWRIGHT_HEADLESS: '1'`, and is added to the `all` job's `needs` (which lists every job explicitly); `admin-safari` needs no new job, since it is one more entry in the existing `browser` matrix, which `all` already needs; and in the unit job a step `npm run -s types:worker && git diff --exit-code apps/website/worker/worker-configuration.d.ts` | 2, 4 |
| `package.json` dev dependencies | `wrangler`, pinned, if launch work has not already added it | 4 |
| `vitest.config.ts` | coverage `include` gains `apps/admin/src/blog/marks.ts` (PR 2), `apps/website/src/components/Blog/marks.ts` (PR 3), `apps/website/worker/meta.ts` and `apps/website/worker/decide.ts` (PR 4), all at the existing 100% thresholds | 2, 3, 4 |
| `tests/shared/no_long_dashes.test.ts` | also walks `apps/website/worker` | 4 |

The Ask Charis button (`docs/phase-4/DESIGN.md` §3.1) is on every website page, so the blog's main buttons carry `data-bottom-cta` (DESIGN §1) in PR 3.

## 3. Data

### 3.1 `blog_authors`

| Column | Rule |
|---|---|
| `user_id` uuid, primary key | references `public.admins(user_id)`; one profile per admin; a removed admin keeps the row (owner, D5) |
| `name` | 2 to 60 characters, required |
| `slug` | unique; made by the database from `name` (§4.3), following the name until the author's first post goes live, then fixed |
| `slug_fixed` | boolean, false until a post by this author goes live (any publish, or a live post's author changed to them), never false again |
| `role_title` | 0 to 60 characters (empty allowed) |
| `bio` | 0 to 300 characters |
| `photo_path` | null, or `authors/{user_id}/{uuid}.(jpg\|png)` in `blog-images` (§8) |
| `version`, `created_at`, `updated_at` | as other staff-managed tables |

Separate from `admins`, so the sign-in tables are not touched.

### 3.2 `blog_posts`

| Column | Rule |
|---|---|
| `id` uuid, primary key | chosen by the client on create, so a repeated create is the same post (Phase 4 pattern) |
| `slug` | unique; `^[a-z0-9]+(-[a-z0-9]+)*$`, 3 to 80 characters; made by the database from `title` on every save while the post has never been published, fixed from the first publish (§4.3) |
| `title` | 3 to 90 characters, required on every save |
| `summary` | null or up to 200 characters in a draft; required to publish, with at least 10 (at publish and on every save of a published or taken down post) |
| `body` | 0 to 20,000 characters; at least 200 to publish; at most 10 pictures |
| `cover_path` | null or `posts/{uuid}.(jpg\|png)`; required to publish, and it and its card copy `posts/{uuid}-card.(jpg\|png)` must exist in the bucket (§8) |
| `cover_alt` | null or up to 150 characters in a draft; required to publish, with at least 3 (at publish and on every save of a published or taken down post) |
| `author_id` | references `blog_authors(user_id)`; required to publish; on change it must be a profile of an active admin (§5.2) |
| `topic` | null or one of `recipes`, `our-products`, `healthy-living`, `distributors-and-supermarkets`, `news`; required to publish. The same words are the `?topic=` values in website addresses, so nothing maps between them |
| `status` | `draft`, `published` or `unpublished` (§3.3) |
| `ever_published` | boolean, false until the first publish, never false again |
| `published_at` | the first publish time (`private.clock_now()`), never changed after; readers' order and the date shown |
| `last_published_at` | the latest publish time, for the admin's "Live again since" line only |
| `unpublished_at`, `unpublished_by` | set by take down, cleared by publish again |
| `version`, `created_at`, `updated_at`, `created_by`, `updated_by` | as other staff-managed tables |

Indexes: `(status, published_at desc)`, `(status, topic, published_at desc)`, `(author_id, status, published_at desc)`.

"Characters" is the one length unit: every text is trimmed by the function before it is checked, `\r\n` is stored as `\n`, and a line break counts as one character.

### 3.3 Status moves

| Status now | Save | Publish | Take down | Delete draft |
|---|---|---|---|---|
| `draft` (never published) | stays `draft`; draft rules (§4.1) | to `published`; publish rules; sets `ever_published`, `published_at`; fixes `slug` | refused (`invalid_status`) | allowed: the row is deleted, a `deleted` event keeps every last value |
| `published` | stays `published`; publish rules; live within about 10 minutes | refused (`invalid_status`) | to `unpublished`; sets `unpublished_at`, `unpublished_by` | refused (`invalid_status`) |
| `unpublished` (Taken down) | stays `unpublished`; publish rules | to `published`; publish rules; `published_at` and `slug` unchanged | refused (`invalid_status`) | refused (`invalid_status`) |

A draft can only be a post that was never published (`status = 'draft'` implies `ever_published = false`, a check constraint), so "delete a never-published draft" is the whole rule. Every successful action writes exactly one event; a refused action, and a save that changes nothing (§5.2), writes none. A taken down post stays "Taken down" until it is published again (PRD FR-67).

### 3.4 History

- `blog_post_events`: `id`, `post_id` (no foreign key, so a deleted draft's history stays), `type` (`created`, `edited`, `published`, `unpublished`, `deleted`), `actor_id`, `at`, `changes` jsonb. For `created` and `edited`, `changes` holds `{field: {before, after}}` for each changed field among `title`, `summary`, `body`, `cover_path`, `cover_alt`, `topic`, `author_id`, `slug`, with full text (no restore button; staff copy back what they need). `deleted` holds every last value.
- `blog_author_events`: `id`, `user_id`, `type` (`created`, `edited`), `actor_id`, `at`, `changes` as above for `name`, `role_title`, `bio`, `photo_path`.
- Both are append-only: `private.keep_fixed('')` before update or delete, which allows only the personal-data removal setting (main ARCHITECTURE §7).

## 4. Rules

### 4.1 Draft and publish rules

| Field | Every save (draft rules) | Publish, and every save of a `published` or `unpublished` post (publish rules) |
|---|---|---|
| title | 3 to 90; text rules | same |
| summary | empty, or up to 200; text rules | required, 10 to 200 |
| body | up to 20,000; text rules on its visible words; link and picture addresses (§4.2); at most 10 pictures | at least 200 characters, and every picture exists in the bucket |
| cover_path | empty or the address shape (§8) | required, and it and its card copy exist |
| cover_alt | empty, or up to 150; text rules | required, 3 to 150 |
| author_id | empty, or a profile (§5.2) | required |
| topic | empty or one of the five | required |

The admin sends empty fields as null. Field problems come back together as `invalid_fields` with one detail per field (§5.4), so the screen shows each beside its field.

### 4.2 Text rules on visible words only (review B2)

Running the number check on the raw body refuses about one picture line in four, because a picture address's uuid digits join up once hyphens are removed (reproduced in the review). So the database checks only what readers see:

1. `private.blog_visible_text(body)` replaces every picture line `![description](address)` with its description, drops a line-start mark the reader draws (`## `, `### `, `- `, `> ` or `N. `), replaces every link `[words](address)` with its words and drops every `*`, using the same patterns as the marks reader (§6), and returns the rest unchanged (migration `20261208000200`), so a numbered heading such as "## 1. Overnight oats" does not look like a price.
2. `private.no_prices` and `private.no_long_numbers` (Phase 4, unchanged) and the new `private.no_contact_text` run on that visible text, and on `title`, `summary`, `cover_alt` and the author's `name`, `role_title` and `bio`.
3. `private.no_contact_text(t)` refuses an email shape (`[^\s@]+@[^\s@]+\.[^\s@]+`) and an `@handle` (`(^|[^A-Za-z0-9_])@[A-Za-z0-9_.]{2,}`) (review S11).
4. Addresses are checked separately, each with its own function:
   - `private.blog_picture_ok(a)`: `^posts/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$`, stored relative to the bucket. Anything else, including a full web address, `..`, upper-case hex, `.jpeg` or `.gif`, is `bad_picture`.
   - `private.blog_link_ok(a)`: either `^https://[^\s()<>"'\\]+$` (lower-case `https://` only) or a site path `^/(?![/\\])[^\s()<>"'\\]*$`. Everything else is `bad_link`: `http://`, `javascript:` and `vbscript:` in any case, `data:`, `//host`, `/\host`, a leading space, `mailto:`, `tel:`. Contact links are refused as `contact_link`, since they carry a phone number or hide the real host (`private.blog_contact_link`): any `https://` address with a name before the host (an `@` before the first `/`, `?` or `#`), and any WhatsApp host, that is a host equal to or ending in `wa.me`, `wa.link` or `whatsapp.com` (so `web.`, `chat.`, `api.` and `www.` too), with or without a trailing dot, in any case. A picture mark `![description](address)` that is not alone on its own line is `bad_picture` (checked before the links). Any other `https://` address is allowed and relies on staff trust (a link's address is not checked for contact details). A look-alike such as `https://foodsfromcharis.com.evil.com` passes (it is an ordinary outside link, opened in a new tab, §6.1).
5. Detail keys: `no_prices`, `no_long_numbers`, `no_contact`, `bad_link`, `contact_link`, `bad_picture`, `too_many_pictures`, `missing_picture` (publish rules only).

Dates such as `06/12/2026` stay refused (the long-number rule, as Phase 4): staff write the month as a word. The known rewordings are in PRD §5.

### 4.3 Addresses (slugs)

`private.blog_slug(t text, id uuid, kind text)` makes both post and author slugs, in SQL:

1. accents removed first (`é` to `e`, `ç` to `c` and so on, with a `translate()` over a fixed list of Latin letters with marks, since the `unaccent` extension is not installed), so "Crème brûlée" becomes `creme-brulee`; lower case; `&` becomes ` and `; apostrophes removed; every run of characters other than `a` to `z` and `0` to `9` becomes one `-`; leading and trailing `-` removed;
2. cut to 80 characters at the last `-` within 80 (or at 80 when there is none);
3. if the result is shorter than 3 characters, or is a reserved word (`author`, `authors`, `rss`, `feed`, `sitemap`, `page`, `topic`, `new`, `profile`, `index`, `admin`, `blog`), it becomes `post-` (or `author-`) plus the first 8 characters of the id;
4. if another row of the same kind already has it, `-2`, `-3` and so on is added (the base cut so the whole stays within 80), under a transaction advisory lock `'blog_slug:' || kind`, so two saves at once never take the same slug.

So there is no `slug_taken` refusal and no slug field to type. A post's slug follows its title until the first publish and is fixed after. An author's slug follows their name until their first post goes live (`blog_authors.slug_fixed`, set by any publish of their post, or by their being made author of a live post) and is fixed after.

## 5. Access and functions

### 5.1 Access

- **RLS is on for all four tables.** `blog_posts`, `blog_post_events`, `blog_authors` and `blog_author_events` have one `admin_read` policy each (`(select public.is_admin())`) and `select` granted to `authenticated` only, as Website answers. No insert, update or delete grant for any browser role; no `anon` grant on any table or view; distributors get nothing.
- **Admin views:** `admin_blog_posts` (the list: post fields, the author's name, the name of who took it down, and the status line) and `admin_blog_post_events` (history with actor names), both `security_invoker` with `where is_admin()`; `select` granted to `authenticated`.
- **Signed out** may execute only the four public functions in §5.3 (and the earlier phases' functions).
- **Storage** `blog-images`: §8.

### 5.2 Staff functions

Each is `security definer`, `set search_path = ''`, takes the locks first (`'blog_post:' || id`, then `'blog_slug:post'` when the slug may change, and `'blog_slug:author'` whenever a publish, or a save of a published post that changes `author_id`, fixes that author's slug), then checks `public.is_admin()` (aal2 and a live session, main ARCHITECTURE §5.2), writes the event in the same transaction and returns only what the caller may read.

**Order of answers** for an existing post: (1) no row with this `id` but a `deleted` event for it (a deleted draft) is `{result: 'gone'}`, for every function including a create with that `id`; (2) a **same-person repeat** is `done`: when the fields sent (for a save) equal the stored ones, or the post is already in the status asked for (for publish and take down), and the last change was made by the caller, the answer is `done` with the current version and no event, even if `expected_version` is older (a lost reply or a double tap); (3) `expected_version` not equal to the stored one is `stale`, with `by` and `at` (the admin words it differently when `by` is the caller, DESIGN §3.8); (4) only with a matching version, a move the status does not allow is `invalid_status`; (5) the field rules; (6) the change and its event.

| Function | Does |
|---|---|
| `save_blog_post(id, fields jsonb, expected_version)` | Creates when no post has this `id` (`expected_version` null): status `draft`, `created` event. Otherwise updates (`expected_version` must match): draft rules for a draft, publish rules for the others (§4.1), `edited` event with before and after. A repeated create with the same fields is `done` with the saved version; with other fields it is `stale`. A save that changes nothing is `done` with the same version and no event. `author_id` may be set to the profile of any **active** admin; a post whose author was removed keeps that author while `author_id` is unchanged (owner, D5); a new author that is not an active admin's profile is `{"author_id": "not_allowed"}`. The slug is remade from the title while `ever_published` is false. A save of a `published` post that changes `author_id` also sets `slug_fixed` on the new author, since their name is now on a live post |
| `publish_blog_post(id, expected_version)` | `draft` or `unpublished` to `published` under the publish rules; sets `last_published_at`; the first publish sets `ever_published` and `published_at` and fixes the post's slug; **every** publish sets `slug_fixed` on the post's author (so a taken down post published again with a new author fixes that author's slug too); `published` event |
| `unpublish_blog_post(id, expected_version)` | `published` to `unpublished`; `unpublished` event |
| `delete_blog_draft(id, expected_version)` | Only a `draft` (never published): deletes the row; `deleted` event holding every last value (Phase 2 `delete_draft_outlet` precedent) |
| `save_blog_author(fields jsonb, expected_version)` | The caller's own profile only: creates it (`expected_version` null) or updates it; `photo_path` must be under `authors/{caller}/`; text rules; the slug is remade from the name while `slug_fixed` is false; `created` or `edited` event |
| `my_blog_author()` | The caller's own profile, or null (for My blog profile and the Author default) |
| `admin_blog_author_choices()` | Profiles of active admins with a name, for the Author list, plus nothing else |

### 5.3 Public functions

Each is called with GET on `rpc/...`, `security definer`, `stable`, `set search_path = ''`, reads only `published` posts and their authors' public fields, and sets `Cache-Control: public, max-age=300` on success and never on an error (as `website_answers()`). Unknown or bad arguments never raise: they return the empty answer.

| Function | Returns |
|---|---|
| `blog_posts(topic text default null, before_at timestamptz default null, before_id uuid default null)` | `{posts, more}`, newest `published_at` first, then `id` descending. With no `before_*` it returns up to 13 (the first is the featured one, PRD FR-60); with the `published_at` and `id` of the last card shown it returns the next 12 strictly after that card (**keyset paging**, so a post published between two loads never repeats a card or skips one). Each card's `published_at` is sent as Postgres writes it, with microseconds; callers keep it as that exact string and send it back unchanged, never through `Date` or `z.coerce.date()`, which would cut it to milliseconds and could repeat or skip a card. The query string is built with `URLSearchParams` (as `WhereTo/api.ts` does), so the `+` of the `+00:00` offset is sent as `%2B`; `blog.spec.ts` checks the Load more request carries the encoded value and returns the next cards. An unknown topic is treated as null; only one of the two `before_*` given returns `{posts: [], more: false}`. Each post: `id`, `slug`, `title`, `summary`, `topic`, `cover_path`, `cover_alt`, `published_at`, `read_minutes`, `author` `{slug, name, photo_path}` (the `id` is the keyset cursor's `before_id`) |
| `blog_post(slug text)` | **`null` (status 200) when no live post has this slug**, so callers can tell "not live" from a failure (review S3). Otherwise the post: the card fields plus `body`, `updated_at` and `author` `{slug, name, role_title, bio, photo_path}`, and `more`: up to 3 other live posts (same topic first, then the newest others) as cards |
| `blog_author(slug text, before_at timestamptz default null, before_id uuid default null)` | `null` (200) when the author has no live post or the slug is unknown. Otherwise `slug`, `name`, `role_title`, `bio`, `photo_path`, `post_count` (live posts), `posts` (12, keyset paged as `blog_posts`) and `more` |
| `blog_post_slugs()` | Every live post, newest first (at most 5,000): `slug`, `title`, `summary`, `published_at`, `updated_at`, `author_slug`, `author_name`. For the sitemap and RSS only |

`read_minutes` is worked out in SQL: words in the visible text (runs of non-space characters) divided by 200, rounded up, at least 1. Exact key sets are checked by pgTAP (§11).

### 5.4 How they answer

As Phase 2 and Phase 4: success `{result: 'done', id, version}` (and `slug` for posts); stale `{result: 'stale', id, version, by, at}`; a deleted draft `{result: 'gone'}`; wrong status `{result: 'invalid_status', status}`; field problems as error `invalid_fields` with details such as `{"title": "too_long"}`, `{"body": "no_long_numbers"}`, `{"body": "bad_link"}`, `{"cover_path": "missing_picture"}`, `{"author_id": "not_allowed"}`. The admin maps each to the words in DESIGN §3.8.

## 6. The marks reader, the website and the admin

### 6.1 The marks reader (owner, D1)

One small module, written twice (about 150 lines each), `apps/website/src/components/Blog/marks.ts` and `apps/admin/src/blog/marks.ts`. It turns the post's text into a list of plain data blocks (`heading`, `subheading`, `paragraph`, `list`, `numbered`, `quote`, `picture`) holding text runs (`text`, `bold`, `italic`, `link`); each app draws them with its own React component. No HTML string is ever made and neither app uses `dangerouslySetInnerHTML`, so typed HTML shows as text and no sanitiser is needed.

- Marks: a line starting `## ` or `### `; `- ` and `1. ` list lines; `> ` quote lines; a line that is only `![description](address)`; inside text `**bold**`, `*italic*` and `[words](address)`. An unclosed mark is plain text. Blank lines separate blocks. Nothing else is special.
- A link whose address fails `blog_link_ok` (the same rule as §4.2) is shown as its words only. A link to `https://foodsfromcharis.com/...`, `https://www.foodsfromcharis.com/...` or a site path is an in-app link; any other `https://` link opens in a new tab with `rel="noopener noreferrer"`. The host is compared exactly, so `foodsfromcharis.com.evil.com` is an outside link.
- A picture whose address fails `blog_picture_ok` is not shown.
- Linear time: the reader never backtracks, so 20,000 `*` characters finish in well under 50 milliseconds (tested).

### 6.2 The shared fixture (reviews B1 and S10)

`tests/shared/fixtures/blog_marks.json` (added in PR 1 with the SQL functions) lists cases, each with the input, the expected blocks, and the expected SQL answers (`visible_text`, `link_ok`, `picture_ok`, `rules`, `read_minutes`). Both marks copies and the SQL `read_minutes` are asserted against it, so the admin's read time and the website's agree. Vitest checks both apps' `marks.ts` copies against it; a `test:auth` test feeds the same cases to `private.blog_visible_text`, `private.blog_link_ok`, `private.blog_picture_ok` and the text rules on the local stack through `tests/auth/local.ts`'s `sql()` helper, so the website, the admin and the database cannot drift. The hostile cases include `javascript:`, `JavaScript:`, `java script:` split across a space, `vbscript:`, `data:text/html,...`, `HTTPS://` in capitals, `http://`, `//evil.com`, `/\evil.com`, a leading space, `https://foodsfromcharis.com.evil.com`, `mailto:`, `tel:`, `https://wa.me/234...`, `https://api.whatsapp.com/send?phone=...` and `https://WA.ME/...`, unclosed `**`, `*` and `[`, 20,000 `*`, a link inside bold, `<script>` and `<img onerror>` typed as text, a picture with a full web address, `posts/../x.jpg`, upper-case hex, `.jpeg`, eleven pictures, a phone number next to a picture, and ten pictures with random uuids (which must pass the number check).

### 6.3 Website details

- `api.ts` fetches the public functions with `fetch` (no Supabase client), `cache: 'no-cache'` (past the browser's copy, as Phase 4 §6.3), aborted at 8 seconds, and checks each reply with Zod. A failure shows the page's can't-load state; Try again fetches again.
- A post or author page whose function returns `null` shows the website's `NotFoundPage`.
- The Zod schemas keep `published_at` as a string (`z.string()`); dates for display are made from a copy, and Load more sends back the original string (§5.3).
- Titles with `usePageTitle`: "The Charis Blog | Charis Foods", "{title} | Charis Foods", "{name} | Charis Foods".
- Pictures load from `{VITE_SUPABASE_URL}/storage/v1/object/public/blog-images/{path}`. Cards use the 640px card copy (`-card`), with `loading="lazy"`, `decoding="async"` and `width`/`height` set so nothing jumps; the featured cover and the post's cover load at once (review S15).
- Dates use `Africa/Lagos` ("3 December 2026"; on cards "3 Dec 2026").
- Copy link uses `navigator.clipboard.writeText`; when refused, the address is shown selected with "Copy this link".
- Share links: `https://wa.me/?text={title and address}`, `https://www.facebook.com/sharer/sharer.php?u={address}`, `https://x.com/intent/post?url={address}&text={title}`, all encoded, opened in a new tab with `rel="noopener noreferrer"`.
- Animation uses `useAos()` on DESIGN §1's list only, with the page-scoped reduced-motion rule from Phase 4 (`.blogPage [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important }`).

### 6.4 Admin details

- Routes in §2, the usual staff layout, phone cards under 650px and the sticky action bar on phones (as Outlets). `ui/Page`, `ui/Inputs`, `ui/useAction`, `ui/notice`, `ui/Load` and the confirm step are reused, with the standard words ("Nothing here yet.", "Loading…" as the other admin screens, "Saved.").
- Preview and the share card and blog card previews copy the website's card and reading styles into `blog.css` (the apps never import each other).
- The form keeps every typed field in React state through any refusal or failure; only a successful save replaces it with the saved row. A `beforeunload` prompt and the router's blocker ask before leaving with unsaved changes.
- The Author list reads `admin_blog_author_choices()`; a post whose author was removed shows that author as the chosen value with "(no longer on staff)". When `my_blog_author()` is null, the list still shows every colleague with a profile (starting empty, not on the writer), and beside it "Save your blog profile first." links to My blog profile; the writer can choose a colleague and publish, and typed text is kept.
- Copy the address uses `navigator.clipboard.writeText` and says "Address copied."; when the browser refuses, it shows "Copy this address: {address}" with the address selected, as the website's Copy link.
- Live posts show **Open the post** (a new tab) and **Copy the address**, with the pre-share line (DESIGN §3.4); the old "Check the share card" name is not used.
- Load more passes the `published_at` and `id` of the last card shown (§5.3).
- `pictures.ts` (§8.2) shrinks and uploads, then the toolbar inserts `![description](posts/{uuid}.jpg)` on a line of its own, with a blank line before and after (a picture mark inside a line is refused as `bad_picture`).

## 7. The Worker (owner, D2)

### 7.1 What it answers

Only `GET` and `HEAD` reach the script's logic; any other method goes straight to the built files.

| Address | Database call | Answer |
|---|---|---|
| `/blog`, `/blog/` | none | the built page with the blog home's title, description and share tags (fixed words) |
| `/blog/{slug}` (one part matching the slug pattern) | `blog_post(slug)` | §7.2 |
| `/blog/author/{slug}` | `blog_author(slug)` | §7.2 |
| `/blog/rss.xml` | `blog_post_slugs()` | RSS 2.0 of the newest 20, `application/rss+xml; charset=utf-8`, `Cache-Control: public, max-age=300` |
| `/sitemap.xml` | `blog_post_slugs()` | the real pages (main ARCHITECTURE §2), `/blog`, every live post and every author with a live post, `application/xml; charset=utf-8`, `Cache-Control: public, max-age=300` |
| any other `/blog/...` address | none | the built page with status 404 (the app shows "Page not found") |

The built page is fetched from the `ASSETS` binding as `/` (not `/index.html`, which the assets settings may redirect; review note), and checked in the release gate (§7.6).

Every response the script serves itself (the pages above, the XML, the 503, and the other methods it hands to `ASSETS`) carries `x-charis-worker: 1`; a response served straight from the built files never does, so the release gate (§7.6) and the `workers.dev` checks (§10.1 step 3) can see which addresses ran the script first.

### 7.2 Failure contract (review S3)

| The database call | Page answer | Sitemap or RSS answer |
|---|---|---|
| 200 with a post or author | 200, the page with its own tags, `Cache-Control: no-cache` | 200, the XML |
| **200 with `null`** | **404**, the built page (the app shows "Page not found"), `Cache-Control: no-store` | not used |
| no answer in 3 seconds, any other status (4xx, 5xx), a reply Zod refuses, or a missing or bad Worker variable | **200, the plain built page unchanged**, `Cache-Control: no-store`; one `console.error` line | 503 with `Retry-After: 300` |

So a database problem never turns a live post into a 404. The Worker keeps no cache of its own (fewer moving parts; traffic is small, §10.4).

### 7.3 Tags and escaping

`meta.ts` is pure: given the post, author or blog home data and `SITE_URL`, it returns the `<title>`, the `description`, `canonical`, `og:title`, `og:description`, `og:image` (the cover's full public address; the author's photo's full public address; otherwise always absolute, `SITE_URL + '/logo512.png'`), `og:url`, `og:type` (`article` for a post, `profile` for an author, `website` for the home), `og:site_name` "Charis Foods" and `twitter:card` `summary_large_image`, as one HTML string escaped by its own `escapeHtml` (`&`, `<`, `>`, `"`, `'`). The blog home's tags are fixed: title "The Charis Blog | Charis Foods", description and `og:description` "Breakfast ideas, how our foods are made, and news from our kitchen in Port Harcourt.", `og:title` "The Charis Blog", `og:url` `SITE_URL + '/blog'`, `og:image` `SITE_URL + '/logo512.png'`. The handler uses `HTMLRewriter` only to remove the built page's `<title>` and `meta[name=description]` and append that string to `<head>`. The sitemap and RSS text come from `meta.ts` too, escaped by `escapeXml`. Every text is cut to its limit by the database already; no text is ever put in a tag unescaped.

### 7.4 Configuration

`apps/website/wrangler.jsonc` (main ARCHITECTURE §11.4 step 1, with these additions):

```jsonc
{
  "name": "charis-website",
  "main": "./worker/index.ts",
  "compatibility_date": "2026-11-26",
  "keep_vars": true,
  "observability": { "enabled": true },
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/blog", "/blog/*", "/sitemap.xml"]
  }
}
```

If `run_worker_first` with a list of paths does not behave as expected in the release gate (vendor behaviour not yet checked), the fallback is `"run_worker_first": true` with the script passing every other address straight to `ASSETS`; the gate decides, and this file records the outcome in the Worker PR. **If the fallback is used,** every request to the website (pages and files) runs the script first: the cost check in §10.4 counts all website requests against the free Workers plan's daily limit instead of blog requests only, and the way back in §10.2 is the same (a rollback removes the script), but a broken script then affects every page, not only `/blog`, so the release gate also checks `/`, `/about` and a built file.

`observability` turns on Workers Logs, so the `console.error` lines in §7.2 can be read in the Cloudflare dashboard; how long the free plan keeps them is not yet checked.

| Worker variable | Production | Local (`wrangler dev`) | Missing or bad |
|---|---|---|---|
| `SUPABASE_URL` | the production project address, set as a plain-text variable on the Worker in the Cloudflare dashboard (`keep_vars` keeps it through deploys); must start `https://` | `apps/website/.dev.vars`, written by `scripts/website-dev-vars.ts` from `.env.local` (git-ignored); `http://127.0.0.1` or `localhost` allowed only when `SITE_URL` is local | §7.2: plain page, 503 for XML |
| `SUPABASE_PUBLISHABLE_KEY` | the publishable key (`sb_publishable_...`), public by design | from `.env.local` | same |
| `SITE_URL` | `https://foodsfromcharis.com` | `http://localhost:8787` | same |

No secret is used; production values live only in Cloudflare (CLAUDE.md).

### 7.5 Tooling (review S4)

- **Two programs.** The root `tsconfig.json` excludes `apps/website/worker`; `apps/website/worker/tsconfig.json` (strict, `lib` ES2023 without DOM, `types` from the generated `worker-configuration.d.ts`) checks the folder; `npm run typecheck` runs both (`tsc -p tsconfig.json && tsc -p apps/website/worker/tsconfig.json`).
- **Only `index.ts` touches Worker globals** (`Env`, `HTMLRewriter`, `ExecutionContext`). `meta.ts` and `decide.ts` use only standard web types (`fetch`, `Request`, `Response`, `URL`, `AbortSignal`) and take what they need as arguments, so the Vitest tests import them under the root program (whose DOM types cover them) and they check under both.
- `npm run types:worker` runs `wrangler types` (wrangler pinned as a dev dependency) and the file is committed; the unit job regenerates it and fails on any difference (§2).
- `HTMLRewriter` is not in Node, so the rewrite itself is proven by the release gate (§7.6).

### 7.6 Release gate (headless)

`tests/e2e/website-worker/blog-worker.spec.ts`, in the `website-worker` Playwright project (its own folder), explicitly headless (`headless: true` in the project): it builds the website, writes `.dev.vars` for the local stack, starts `wrangler dev --config apps/website/wrangler.jsonc` on port 8787 against the built `dist`, seeds (and afterwards removes) a live post whose title has `&`, `<`, `"` and `'`, a taken down post and an author, and checks: the live post's tags and escaping; status 404 and "Page not found" for the taken down post and an unknown slug; the author page tags; `/blog` tags; `/sitemap.xml` and `/blog/rss.xml` parse as XML in the browser (`DOMParser`, no `parsererror`), list the live post and not the taken down one; `/` and `/about` unchanged; a deep link such as `/blog/{slug}` loads the app and its script and stylesheet with their own content types; with `SUPABASE_URL` pointed at a closed port, a post address answers 200 with the plain page. It runs in CI in its own "Website Worker" job (§2) and before every release that changes the Worker. Before the domain moves it is also run by hand against the `workers.dev` address with the production variables (§10.1 step 3), reading only.

## 8. Pictures

### 8.1 The `blog-images` bucket

| Rule | Value |
|---|---|
| Read | public (as `product-images`), so the website, the Worker and share previews can show pictures by address |
| Insert | admins only (`(select public.is_admin())`), and the name must match `posts/{uuid}.(jpg\|png)`, `posts/{uuid}-card.(jpg\|png)` or `authors/{auth.uid()}/{uuid}.(jpg\|png)` (an admin adds only to their own author folder) |
| Update, delete | none from any browser role; `upsert` refused |
| Size | 5 MB (`file_size_limit` 5242880), applied to the shrunk file |
| Types | `image/jpeg`, `image/png` |
| Admin listing | `select` for admins only (needed by the upload call), as `product-images` |

### 8.2 In the admin (`pictures.ts`)

1. The picker accepts `image/jpeg,image/png,image/webp`. Another type (an iPhone HEIC photo, a GIF) gets the PRD FR-69 words; a file over 20 MB is refused before it is read.
2. The picture is drawn onto a canvas at most 1600 pixels wide (never enlarged) and saved as JPEG at quality 0.85, or PNG when the original is PNG; a cover also gets a 640px card copy the same way; an author photo is saved at most 400 pixels wide.
3. Over 5 MB after shrinking is refused with the PRD words; the bucket refuses it too.
4. Upload to `posts/{new uuid}.{ext}` (and `posts/{new uuid}-card.{ext}`) or `authors/{user id}/{new uuid}.{ext}`, where `{ext}` follows the saved type (`jpg` for JPEG, `png` for PNG), without upsert. A failed upload changes nothing else on the screen.
5. Only then does the form set `cover_path` or insert the picture mark.

Unused files (a picture removed from a post, a replaced cover) stay in the bucket (as receipts, main ARCHITECTURE §1.1); a file that must go is removed by hand (§9).

## 9. Personal data, backup and restore

- **Kept by owner decision (D5):** a blog author's name, role, bio and photo stay on their posts and author page after they leave Charis. My blog profile says so before they save (PRD FR-68).
- **Removal path (review S6):** the lead developer, recording each step in a dated note kept with the owner notices (main ARCHITECTURE §7):
  1. **A wrong or unconsented picture in a post:** staff remove it from the post (or take the post down) at once; the lead developer then deletes the file, and its card copy, **through the Storage API** (SQL leaves files behind); its public address then stops working.
  2. **A wrong or unconsented author photo:** the lead developer sets that profile's `photo_path` to null and clears the path from its `blog_author_events.changes`, with `set local charis.personal_data_removal = 'on'` as `postgres` (the bypass `keep_fixed` honours), then deletes the file through the Storage API.
  3. **A person named in a post who asks to be removed** (not an author): staff edit the post; the lead developer clears the old words from that post's `blog_post_events.changes` under the same setting.
  4. **Any other request about an author's own profile** is the owner's decision (D5 keeps it); if the owner agrees, the same steps replace the name, role and bio with "Former Charis staff".
  5. **A post row itself is never removed by hand.** Taking down, editing and the steps above cover every case found; if the law ever requires a post row to go, that is a new decision for the owner and a migration, not a hand step.
- A taken down post's pictures keep working at their addresses until deleted by step 1; this is accepted (they were public before).
- **Backup:** Supabase's backups do not include stored files, so blog pictures are not backed up (as receipts and records, main ARCHITECTURE §8). Staff keep every original photo in Charis's shared photo folder.
- **After a restore:** posts, profiles and history changed since the backup are lost; an admin re-checks the Blog list against the website and staff re-enter lost changes from the history they remember or the live site's last state; a post whose picture was uploaded after the backup may point at a file that still exists (fine) or a cover added and lost (re-upload). Live posts since the backup come back as drafts or missing, so the admin publishes again what should be live.

## 10. Release

### 10.1 Order

The four PRs are expected to merge **before launch**, so the steps follow main ARCHITECTURE §11.1 (if Phase 6 merges after launch, step 1 is a normal "Releases after launch" `db push` and steps 2 and 3 are a normal release):

1. **Migration:** rides launch step 3's `supabase db push` with every other migration; `check:auth`'s recorded values include the Phase 6 grants and bucket (main ARCHITECTURE §11.1).
2. **Worker variables:** `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SITE_URL` are set on the `charis-website` Worker when it is created (main ARCHITECTURE §11.4 step 2), before its first deploy, so the first release already has them.
3. **On `workers.dev`, before the domain moves** (main ARCHITECTURE §11.4 step 3): the lead developer runs the release gate's read-only checks (§7.6) against the `workers.dev` address: `/blog` tags, `/sitemap.xml` and `/blog/rss.xml` valid XML, an unknown slug giving 404, `/` and `/about` unchanged. There may be no live post yet, so a post's tags are checked in step 6.
4. **Domain:** main ARCHITECTURE §11.1 step 9 (9b: §11.4 steps 4 to 6, attach the domain) attaches `foodsfromcharis.com`. The portal's footer switch stays off (the website's is already on).
5. **First posts:** staff write and publish them (owner, D4 Q12); they are live by address only.
6. **Hand checks after main ARCHITECTURE §11.1 step 9 (9b: §11.4 steps 4 to 6, attach the domain) and before the switch**, recorded on the release PR with the date by the lead developer: the share card of one post on WhatsApp and Facebook (title, summary, picture), pasting the `foodsfromcharis.com` address; the uptime keyword checks in §10.3 added and seen to pass and fail once; the timing check in §10.4; `curl -i` on `rpc/blog_posts` showing the 5-minute header; a picture uploaded from a real iPhone (Safari) and a real Android phone; the screen-reader pass and the colours (PRD §9).
7. **Switch:** the website's `showFooterBlog` is already on (owner, 7 December 2026, §12 item 78); the launch release turns on the portal's `showFooterBlog` in `apps/portal` at step 9, when the portal's links to `foodsfromcharis.com/blog` reach the new site.

### 10.2 Way back

The migration only adds, so it is never rolled back. A bad admin or website release is rolled back by Worker (main ARCHITECTURE §11.1 step 8); a Worker script failure falls back to the plain page by itself (§7.2), and a rollback of the website Worker removes the script with the release. With the `run_worker_first: true` fallback (§7.4) a script that throws would break every page, so the way back is the same rollback, done at once. A wrong post is fixed or taken down in the admin. Abuse of the public functions is stopped as Phase 2's: a migration revokes `anon` execute on them, and the blog pages show their can't-load state.

### 10.3 Watching it

- **Uptime keyword checks** (beside Phase 2's and Phase 4's): `https://foodsfromcharis.com/blog/{a live post}` contains `property="og:title"` with that post's title, and `https://foodsfromcharis.com/sitemap.xml` contains `<urlset`. The live post for the check is one Charis means to keep live; if it is ever taken down, the check is moved to another live post the same day.
- **Failure table** (main ARCHITECTURE §11.1 "When something breaks") gains: "Blog share cards, sitemap or RSS failing (Phase 6): shared posts show the plain site card, or the sitemap or RSS answers 503: uptime keyword checks; staff's pre-share check: read the Worker's `console.error` lines in Workers Logs (§7.4), check the Worker variables and the last website release; roll the Worker back if the release broke it."
- **The weekly look** notes the number of live posts (PRD §1).

### 10.4 Timing and load

- A change shows within about 10 minutes (owner, D3): the public functions' 5-minute `Cache-Control` may be honoured by a shared cache between Supabase and the reader, and the website fetches past the browser's own copy. Before the switch, the lead developer times one real edit on a live post; if it is over 10 minutes, check the response headers and shorten `max-age`.
- Expected load: a few hundred blog page views a day; each post or author view is one Worker run and one small database read, well inside the free Workers plan and the existing Supabase plan. Phase 6 adds no fixed cost. With the `run_worker_first: true` fallback (§7.4) every website request (pages, scripts, pictures in `dist`) counts as a Worker run; the Worker PR then checks the website's daily requests against the free plan's daily limit and records the result, and the owner is asked before any paid plan.

## 11. Tests

Every test runs on the local stack; browser tests are explicitly headless.

| Where | Proves |
|---|---|
| `supabase/tests/blog.test.sql` | The order of answers (§5.2): a deleted draft's id `gone` for every function, a create with that id included; a stale version refused as `stale` before any status check (a stale publish of a live post is `stale`, not `invalid_status`); `invalid_status` only with the current version; same-person repeats of save, publish and take down `done` with no new event, and the same repeat by another admin `stale`; keyset paging (13, then 12, with a post published between the two calls not repeating or skipping a card, for `blog_posts` and `blog_author`); topic values; the author slug following the name until the first live post and fixed after, fixed for a new author when a live post's author is changed, and fixed for the new author when a taken down post is published again with another author; accents ("Crème brûlée" to `creme-brulee`) for posts and authors; `last_published_at` on re-publish with `published_at` unchanged. Every length one under, at and one over (title 2/3/90/91, summary 9/10/200/201, cover description 2/3/150/151, body 199/200 at publish and 20,000/20,001 always, name 1/2/60/61, role 60/61, bio 300/301, slug 2/3/80/81 through long and short titles); every field required to publish missing in turn; the status matrix (§3.3: 3 statuses by 4 actions, each refusal changing nothing and writing no event); the slug made, followed while a draft, fixed after publish, kept on re-publish, reserved words, the `-2` suffix; `published_at` never changing; text rules on visible text only (the fixture's rule cases, ten random-uuid pictures passing, a phone number beside a picture refused, an email and an @handle refused in every text field); `bad_link`, `bad_picture`, `too_many_pictures` (10 allowed, 11 refused), `missing_picture` at publish and not in a draft; events written once with before and after, never changed or deleted; nothing-changed save; repeated create; stale; author choice (an active admin's profile allowed, a removed admin's refused as a new choice and kept when unchanged); `read_minutes` for 199, 200 and 201 words; Lagos-midnight `published_at` values ordered right |
| `supabase/tests/blog_access.test.sql` | The access matrix: signed out, a signed-in person with no profile, pending, approved and closed distributors, an admin without `aal2`, an admin with it, a removed admin and a revoked session, by every table, view, staff function and public function, by post status (draft, published, unpublished); public functions returning only published rows and exactly their keys; an author with posts in each status (only live counted); an author with no live post giving `null`; a removed admin's live posts still shown; the grants list and `proconfig` of every function; the four functions in the signed-out list |
| `tests/auth/blog_rules.test.ts` | The shared fixture (§6.2) through the SQL functions |
| `tests/auth/blog_cache.test.ts` | Real GET on the four public functions: the 5-minute header on success, none on an error (as `answers_cache.test.ts`) |
| `tests/auth/blog_concurrency.test.ts` | By two different admins, or with different fields: two saves of one version (one `done`, one `stale`), two publishes at once (one `done`, one `stale`); by the same admin with the same fields: two saves at once both `done` with one event; publish against take down; two drafts with the same title published at once (different slugs); delete draft against publish |
| `tests/auth/blog_storage.test.ts` | The bucket: signed out and a distributor refused; an admin into `posts/` allowed; another admin's `authors/` folder, a bad name, `.gif`, `.jpeg`, `image/heic`, `image/webp`, exactly 5 MB allowed and one byte over refused, update, delete and upsert refused; public read works; `product-images` unchanged |
| `tests/shared/blog_marks.test.ts` | Both `marks.ts` copies against the fixture, at 100% coverage, including the 20,000 `*` time limit |
| `tests/shared/blog_worker.test.ts` | `meta.ts` tags and escaping of `&<>"'`, sitemap and RSS text; `decide.ts` with a stubbed fetch and fake timers: 200 with a post, 200 `null` (404), 401, 500, a 3-second time-out, a bad reply, missing and non-https variables (plain page, 503 for XML) |
| `tests/shared/footer_switch.test.ts` | The website `showFooterBlog` on and the portal's off; each footer with Blog off and on, with the exact link list and addresses |
| `tests/e2e/admin/blog-upload.spec.ts` (admin-desktop, admin-phone, and `admin-safari` on WebKit) | Upload a JPEG, a PNG and a WebP: shrunk, saved as JPEG or PNG with the matching extension, card copy made; HEIC and over-20 MB refused with their words |
| `tests/e2e/admin/blog.spec.ts` (admin-desktop, admin-phone at 375px) | Write, preview equal to the fixture, the Distributors and supermarkets reminder, each refusal beside its field, Publish and its words, edit live and its words, take down, publish again, Delete draft from the Draft panel, "This post is already deleted.", a stale save (by someone else and by the same person, each with its words) and an offline save keeping every typed field, a writer with no profile seeing "Save your blog profile first", Open the post and Copy the address, history before and after, My blog profile and its words, a removed admin not in the Author list, no side scroll and the sticky bar at 375px |
| `tests/e2e/website/blog.spec.ts` (website-desktop, website-phone) | Home: featured not repeated, one live post showing no "Latest from Charis" section, 13 posts with no Load more and 14 with one, a post published between two loads not repeated, and seeded posts with non-zero microseconds in `published_at` (two a microsecond apart) with no card shown twice; Load more sends the cursor URL-encoded (`%2B` for the offset's `+`), checked on the request, and the next cards come back, with a post whose `published_at` has microseconds and a `+00:00` offset; each topic and an unknown topic; loading, empty, empty topic, can't load and Load more failing (routes stubbed); a post with every mark, HTML shown as text, in-app and outside links, a bad link as text; read time; More from Charis with 0, 1 and 3 others; author page count, an author with no live post and a taken down post giving "Page not found"; share link addresses and Copy link; Lagos dates; lazy card pictures; Ask Charis never covering a `data-bottom-cta` at 375px (the Phase 4 sweep); exactly DESIGN §1's animated items, none with reduced motion; no side scroll at 375, 768 and 1440px; no prices or long dashes in our words |
| `tests/e2e/website/pages.spec.ts`, `tests/e2e/portal/layout.spec.ts` | Footer lists with the switch off (no Blog) |
| `tests/e2e/website-worker/blog-worker.spec.ts` (`website-worker`) | The Worker release gate (§7.6) |

**Test data:** PR 1 adds `tests/e2e/framework/blog.ts`, which deletes a test's own posts and their events (found by the unique token in the post's title) and its files, with the removal setting as `postgres` (as `answers.ts`), so an interrupted run can be cleaned. `blog_authors` rows are keyed by `user_id`, not a token: PR 1 also extends `tests/auth/local.ts`'s `removeEverythingSql` so that, for a test person, it deletes the `blog_posts` (and their `blog_post_events`) whose `author_id` or `created_by` is that person, then their `blog_author_events` and their `blog_authors` row (with the removal setting) **before** their `admins` row, which the foreign key needs. Tests find rows by their own token or user, never by position or count. `tests/README.md` gains the AC rows as each PR lands.

## 12. Decisions and builder's choices

| Decision | Source |
|---|---|
| The blog at `foodsfromcharis.com/blog` in `apps/website`; staff write in the admin | Owner, 6 December 2026 |
| D1: two copies of the marks reader with one shared fixture; no change to the website boundary | Owner, 6 December 2026 |
| D2: the website Worker script for share tags, sitemap and RSS (new machinery, approved) | Owner, 6 December 2026 |
| D3: changes show within about 10 minutes, and screens say so | Owner, 6 December 2026 |
| D4: the 12 answers in PRD §12 | Owner, 6 December 2026 |
| D5: former staff keep name and photo; a removal path for wrong or unconsented pictures | Owner, 6 December 2026 |
| D6: no second check on Distributors and supermarkets posts; a reminder in the template | Owner, 6 December 2026 |
| D7: the portal footer gets Blog with the website's, behind its own switch | Owner, 6 December 2026 |

**Builder's choices** (from the review's recommended options; the owner can change any):

1. **Visible text only** for the price, number and contact checks; link and picture addresses checked separately; pictures stored relative to the bucket (§4.2; B2).
2. **Characters** are the one length unit; minimums and needed fields apply at Publish and to saves of published or taken down posts; a draft needs only a title (§4.1; S1). The body needs at least 200 characters to publish (the investigation's 50 was too short for a post).
3. **Status `unpublished`** for Taken down; it stays Taken down, can be edited and published again; `published_at` is kept and shown (§3.3; S1, S2).
4. **A never-published draft can be deleted** (Phase 2 `delete_draft_outlet` precedent), so junk drafts do not pile up; its history stays in the database, and no screen shows it. Simpler for one staff member than a list that only grows (S2). **No other post is ever deleted** (also the builder's choice, not part of D4); a post row is never removed by hand (§9).
5. **Author** can be any active admin's profile, so one staff member can post what a colleague wrote on paper; the choice is in the history. A removed admin stays on their posts (D5) but cannot be newly chosen (S1).
6. **Slugs** `^[a-z0-9]+(-[a-z0-9]+)*$`, 3 to 80 characters, made in SQL with accents removed, reserved words and a number suffix, so there is no slug field and no slug refusal; a post's follows its title and an author's follows their name until the first live post, then both are fixed (§4.3; S1; round 1 of PR #66).
7. **Edit history keeps before and after** for title, summary, body, cover, cover description, topic, author and slug, with no restore button (§3.4; S7).
8. **`blog_post` and `blog_author` return 200 `null` when not live;** the Worker answers 404 only then, and otherwise the plain page with `no-store`; `blog_post_slugs()` feeds the sitemap and RSS (§5.3, §7.2; S3).
9. **Worker tooling:** its own tsconfig, `wrangler types`, pure `meta.ts` and `decide.ts` tested in Node, and a headless `wrangler dev` release gate; variables in the Cloudflare dashboard with `keep_vars`; release order, uptime keyword checks and a failure-table row (§7, §10; S4).
10. **No Worker cache** of its own: the database's 5-minute header and the 10-minute promise are enough at this traffic (§7.2).
11. **Email and @handle check** for all blog text (§4.2; S11).
12. **Pictures:** JPEG, PNG or WebP in; JPEG (or PNG) out at most 1600px wide, with a 640px card copy for covers; 5 MB applies to the shrunk file; HEIC and over-20 MB refused with set words; the bucket takes only JPEG and PNG (§8; S9, S15).
13. **Colours and shapes:** `#696666` for every readable small text (meta, dates, labels, card text), never `#9A9A9A` or `#CAC3AB`; DESIGN radii (15px buttons and fields, 40px cards, pills `--radius-pill`) (DESIGN; S12).
14. **Ask Charis:** blog main buttons carry `data-bottom-cta` and the Phase 4 375px sweep covers the blog pages (S16).
15. **States:** designed loading, empty, can't-load and Load more failure states on the website; typed text kept on every refused or failed admin save (S15).
16. **Outcome line:** live posts counted at the weekly look (PRD §1; S14).
17. **Numbering:** FR-60 to FR-69 and AC-60.x to AC-69.x (Phase 4 used the 40s, Phase 5 the 50s).
18. **In-post pictures, topic buttons and share links do not animate** (the reading column stays calm); only DESIGN §1's list does.
19. **Order of answers and repeats** (round 1 of PR #66): `gone`, then same-person repeat as `done`, then `stale`, then `invalid_status`, then field rules (§5.2).
20. **Keyset paging** for the blog and author lists (§5.3).
21. **Topic values** are the address words, stored as they appear in `?topic=` (§3.2).
22. **WhatsApp chat links refused** in posts, as `contact_link` (round 1 of PR #68 widens it to every WhatsApp host and to addresses with a name before the host); other `https://` addresses rely on staff trust (§4.2).
23. **"Live again since"** in the admin for a re-published post, from `last_published_at`; readers keep seeing and ordering by the first publish date (§3.2).
24. **Picture extension follows the saved type** (§8.2).
25. **Worker logs on** (`observability`), and the `run_worker_first: true` fallback's cost and way back stated (§7.4, §10).
26. **Stale replies also carry `by_me`** (true when the caller made the last change), so the admin picks the DESIGN §3.8 words without comparing names (PR 1).
27. **More detail keys:** `required`, `too_short`, `too_long` and `invalid` (an unknown topic) beside §4.2's; a picture with an empty description and an author photo outside `authors/{caller}/` are `bad_picture`; an author photo's file is not checked for existence (PR 1).
28. **Marks patterns** (the contract for PR 2 and PR 3, written into `blog_marks.json`'s `about` and its expected blocks): a picture is a whole line `![description](address)` (spaces or tabs around allowed); a link is `[words](address)` with non-empty words and an address with no space or `)`; bold `**x**` and italic `*x*` hold no `*` and no line break and may hold links; lines of one paragraph or quote are joined with a line break; consecutive lines of one kind make one block (PR 1).
29. **Slugs also drop combining accent marks** (U+0300 to U+036F) before the `translate()`, so tone marks typed as separate characters go too ("Adébáyọ̀ Ọlá" to `adebayo-ola`); the `post-`/`author-` fallback takes `-2` like any other slug when two ids share their first 8 characters (PR 1).
30. **Typed public arguments:** a malformed `before_at` or `before_id` is refused by the API with 400 and no cache header before the function runs; "bad arguments" in §5.3 means well-typed values that match nothing (PR 1).
31. **An id that never existed** answers the error `not_found` from publish, take down and delete draft (a save creates it) (PR 1).
32. **`admin_blog_posts`** gives `status_line` worded in SQL with Lagos dates ("Taken down {date} by {name}" uses the admin's display name), `author_on_staff` (for "(no longer on staff)"), `unpublished_by_name`, `last_changed_at` and `last_changed_by`; `published` and `unpublished` events carry empty `changes`; `save_blog_author` answers `{result, id, version}` and `my_blog_author()` gives the slug (PR 1).
33. **Table checks back the rules:** a live or taken down row must hold every publish field and 200 characters, the first-publish fields are set together, and only a taken down row has `unpublished_at` (PR 1).
34. **`database.types.ts`:** `expected_version` of `save_blog_post` and `save_blog_author` is edited to `number | null` after `db:types`, as `save_website_answer`'s, since a create sends null (PR 1).
35. **Draft minimums** (review of PR #68, Option A): a draft checks only the title's minimum; the summary and cover description minimums apply at Publish and on every save of a published or taken down post, matching PRD FR-66, AC-66.1 and choice 2 (§3.2, §4.1).
36. **Contact links** (review of PR #68; owner rule, no contact details on the public site): an https address with a name before the host, or any WhatsApp host (`wa.me`, `wa.link`, `whatsapp.com` and their subdomains, trailing dot or not, any case), is refused with its own key `contact_link` and its own words (DESIGN §3.8) (§4.2).
37. **A picture mark inside a line** is `bad_picture`, checked before the links; the toolbar always inserts a picture on its own line (§4.2, §6.4).
38. **Every staff function checks the admin first** (`private.require_admin()` before any lock), so a non-admin is refused as not staff before any `gone` or `not_found` answer (review of PR #68).
39. **Cards carry `id`**, which callers send back as `before_id` with the card's `published_at` (review of PR #68, §5.3).
40. **Share and copy addresses use the page's own origin** (`window.location.origin` + `/blog/{slug}`), so they are `https://foodsfromcharis.com/blog/{slug}` once the domain moves and the local address in tests (PR 3).
41. **Blog pages reuse the Phase 4 page parts** (`forPage__top`, `forPage__band`, `forPage__side`, `PageButton`, which gains an optional `aria-label` for "Read the post: {title}"); the top photo does not animate, since DESIGN §1 does not list it; the closing band's photo is the Oats Cereal Mix pack (`Oats1.png`) and the blog home's top photo is the About Us photo, until Charis supplies others (PR 3).
42. **The post and loading pages start 200px down (140px on phones)** as DESIGN §1's page-top spacing, so the "All posts" link clears the website header, which sits over the page (PR 3).
43. **The website's marks test is its own file**, `tests/shared/blog_marks_website.test.ts`, so PR 2 (the admin copy) and PR 3 do not edit one file in parallel; both read `tests/shared/fixtures/blog_marks.json` (PR 3).
44. **`Marks.tsx` and `marks.ts` are imported with their extensions** (`./Marks.tsx`, `./marks.ts`), since on a case-insensitive disk `./Marks` and `./marks` name the same file (PR 3).
45. **Short dates read "Sep"**, not the newer "Sept" that `en-GB` gives, to match "3 Dec 2026" (PR 3).
46. **An unknown `?topic=` is not sent** to `blog_posts` at all (All posts is chosen on the page), and Load more failing replaces the Load more button with the failure line and Try again under the cards already shown (PR 3).
47. **`--success` (`#2E7D32`) joins the website's colour tokens** in `index.css`, for "Link copied." (PR 3).
48. **Picture captions:** a post picture shows its description under it only when it is 1 to 119 characters; it is always the picture's `alt` (PR 3).
49. **Website browser tests seed rows as `postgres`** with a fresh staff member per test as the author (removed afterwards with their posts and profile), and check first that no other live post is in the stack, since the blog home lists every live post (PR 3).
50. **The blog switch also covers the header's About menu** (PR 3, after #67): #67 put Blog in the About dropdown and the phone menu, pointing at the old `http://blog.charisfood.com`. FR-63 removes that address and shows Blog only once the first posts and the Worker are live, so the menu's Blog item now goes to `/blog` in the same tab and shows only when `showFooterBlog` is on; with the switch off, About holds About Us alone. In #67's five-column footer, Blog sits in Company between About Us and Contact Us behind the same switch (PR 3).
51. **Card hover moves only the picture** (review of PR #69; owner rule, text never moves): the card keeps its border and shadow change, and its cover picture grows slightly inside its frame; the words do not move, and with reduced motion nothing moves (PR 3).
52. **A late Load more is dropped** when the topic, the author or Try again has started a new load since it was asked; while it waits the pill reads "Loading more posts" (review of PR #69) (PR 3).
53. **Links to the Worker's addresses** (any site path ending `.xml`, such as `/sitemap.xml` and `/blog/rss.xml`, also as a full `foodsfromcharis.com` address) open as an ordinary page load in the same tab, since the single-page app has no route for them (review of PR #69) (PR 3).
54. **The admin uses a data router** (`createBrowserRouter` with one `*` route around the existing `<Routes>`), because React Router's `useBlocker` needs one; nothing else in the admin changes (PR 2).
55. **Blog screens call the functions directly** and map `done`, `stale`, `gone` and `invalid_status` themselves, instead of `useAction`, since its shared reply schema and stale words do not cover `gone`, `invalid_status` or `by_me` (PR 2).
56. **Publish saves first:** pressing Publish (or Publish again) with unsaved changes, or on a new post, saves under the draft rules, then asks with the real address; the publish confirm uses the PRD words with Not yet and Publish (PR 2).
57. **Confirm cancel words:** the shared `Confirm` gains an optional `cancel` label (default "Go back"), so the blog confirms say Not yet, Keep it live and Keep it (PR 2).
58. **Phone bar:** at 375px the main buttons (Save draft, Publish, Save changes, Publish again) sit in the sticky bar at the bottom; Preview, Delete draft, Open the post, Copy the address and Take down stay in the side panel under the form (PR 2).
59. **Preview links open in a new tab** in the admin, both in-app and outside ones, so a click never leaves the writing screen; the website (PR 3) opens in-app links in the same tab (PR 2).
60. **Link and Picture toolbar buttons** ask in a small panel under the toolbar (address, or the picture's description of 3 or more characters) rather than a browser prompt; a link address failing `blog_link_ok` is refused there with the `bad_link` words (PR 2).
61. **Field words not in DESIGN §3.8:** an unknown topic or author choice is "Choose one from the list."; a missing name uses the length words; the post's `too_long` is "Use up to 20,000 characters." (PR 2).
62. **`Preview.tsx` and `Toolbar.tsx` and `leave.tsx`** join the §2 file list in `apps/admin/src/blog/`: the reading, share card, blog card and author box previews, the marks toolbar, and the leave prompt (PR 2).
63. **Publish confirm and edits** (review of PR #70): any field change closes the publish confirm, the fields are locked while it is open or a call is running, and Publish publishes exactly what the confirm names (unsaved changes are saved first and the confirm asked again). Reload after a stale answer goes through the leave prompt, so unsaved text is never dropped without a yes (PR 2).
64. **Toolbar inserts read the selection when they insert**; a picture goes on its own line after the selection and never replaces chosen words; a link address has its scheme lower-cased before the check (PR 2).
65. **"To publish, add:"** names the form's own labels and uses the publish limits (Short summary under 10, Describe the cover picture under 3, the post under 200 characters) (PR 2).
66. **Wrangler 4.166.0** is the pinned dev dependency (released 20 November 2026, the newest at least two weeks old when PR 4 was built) (PR 4).
67. **Compatibility date `2026-11-26`** in `apps/website/wrangler.jsonc` (first drafted as `2026-11-30`): the pinned Wrangler's runtime supports dates up to 2026-11-26 and `wrangler dev` refuses a later one, so the gate could not run a file with the later date. The §7.4 snippet and main ARCHITECTURE §11.4 step 1 now say `2026-11-26` too, a main doc edit covered by the owner's Phase 6 build mandate of 6 December 2026 (ARCHITECTURE, DESIGN and CLAUDE.md edits approved for Phase 6); the portal and admin snippet in main §11.1 keeps `2026-11-30` until their launch Wrangler is pinned, which checks it the same way.
68. **`types:worker` ignores `.dev.vars`** (`--env-file /dev/null`), so a local `.dev.vars` never changes the committed `worker-configuration.d.ts`; `Env` holds only `ASSETS`, and `decide.ts` reads the three variables from the whole `env` through Zod (PR 4).
69. **The generated `worker-configuration.d.ts`** is left out of lint and of the long-dash walk: it is Cloudflare's text (it holds long dashes in its comments), not ours; the walk covers every other worker file and `wrangler.jsonc` (PR 4).
70. **Gate servers:** `test:website-worker` sets `CHARIS_WORKER_GATE=1`, under which `playwright.config.ts` starts only two `wrangler dev` servers (8787 with `.dev.vars`; 8788 with `.dev.vars.closed`, whose database address is the closed `http://127.0.0.1:9`, given by absolute path to `--env-file`) and offers only the `website-worker` project; without it the config is unchanged, so the portal and admin previews are not needed for the gate and a plain `playwright test` never runs the gate without its servers. `scripts/website-dev-vars.ts` writes both files and refuses a non-local database (PR 4).
71. **Addresses:** a post or author address may end in one `/`; a slug must match the pattern and be 3 to 80 characters; any other `/blog/...` address is a 404 with no database call (PR 4).
72. **Headers:** the blog home, like a post or author, is `no-cache`; the 404 and the plain page are `no-store`; the built page's `etag`, `content-length` and `last-modified` are dropped when the script serves it; the 503 body is a short plain-text line (PR 4).
73. **Tags:** an author with no bio is described as "Posts by {name} on the Charis Blog."; a post's `og:image` is the full cover, not the 640px card copy; the database is asked with GET and only the `apikey` header (PR 4).
74. **Sitemap and RSS:** `lastmod` only on posts (from `updated_at`); RSS items carry `guid`, `dc:creator` and `pubDate` (from `published_at`), and the channel an `atom:link` to itself (PR 4).
75. **`run_worker_first` path list kept:** under local `wrangler dev` 4.166.0 the gate saw `x-charis-worker: 1` on `/blog`, `/blog/`, post, author and other `/blog/...` addresses, `/blog/rss.xml` and `/sitemap.xml`, and no such header on `/`, `/about`, `/where`, `robots.txt`, `logo512.png` and the built script, so only the listed addresses ran the script and the §7.4 fallback is not used; Cloudflare's own behaviour is checked the same way at §10.1 step 3 (PR 4).
76. **The Worker folder's lint rule** also forbids importing the portal, the admin, `packages/shared` and `apps/website/src` (PR 4).
77. **`x-charis-worker: 1`** on every response the script serves itself (§7.1), including the other methods it passes to `ASSETS`, so a path-list `run_worker_first` can be told from `true` by headers alone; it carries no data (PR 4).
78. **The website's blog link is on now** (owner, 7 December 2026: "link the blog to the about us and footer"): `showFooterBlog = true` in `apps/website`, so Blog shows in the About menu (desktop and phone) and the footer's Company column, going to `/blog`. The portal's switch stays off until launch step 9, because the portal links to the live `foodsfromcharis.com`, which is the old site until the domain moves. The website is not live until the domain moves, so nothing public changes yet; §10.1 step 7 and items 50 and the tests follow this.
79. **The blog home is only the list of posts** (owner, 7 December 2026, looking at `/blog`: "we dont need all this" … "we just need the all posts the page is too noisy"): `BlogHome.tsx` keeps the page heading and shows every live post as a card, newest first (the newest post is the first card). The lead line, the top See our products pill, the topic buttons and the featured "Newest post" block are gone, and the home no longer reads `?topic=` (the website calls `blog_posts` with only the `before_*` cursor). The first call's up to 13 posts are all shown as cards, then Load more adds 12 at a time with the same keyset cursor (the last card's `id` and exact `published_at`) and the same generation guard. The database is unchanged: `blog_posts` still takes `topic`, posts still carry one (chosen in the admin, shown as the card tag), and the Worker's share description for `/blog` is unchanged. This replaces the topic filter in §1, "the first is the featured one" in §5.3, the featured cover in §6.3 and the home topic and featured checks in §11; item 46's unknown-topic rule no longer applies to the home. The mockups are superseded on these points (PRD FR-60, DESIGN §2.1).
80. **Readers' text drops the marks** before the text rules: line-start `## `, `### `, `- `, `> ` and `N. ` marks and every `*`; a lone `# ` is not a heading in the reader, so "# 500" is still refused; both marks copies' `visibleText` (website and admin) and the fixture follow (found publishing the first real post, 7 December 2026).

## 13. Additions to the main docs

Applied in this docs PR, with the owner's yes for Phase 6 (6 December 2026):

- `docs/ARCHITECTURE.md`: §1.1 (a row: the website stays a single-page app, with a small Worker script only for `/blog`, the sitemap and RSS), §2 (the real pages list gains `/blog`, `/blog/{slug}`, `/blog/author/{slug}`, `/sitemap.xml` and `/blog/rss.xml`; a Phase 6 line; the public functions the website shares), §5.3 (access rows for the four tables, the views, the bucket, the functions; the `anon` grants sentence), §7 (staff functions row; personal data note pointing to §9 here), §8 (the `blog-images` bucket row, its backup note and the restore line), §11 (the website Worker no longer assets only; §11.1 configuration row for the Worker variables, the `check:auth` list, the smoke check, the uptime checks and the failure row, the blog switch after launch step 9; §11.2 no fixed cost; §11.4 step 1 pointing here), §12 (the Phase 6 tests), §13 (stage 12) and §14 (the decisions pointer).
- `docs/DESIGN.md`: §4 footer: Blog to `/blog` on the website and `https://foodsfromcharis.com/blog` on the portal, behind the blog switches; the blog address is settled; §9 a Pending row for the Phase 6 styles.
- `CLAUDE.md`: Read first gains `docs/phase-6/`; the website description and the admin routes gain the blog; the hosting line notes the website Worker's script.
- `docs/mockups/overview/Footer.dc.html`: the Blog link address.
