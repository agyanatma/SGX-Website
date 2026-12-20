# Product

<!-- impeccable:product-schema 1 -->

Source of detail: `docs/PRD Website SGX Esport Semarang.pdf` (4 December 2026). Data findings: `docs/m0-verifikasi-data.md`.

## Platform

web

## Stack

Next.js App Router with TypeScript, static pages built from JSON files in the repo, deployed to Vercel; a Dockerfile for local development. The M1 skeleton and daily data job exist (`app/`, `data/`, `scripts/`); the real pages are not built yet. The older `site/index.html` is plain HTML on GitHub Pages.

## Users

- Primary: outsiders judging SGX within seconds (prospective sponsors, esports teams, tournament organizers).
- SGX players who want an accurate card they can share.
- SGX management, who update players, tournaments and contacts by editing data files.
- The wider Tekken community, and fighting-game fans around Semarang who may join.

## Product Purpose

One shareable public link that introduces SGX Esport Semarang: its Tekken 8 players, community dashboard, tournament history, profile and official contacts, with a way to join. Version 1 succeeds when the player catalog is complete, data is at most a day old, and the site stays up when Wavu Wank does not.

## Positioning

Player ratings and ranks come from recorded Wavu Wank match data, looked up by Tekken ID and snapshotted daily, not typed in by hand.

## Operating Context

- Often opened on a phone from a WhatsApp or Instagram message.
- Version 1 pages: Beranda, Dashboard, Katalog pemain, Detail pemain, Turnamen, About, Kontak.
- Only a daily job talks to Wavu Wank; visitors read a saved snapshot.

## Capabilities and Constraints

- Player card: image of the character holding the highest Season 3 rank, name, highest rating with its character, highest Season 3 rank.
- The name shown for a player is the `name` set in `data/players.json`, not the in-game name (decided 4 December 2026).
- Written consent from the listed players is confirmed by the owner, who also approves publishing Tekken IDs (4 December 2026). The PRD's rule against showing them as page text has not been changed.
- When several characters tie at the highest rank, the one with the highest rating is the card character (decided 4 December 2026; replaces the PRD's most-played tie-break).
- "ELO" in the interface is Wavu Wank's Glicko-2 rating and must be labelled as such, not as an official game rank.
- Only players who gave written consent appear. Tekken ID is never shown as text.
- Pages with player data show the update date, the Season 3 label and a Wavu Wank link.
- Footer states the site is not affiliated with or endorsed by Bandai Namco. No Tekken or Bandai Namco logos.
- No login, admin panel, online registration, English version or other games in version 1.
- Open: dashboard quotes, tournament data, whether to show the contact email.

## Player card sharing

- Any visitor can open “Bagikan Kartu” on a public player profile to preview a two-sided 5:7 portrait card in a dialog.
- Combine an esports ID layout with collectible card details. Emphasize the player's name and character artwork. Include the SGX logo, character ELO and rank, season, membership label and data date. The back features SGX graphics and a QR code linking to that player's profile.
- Use a full-screen dialog over a dark blurred backdrop. Place controls beside the card on desktop and below it on mobile. Open with a silent 800 ms reveal, rotating to the front with a light sweep as controls appear. Respect reduced motion.
- In Kartu mode, tap or click to flip. Pointer movement or touch dragging tilts the card up to 15–20° with a moving reflection and spring return. Give the background, graphics, artwork, name and rank emblem progressively more depth. Story shows a static preview of the exported composition.
- Offer “Bagikan Gambar” through the device share sheet, “Unduh PNG” for a high-resolution image and “Salin Tautan” for the profile URL. Export the card straight on with fixed lighting regardless of preview tilt.
- Use a dark navy background, red accents, white type and metallic texture. Full-bleed artwork fades into a dark gradient behind the Barlow Condensed player name, ELO and rank emblem. Show ELO, the character name once and the rank emblem in three columns above “Kartu Member SGX” (“SGX Member Card” in English) and the update date with a history icon. Keep the Glicko-2 attribution on the profile page.
- Default to the profile portrait. Visitors can select artwork from the player's rating history. Selecting a character updates its name, ELO, Season 3 rank emblem and rank finish in the preview and all exports.
- Use horizontally scrolling character thumbnails and a brief artwork crossfade. Remember the last artwork and format locally for each player.
- Characters without a Season 3 rank keep their artwork and ELO, with a matte silver border and “Belum Ranked”.
- Share the front by default. Offer a standalone 1500 × 2100 px card and a separate back download. Instagram Story (1080 × 1920 px) centers the card and footer on an SGX background. Align the large QR code with the left card edge and the profile prompt and domain with the right edge.
- If file sharing is unavailable, offer PNG download with “Browser ini belum mendukung berbagi gambar langsung. Unduh kartu untuk membagikannya.” Keep the dialog open without an error when sharing is cancelled.
- The back includes the official logo, geometric pattern, matching rank finish, player name, season, profile QR and “Pindai untuk profil”. PNGs keep a diagonal foil highlight.
- Download the visible side in Kartu mode. Label downloads “Unduh Kartu”, “Unduh Sisi Belakang” or “Unduh Story”. Sharing always uses the front in the selected format.
- Name files SGX-{profile name}-Season{season}.png with -Back or -Story before the extension as applicable.
- Use SGX graphics for missing artwork, a dash for missing ELO and rank text without a missing emblem. Reset unavailable selections to the default. Offer retry and profile link copying if PNG generation fails.

### Rank borders and reflections

| Season 3 rank | Finish |
| --- | --- |
| Beginner – Combatant | Silver |
| Brawler – Cavalry | Emerald |
| Warrior – Dominator | Yellow gold |
| Vanquisher – Eliminator | Orange copper |
| Garyu – Tenryu | Ruby |
| Mighty Ruler – Battle Ruler | Amethyst |
| Fujin – Bushin | Sapphire blue |
| Tekken King – Tekken Emperor | Royal gold |
| Tekken God – Tekken God Supreme | Crimson |
| God of Destruction – God of Destruction ∞ | Prismatic holographic |

## Brand Commitments

- Team name: SGX Esport Semarang (the logo reads "SGX eSports").
- All visible text in Bahasa Indonesia.
- The official logo and its colors must be kept: `assets/SGX.png`.

## Evidence on Hand

- Official logo: `assets/SGX.png` (5708x3900).
- Data for 13 players: `data/snapshot.json` (roster in `data/players.json`).
- Images for 43 characters: `public/characters/`.
- Address: Jl. Setiabudi No. 5C, Semarang. Chair: Alfero Putra Attala. Instagram: @sgxesports.
- Not yet in the project: tournament records and posters, quotes, player consents. Do not invent them.
- Per-character Season 3 game counts are incomplete: counted only from `gamesCountedSince` in the snapshot. Do not show them as season totals.

## Product Principles

- An outsider understands who SGX is within seconds.
- Show only what the data supports, with its date and source.
- Consent before display.
- Maintainable by editing data files, not code.
- The official identity is followed, not reinterpreted.

## Accessibility & Inclusion

WCAG 2.2 AA text contrast, everything usable by keyboard, charts with a text equivalent. Mobile-first from 360 px wide.
