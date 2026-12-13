# Design concept — “Local & Light”

Four page designs for lightjuice.co.uk, drawn full-screen (1440px) and for phones
(390px), using the site's existing copy, imagery and self-hosted fonts.

Open **http://lightjuice.local/design/home.html** for the homepage, or
**http://lightjuice.local/design/** for the design board, which shows every page in a
desktop frame and a phone frame side by side with notes.

These files are standalone HTML/CSS. They are **not** part of the Astro build —
`designs/` sits outside `src/` and `public/`, so `npm run build` ignores it.

## The idea

The site's strongest assets are not visual: 25 years of experience, an unusually deep
technical range (design, PHP, hosting, DNS, database) and the fact that Ian is genuinely
in Bicester. The design's job is to make those three things visible within one screen,
then keep a route to contact in reach at all times.

- **Light, unhurried surface.** Warm off-white paper (`#FBFAF6`), near-black ink,
  hairline rules, one lime accent (`#D8F35B`). Nothing shouts; the whitespace does the
  work that stock photography usually does.
- **Proof over adjectives.** Real projects (Krissy's Ear Clinic in Bicester and Brackley,
  NKP near Banbury, Cahoots) come before the biggest-name clients. The dark green band
  makes the local case concretely: face-to-face, same timezone, faster replies, local
  search knowledge.
- **Contact everywhere.** A quote button in the sticky header, the phone number in the
  hero, a form on every page, a “ring me” alternative on contact, and a fixed Call /
  Get a quote bar on mobile.
- **One type system.** Rubik 500 for display and buttons, Karla 400 for body — the two
  faces already self-hosted in `public/fonts`. Headline sizes use `clamp()`, so a single
  layout serves 390px and 1440px without a separate mobile build.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Design board: concept notes, palette, type specimen, and each page in a 1440 desktop frame plus a 390 phone frame |
| `home.html` | Home: full-height hero, services, local work, local band, about teaser, process, contact |
| `services.html` | Services: short hero, three summary cards, numbered service rows, “included as standard”, contact |
| `about.html` | About: Ian, experience timeline, five skill columns, local band, contact |
| `contact.html` | Contact: form and details, areas served, “prefer to talk?” band |
| `styles.css` | The whole design system: tokens, header/drawer, hero, cards, work, band, form, footer, responsive rules |
| `design.js` | Page behaviour for the mockups: sticky header state and the mobile drawer |

## Responsive behaviour

| Breakpoint | Change |
| --- | --- |
| ≥ 1001px | Full desktop: two-column hero at `100svh − 76px`, three-up cards, two-up work grid, 4-column footer |
| 761–1000px | Hero stacks, collage compresses, cards and steps go two-up, band/feature/contact single column, footer two-up |
| ≤ 760px | Phone design: drawer nav behind a circular burger, 2.05–2.7rem headlines, single-column sections, full-width form fields, fixed Call / Get a quote bar, `env(safe-area-inset-bottom)` padding |

Browsers respect `prefers-reduced-motion`: transitions and smooth scrolling switch off.

## Porting to Astro

The layouts are deliberately component-shaped:

| Design element | Astro component |
| --- | --- |
| Header, drawer, mobile bar | `src/components/Header.astro` |
| Hero + collage | `src/components/Hero.astro` |
| Service cards / rows | `src/components/Card.astro`, `ServiceRow.astro` |
| Work grid | `src/components/WorkGrid.astro` |
| Dark local band | `src/components/LocalBand.astro` |
| Contact block + form | `src/components/ContactCta.astro` |
| Footer | `src/components/Footer.astro` |

The page copy in these mockups was edited from the WordPress pages into shorter, more
direct sentences. Where it says something new (opening hours, “what happens next”), treat
it as a proposal to confirm. **No testimonials or client quotes were invented.**
