Claude Builder Club at McGill. Live at https://www.claudebuildersmcgill.ca/ and https://cbc-website-mocha.vercel.app/.

## Setup

Needs Node 20 or later.

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # zero warnings allowed
npm run build    # typechecks and prerenders every route
```

## Project structure

- `app/`: routes (Next.js App Router). Page-specific styles sit beside each page as `*.module.css`; shared tokens and
  classes are in `app/globals.css`. `/design-system` documents them and only renders in development.
- `components/`: shared UI (`ui/Button.tsx`, header, footer), plus `home/` and `hackathon/` sections.
- `data/`: the content files listed below.
- `lib/`, `types/`: small helpers and shared types.
- `public/assets/`: club photos, people, project screenshots, sponsor and partner logos.
- `public/sponsors.html`: the standalone sponsorship package, served at `/sponsors`.
- `public/hackathon-3d/`: the `/hackathon` page's 3D hero and pixel sections, as plain browser scripts (not bundled,
  not linted). `js/site-3d.js` draws the hero, `js/hero-room.js` the room round the terminal, `js/dive.js` the
  transition into the page, `js/inside*.js` the sections below. `vendor/three/` is three.js; `assets/` holds the
  models, textures and art. Credits are in `public/hackathon-3d/CREDITS.md`.

## The hackathon hero

The hero is a 3D room: `assets/cbc-terminal.glb` (the terminal) and `assets/hero-room/room.glb` (desk, wall, window,
desk props), both exported from Blender. The .blend files are kept outside this repository. After re-exporting a
model, bump its cache version so browsers fetch the new file: `ASSET_V` in `site-3d.js` for the terminal, `ROOM_V`
in `hero-room.js` for the room, and the matching `?v=` in the preloads in `components/hackathon/HackathonStage.tsx`.
Keep models small for the web (512 px WebP textures, quantized geometry, for example with `@gltf-transform/cli`).

The page shows a still of the opening frame (`assets/hero-room-still-*.jpg`) until the scene is ready. When the
scene changes, recapture both stills under new file names and update `HackathonStage.tsx`.

## Editing content

No page or component edits are needed for day-to-day updates.

- Projects: `data/projects.ts`
- Team roster: `data/people.ts`
- Club links (Discord, Instagram, LinkedIn, GitHub, membership form, email): `data/links.ts`
- Hackathon tracks: `data/hackathonTracks.ts`
- Sponsorship package: `public/sponsors.html` (served at `/sponsors`)

To add a project, copy this entry into the `projects` list:

```ts
{
  slug: "your-project",
  name: "Your project",
  summary: "One sentence on what it does for the person using it.",
  why: "A short paragraph on the problem it solves.",
  status: "building",
  leads: "Lead names",
  since: "Started Fall 2026",
  github: "https://github.com/CBC-Mcgill/your-repository",
  url: "https://your-project.vercel.app",
  urlLabel: "your-project.vercel.app",
  image: {
    src: "/assets/projects/your-project.webp",
    alt: "What the screenshot shows",
    width: 1440,
    height: 900,
  },
},
```

- List order is display order.
- `status` is `live`, `building` or `paused`.
- `url`, `urlLabel`, `image`, `why`, `since` and `github` are optional. Without an image the project gets a typographic tile.
- Set `featured: true` on exactly one project to show it large on the home page.
- Screenshots are real captures of the product. Save them as WebP in `public/assets/projects/`.
- Text is plain text, not Markdown.
- Preview with `npm run dev`, then run `npm run lint` and `npm run build` before committing. Vercel deploys `main`.

See `CLAUDE.md` for the design system and conventions.
