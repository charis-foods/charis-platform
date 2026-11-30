# Charis Design Reference

Verified from the source of the public website (`charis-foods/charis-website`, `src/**/*.css` and components) on 30 November 2026. This is the DES-01 record required by the PRD (section 14.5). The distributor portal must use these values. Do not guess new ones; if something is missing, extend these rules and note it here.

## 1. Fonts

| Use | Font | Weights used on the site |
|---|---|---|
| Everything (headings, nav, body, cards, footer) | **Nunito** (Google Fonts) | 400 body, 600 nav/card titles, 700 headings, 900 hero titles |
| Contact form only (heading, inputs, submit) | **Inter** (Google Fonts) | 400, 500, 700 |

- The site loads Nunito (200–900 plus some italics) and Inter, Poppins and Quicksand from Google Fonts in `src/index.css`. Poppins and Quicksand are imported but **not used**, so don't load them in the portal.
- `body` falls back to the system font stack, but almost every element sets `font-family: "Nunito"`. **In the portal, set Nunito on `body`** so nothing falls back by accident.
- **Portal rule:** Nunito everywhere. Use Inter only if a form needs to match the website's contact form exactly.

### Type scale (most used sizes)

| Token | Size | Weight | Where it's used on the site |
|---|---|---|---|
| display | 64px (96px on Contact page) | 900 / 700 | Hero product names, page headers |
| h1 | 48px | 700 | Contact form heading |
| h2 | 30px | 700 | Section titles, distributor names |
| h3 | 24px | 600–700 | Card titles, contact item names |
| lead | 18–20px | 400–500 | Sub-headers, form inputs |
| body | **16px** | 400 | Body text, nav, buttons, footer (the most common size) |
| small | 14px | 400–600 | Tablet nav, small labels |

The portal is an app, not a marketing page, so use the h2/h3/body sizes for most screens and keep display sizes for page titles only.

## 2. Colours

| Token | Value | Role on the site |
|---|---|---|
| `--charis-yellow` | `#FFD336` | **Brand accent.** Scrollbar, icon circles, social icons, contact form panel, CTA icon dot |
| `--charis-yellow-tint` | `#FFD3362D` (yellow at ~18%) | Background behind small icons |
| `--charis-cream` | `#FFF6D6` | Mobile home background |
| `--charis-cream-soft` | `rgba(255, 246, 214, 0.3)` | Hero section background |
| `--charis-brown` | `#4D4637` | **Primary buttons** ("Get In Touch", hero and About CTAs) |
| `--charis-gold` | `#C99F0A` | Contact form submit button |
| `--charis-gold-line` | `#C6A42E` | Outlined search field border |
| `--text-strong` | `#2D2D2D` | Headings, nav links |
| `--text-body` | `#696666` | Body and secondary text |
| `--text-muted` | `#9A9A9A` | Card descriptions |
| `--text-navy` | `#091A24` | Contact page headings |
| `--surface` | `#FFFFFF` | Page background |
| `--surface-alt` | `#F8F8F8` | Footer background |
| `--border` | `#DCDCDC` | Card hover border |
| `--success` | `#2E7D32` | Form success message |
| `--error` | `#C62828` | Form error message |

### Contrast rules for the portal (PRD DES-08)
- **Don't put white text on `#FFD336`** (the site does this on social icons). It's unreadable. On yellow, use `#2D2D2D` or `#000`.
- `#9A9A9A` is too light for important text on white. Use `#696666` (or darker) for anything a distributor must read, such as amounts, statuses and instructions.
- Use `#4D4637` brown with white text for primary actions. This passes contrast comfortably.
- Status badges need text plus colour (PRD 14.2). Use the success/error colours above, and add a neutral/amber style for "Payment under review" built from the brown, yellow and cream tones.
- **Portal extensions, taken from the agreed mockups and not from the website (approved extension, DES-03):** `--success-tint` `#E8F3E9` and `--error-tint` `#FDECEC` behind status badges, and `--border-soft` `#F0F0F0` for calendar and card borders.

## 3. Shape, spacing and shadow

| Token | Value | Used for |
|---|---|---|
| `--radius-pill` | `100px` | Hero CTA buttons, pill shapes |
| `--radius-xl` | `40px` | Product cards, the contact form panel, About CTA |
| `--radius-lg` | `20px` | Icon tiles |
| `--radius-md` | `15px` | Header CTA button, form fields, submit button |
| `--shadow-card` | `0 10px 30px 5px rgba(212, 212, 212, 0.69)` | Product cards |
| `--shadow-soft` | `2px 2px 20px 2px rgb(204, 204, 204)` | Distributor listing card |
| `--shadow-menu` | `0 0 2px 1px rgb(197, 197, 197)` | Mobile dropdown menu |

- **Page side padding:** `10%` on desktop (header and hero).
- **Card hover:** border becomes `1px solid #DCDCDC`, the shadow is removed and the card scales to `1.02`. Transitions run 0.1–0.5s with ease.
- **Breakpoints:** `max-width: 1024px` (tablet) and `max-width: 649px` (mobile). The portal must also pass at **375px** (PRD DES-06).

## 4. Components to recreate

### Header
- Left: `CharisLogo.svg`, 70px tall (50px at ≤1024px, 60px at ≤649px). Clicking it goes home.
- Right: text links in Nunito 600 16px, `#2D2D2D`, transparent background: **Home, Our Products, About Us, Where To Buy**. Then a CTA **Get In Touch** with `#4D4637` background, white text, radius 15px and 10px padding.
- Padding: `20px 10% 10px`, laid out with flex and space-around.
- At ≤649px the links are hidden and a hamburger icon (`react-icons` BiMenu, 40px) opens a white dropdown with `--shadow-menu`, items in Nunito 600 16px.
- **Portal version:** same logo and style. The links go back to the public site (`https://foodsfromcharis.com/...`). Add the portal's own links (Products, Cart, Orders, Profile), and use the brown CTA style for the main action (e.g. **Cart** or **Sign in**).

### Footer
- Background `#F8F8F8`, four columns:
  1. Logo (150px), "Charis Foods" (Nunito 700 32px), "Functional and wholesome foods." (400 16px)
  2. **Discover:** Premium Date Fruit Syrup, Multi Grain Cereal, Multi Grain Whole Meal, Oats Cereal Mix, Dates Seed Tea
  3. **Company:** About Us, Blog, Distributors, Contact Us
  4. **Social:** Instagram, Facebook, Twitter as 40px yellow circles
- Bottom line: copyright, Nunito 400 16px.
- On the site the footer is `100vh` tall. **In the portal, make it content height**, because a full-screen footer gets in the way on app pages. Point the links to pages that exist there: `/about`, `/where` (Distributors), `/contact`, `/product/syrup`, `/product/grain`, `/product/meal`, `/product/oats`, `/product/date`, and the blog and social addresses the site uses.

### Primary "pill" CTA (the site's signature button)
- `#4D4637` pill (radius 100px or 40px), 10px padding, containing a **60px yellow circle** (icon or arrow) and then white Nunito 700 16px text with 50px right spacing. Hover scales to 1.02.
- Use it for the big actions: **Place order**, **I have paid**, **Confirm payment**.

### Standard button
- `#4D4637` background, white Nunito 600 16px, radius 15px, padding 10px 16px. Use it for ordinary actions.

### Cards
- White background, radius 40px, `--shadow-card`, 1px white border. Hover as described in section 3.
- Title Nunito 600 24px. Description 16px `#696666` (use this instead of the site's `#9A9A9A`, for contrast).
- Use them for product tiles and order summaries. For dense admin lists, use tables instead (PRD 14.2).

### Form fields (from the contact form)
- The fields sit on a yellow `#FFD336` panel with radius 40px.
- Each field has a `rgba(255,255,255,0.3)` background with `backdrop-filter: blur(24px)`, radius 15px, 20px padding and no border. Text is 500 18px.
- Submit button: `#C99F0A`, radius 15px, 20px padding, black text 500 18px.
- **Portal changes (PRD 14.2 / DES-07 / DES-08):**
  - On **white** pages (most portal forms), use a field with `1px solid #DCDCDC`, radius 15px, padding 14–20px, Nunito 16px.
  - Add a **visible label above every field**. The site only uses placeholders.
  - Add a **visible focus ring** (`2px solid #4D4637`, or a yellow outline on dark backgrounds). The site removes focus outlines.
  - Show errors under the field in `#C62828`.
  - Keep the yellow-panel style for one or two hero forms if you like, such as "Become a distributor".

### Icon chip
- A 30px circle with `--charis-yellow-tint` background and a `#FFD336` icon (used for location and phone on distributor cards). It's a good fit for invoice and payment details (bank, account number, reference).

## 5. Brand assets

| File (website `src/assets/`) | Use in the portal |
|---|---|
| `CharisLogo.svg` | Header and footer logo, invoice PDF header |
| `public/favicon.ico`, `logo192.png`, `logo512.png` | Favicon and app icons |
| Product photos (`Oats1.png`, `Syrup1.png`, `MultiGrain1.png`, `WholeMeal1.png`, `DatesSeed.png`, ...) | Catalogue images until approved product photos are set in admin settings. Keep their proportions (`object-fit: contain`). |

Copies of the logo and icons are in `brand/` in this repo.

- Icons on the site come from **react-icons** (`bs`, `fi`, `bi`, `md`, `ti`, `ri` sets). Use react-icons in the portal for the same look.
- The site uses **react-router-dom v6**, which is fine to reuse.

## 6. Things on the website NOT to copy

- Clickable `<div>`s used as links and buttons. In the portal, use real `<a>` and `<button>` elements (keyboard access, PRD DES-08).
- `outline: none` on focused inputs. The portal needs visible focus.
- The global `--scale: 0.8` with `transform: scale()` on sections. It shrinks the layout and breaks hit areas and spacing. Use real sizes instead.
- Placeholder-only fields with no labels.
- A `100vh` footer.
- Unused font imports (Poppins, Quicksand).

## 7. Suggested CSS variables for the portal

```css
:root {
  --charis-yellow: #FFD336;
  --charis-yellow-tint: #FFD3362D;
  --charis-cream: #FFF6D6;
  --charis-cream-soft: rgba(255, 246, 214, 0.3);
  --charis-brown: #4D4637;
  --charis-gold: #C99F0A;
  --charis-gold-line: #C6A42E;

  --text-strong: #2D2D2D;
  --text-body: #696666;
  --text-muted: #9A9A9A;
  --text-navy: #091A24;

  --surface: #FFFFFF;
  --surface-alt: #F8F8F8;
  --border: #DCDCDC;

  --success: #2E7D32;
  --error: #C62828;
  --success-tint: #E8F3E9;
  --error-tint: #FDECEC;
  --border-soft: #F0F0F0;

  --font-main: "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-form: "Inter", var(--font-main);

  --radius-pill: 100px;
  --radius-xl: 40px;
  --radius-lg: 20px;
  --radius-md: 15px;

  --shadow-card: 0 10px 30px 5px rgba(212, 212, 212, 0.69);
  --shadow-soft: 2px 2px 20px 2px rgb(204, 204, 204);
  --shadow-menu: 0 0 2px 1px rgb(197, 197, 197);

  --page-padding-x: 10%;
  --bp-tablet: 1024px;
  --bp-mobile: 649px;
}

body {
  font-family: var(--font-main);
  color: var(--text-strong);
  background: var(--surface);
  -webkit-font-smoothing: antialiased;
}
```
