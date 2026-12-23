# Repository guide

Claude Builder Club at McGill. Next.js 16 App Router, React 19, strict TypeScript, npm, plain CSS (no Tailwind).
Live at https://www.claudebuildersmcgill.ca (canonical) and https://cbc-website-mocha.vercel.app.

## Commands

- `npm run dev` starts the dev server (Turbopack).
- `npm run lint` runs ESLint with zero warnings permitted.
- `npm run build` typechecks and prerenders every route. Each route must stay `○ (Static)`.
- `npm run start` serves the production build.

## Design system

The look is a workbench (the hackathon page is the one creative exception, see below): white paper, black type, one brand blue, flat colour bands with hard edges, and real artefacts (product screenshots and club photography) doing the visual work.
No gradients, glass, glows, or decorative art, except the site footer: one grainy gradient from black through blue to marigold, textured with `public/assets/textures/`.

### Tokens (`app/globals.css`)

| Token | Value | Use |
|---|---|---|
| `--white` | `#ffffff` | Page background. Never cream or off-white. |
| `--black` | `#000000` | Headings, default buttons, the black band, footer rule. |
| `--blue` | `#2338e5` | Brand colour: the blue band, link hover states, focus ring, links on hover. |
| `--blue-deep` | `#1626b4` | Text on `--ice`. |
| `--marigold` | `#ffc928` | The energy colour: yellow buttons, masking tape, the Live chip and stickers, selection, and at most one `.band-marigold` section per page. `--marigold-light` (`#ffd54f`) is the yellow button hover. |
| `--claude` | `#d97757` | Claude orange, used for Clawd the mascot (`components/PixelClawd.tsx`) and the one free-credits panel on the home page (black text on it). Never for text or buttons. |
| `--ice` | `#eef0ff` | Tinted surface behind screenshots and the In progress chip. |
| `--ink-2` / `--ink-3` | `#262626` / `#5c5c5c` | Body copy / secondary copy. |

Type scale: `--text-display` (hero only), `--text-h1`, `--text-h2`, `--text-h3`, `--text-lead`, `--text-body` (17px), `--text-small`, `--text-tiny`.
Space: `--s-1` (4px) to `--s-9` (96px), plus `--section-y` for section padding.
Shape: `--r-sm` 4px (chips), `--r-md` 6px (buttons), `--r-lg` 10px (frames). Nothing is pill-shaped.

### Typography

Two families. Switzer (`--font-sans`, the Fontshare variable font, self-hosted in `public/fonts/`, declared in `app/globals.css`, preloaded in `app/layout.tsx`; never subset or convert the file, its licence forbids it) is the text face: page titles (every `h1` and `.display`) use the hackathon hero title style, weight 400 with tight tracking, from the `--title-weight`, `--title-leading` and `--title-tracking` tokens; other headings are weight 700; body is 400. Departure Mono (`--font-mono`, self-hosted in `public/fonts/`, declared in `app/globals.css`) is for small labels: chips, stickers, footer column headings, and the hackathon page headings.
Switzer has no width axis, so do not use `font-stretch`.
The header wordmark and the footer wordmark are plain text, "Claude Builder Club McGill". There is no logo mark; the favicon is just the letters CBC.
Clawd, the Claude mascot, is always the pixel version (`components/PixelClawd.tsx`). It appears as a small orange figure (and, on the home free-credits panel, as a white pixel Clawd in a graduation cap, from the hackathon sprite set) in a few places (footer, 404). It is a sticker, not a logo: keep it small and never put it in the header.
Do not italicize or recolour a single word in a heading.
Do not add eyebrow labels, all-caps labels, or numbered `01 / 02 / 03` markers. Use the mono face only for the small labels listed above.
Join metadata with plain words or spacing, not middle dots.
Do not append arrows to link or button text.

### Shared classes

- Layout: `.container`, `.band`, `.band-blue`, `.band-black`, `.band-ice`, `.band-marigold`, `.section-head`, `.page-head`.
- Workbench motifs: `.paper` (dot-grid engineering paper, hero only), `.tape` with `.tape-left` / `.tape-right` (a yellow masking-tape strip on a `position: relative` print), `.sticker` (a chip stuck on a frame corner). Every product screenshot is a taped-down print; portraits stay untaped.
- Type: `.display`, `.lead`, `.muted`, `.small`.
- Buttons: every button, on every page including `/hackathon`, is `Button` (`components/ui/Button.tsx`): sans text, no icon, one set width (240px, or 150px with `size="small"`; change it in `.btn`), so keep labels short. Variants: `primary` (black, the default), `yellow` (the hackathon page and blue panels), `muted` (the second choice beside either; it adapts to dark and marigold bands). Never restyle it per page. Group them in `.actions`. Calls to action are always buttons, never underlined text links.
- Chips: `.chip` with `.chip-live`, `.chip-building`, `.chip-muted`. Use `statusChipClass` and `statusLabel` from `data/projects.ts`.
- Media: `.frame` wraps an image with the standard radius, border and ice background.

Page-specific layout goes in a CSS module beside the page (`app/<route>/<route>.module.css`).
Reuse the shared classes before writing new ones.
Use `next/image` for every raster image; `next.config.ts` allows `/assets/**`.

### Motion

One orchestrated moment per page at most (the home hero prints settle in on load), plus motion that answers the visitor, such as hover feedback.
The home page's "What the club does" cards (`components/home/ClubCards.tsx`) are flat colour panels with simple flat drawings, no texture. Each drawing loops while its card is pointed at, through `PlayOnHover`; every moving part shares the card's one loop and rests in its first frame.
The home page hackathon stats count up once as they scroll into view (`components/motion/CountUp.tsx`).
The home page team row (`components/home/PeopleCarousel.tsx`) drifts slowly and can be dragged; it pauses on hover and focus and stays still under reduced motion.
No other scroll reveals, and no pointer tilt, marquees, countdowns, or ambient animation.
`globals.css` already collapses all motion under `prefers-reduced-motion`.

### Accessibility floor

Visible focus (3px blue ring, white on dark bands), skip link, native `details`/`summary` mobile menu that works without JavaScript, alt text on every image, 4.5:1 contrast for text.
Check every route at 360px, 768px and 1440px after layout changes.

## Content and routes

- `/design-system` documents the tokens and components. It renders only in development (`notFound()` in production) and is noindexed; update it when tokens or shared components change.
- `/` home, `/projects`, `/hackathon`, `/people`, `/about`, `/contact`.
- `/sponsors` rewrites to `public/sponsors.html`, a standalone print-ready sponsorship package with its own styles. Leave it alone unless the package changes.
- `/roulette` rewrites (in `vercel.json`) to the Claude Roulette app. Preserve them.
- `/hackathon26` redirects to `/hackathon/2026`.
- Edit `data/projects.ts` for projects, `data/people.ts` for the roster, `data/links.ts` for club destinations, `data/hackathonTracks.ts` for the hackathon tracks (`/hackathon` and `/hackathon/2026` both read it; `art` picks the drawing).
- Keep club-supplied names, roles, taglines and numbers; never invent replacements.
- Project screenshots live in `public/assets/projects/` and are real captures of the products. Club photos live in `public/assets/hackathon_26_photos/` and `public/assets/people/`. No stock or generated imagery.
- There is no logo. The wordmark is text, and `app/icon.svg` is the letters CBC on marigold. The only Claude branding is Clawd in `--claude` orange, used as a small sticker.

## Hackathon page (`/hackathon`)

The one deliberately different page: a 3D desk scene that fills the screen under the header, then pixel-art sections. It reuses the site header, footer, fonts and `Button`; everything else is its own.

- `app/hackathon/page.tsx` composes the page. Sections are components in `components/hackathon/` (`HackathonStage`, `HackathonAbout`, `HackathonTracks`, `HackathonRecap`, `HackathonSponsors`, `HackathonFaq`, `HackathonTeam`). The markup is server-rendered; the scene is drawn by plain scripts.
- `components/hackathon/HackathonRuntime.tsx` imports the scripts after mount. Each script exports `mount()`, which returns its cleanup, so client-side navigation in and out of the page works.
- `components/hackathon/ScenePreloads.tsx` must stay a client component. Preloads rendered on the server also fire when another page prefetches `/hackathon`, which makes the whole site download the 3D scene.
- The long scroll journey only switches on once the scene is ready and the visitor is at the top, so the page never moves under a reader.
- `public/hackathon-3d/` is the served runtime, not bundled and excluded from lint: `js/` (scene, dither-fade transition, pixel sections), `vendor/`, `assets/` (models, textures, loading pictures, sponsor logos). Credits are in `public/hackathon-3d/CREDITS.md`.
- The loading pictures of the hero (`assets/hero-stills/`, `data/heroStills.json`) are captured by `scripts/hero-stills.mjs`: rerun it after any change to the scene.
- `app/hackathon/hackathon.css` is scoped under `.hk` and must stay scoped. The scripts toggle `scroll-ready` and `dive` on `.hk`. Do not add rules for bare elements there.
- `/hackathon/2026` is the earlier recap page (`app/hackathon/2026/`), kept as it was; `/hackathon26` redirects to it.
- The Next.js `Image` allow-list in `next.config.ts` includes `/hackathon-3d/assets/**`.
