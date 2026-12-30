# GRLSCRY_Website

DJ portfolio, booking, and merch site for GRLS CRY (Tempe | Scottsdale, AZ; House | Trance | UKG, per the IG bio). Live at
**https://grlscry.com**.

## Current state (2026-10-29): LIVE ON VERCEL (cutover 2026-09-25)

`grlscry.com` and `www.grlscry.com` are served by **Vercel** project `grlscry-site`
(linked locally via `.vercel/`). DNS is **Vercel DNS** (`ns1/ns2.vercel-dns.com`, set at
**Namecheap** 2026-09-24; the zone has no MX/TXT records, so no email depends on it).
GitHub is connected: **`main` is production, any push to `main` deploys.**

Production env has all five: `ADMIN_SECRET`, `GITHUB_TOKEN` (fine-grained, this repo
only), `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `BOOKING_TO`. Values live in
`~/.config/grlscry/credentials-local.json`, never in the repo, and get piped into
`vercel env add` without being printed.

Verified 2026-09-24/25: test booking returned 200 (inbox arrival is Luke's to confirm);
admin login 200 and bad secret 401; an admin publish committed `c3603be` to `main`
(the only change was the trailing newline of `content.json`); valid HTTPS on both
hostnames.

**Netlify is gone.** Luke deleted the `grlscry` Netlify project on 2026-09-25, and
`netlify/` + `_headers` were removed from the repo the same day. The old
`shop-netlify` branch is history only; there is no Netlify fallback any more.

The 3D jelly-logo hero (V1, approved) shipped with the cutover. Since 2026-09-25 the hero plate **rotates through 4 clips of 7.mov in shuffled order** (two stacked `<video>`s, 1 s crossfade, each clip once per round, no back-to-back repeats; Low Power Mode falls back to swapping clips inside the one tap-unlocked element). The **nav brand is the jelly logo** (`.nl img`, same file as the hero). Its specs are in
`PROMPT-cinematic-jelly-logo.md` and `PROMPT-logo-3d-motion.md` (Tier B, WebGL
lighting, not built). Media provenance is in `images/brand/MANIFEST.md`.

## What it is

One hand-written `index.html` (~4,610 lines) with all HTML, CSS, and JS inline.
**No build step, no framework, no npm install, no bundler.** Edit the file, load
it in a browser. GSAP, ScrollTrigger and Lenis are served from `vendor/` (versioned file names, cached a year);
the SoundCloud API is the only third-party script and loads on the first play.

## File layout

| Path | Purpose |
|---|---|
| `index.html` | The entire site. Markup, CSS, JS, structured data. |
| `content.json` | Flat CMS file. Fetched on load; JS injects values by element id. |
| `admin/index.html` | Password-gated panel that edits `content.json` and publishes it. |
| `api/save-content.js` | Vercel function: commits `content.json` to GitHub. |
| `api/booking.js` | Vercel function: sends booking-form mail via nodemailer. |
| `vercel.json` | Security headers + CSP. The only place the CSP lives. |
| `.vercelignore` | What deploys leave out (`CLAUDE.md`, `README.md`, prompts, `tools/`, the logo source PNG). `.gitignore` does not control deploys. |
| `images/` | Photography, OG cover, tee mockups. |
| `vendor/` | GSAP 3.12.2, ScrollTrigger 3.12.2, Lenis 1.0.19. A new version gets a new file name. |

## Content pipeline

1. `admin/index.html` fetches `/content.json`, fills the form (`populateForm`).
2. On save, `collectData()` rebuilds the whole object and POSTs it with an
   `x-admin-secret` header.
3. The function validates the shape against `ALLOWED_KEYS` and commits the file
   to GitHub, which triggers a deploy.
4. `index.html` fetches `/content.json` on load and injects it.

**Adding a content key means touching four places:** `content.json`, the
hydration block at the bottom of `index.html`, `populateForm`/`collectData` in
`admin/index.html`, and `ALLOWED_KEYS` in `api/save-content.js`. Miss
the last one and every admin save fails with a 422.

Everything from `content.json` lands in `innerHTML`, so it goes through `esc()`
on the way out. URLs go through `safeUrl()`; asset paths through `safeAsset()`.

## Required environment variables

Set on whichever host is live:

| Var | Used by | Without it |
|---|---|---|
| `ADMIN_SECRET` | `save-content` | Endpoint 500s; admin cannot log in. |
| `GITHUB_TOKEN` | `save-content` | Login works, publishing 500s. |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | `api/booking.js` | Booking form errors. |

All five are set on Vercel Production, and the admin save path was tested end to end
on 2026-09-25.

## Sections

Hero → Shows reel (`#events`, upcoming only) → Links → Sound (`#music`) → Artist with About folded in
(`#artist`) → Live Sets clips (`#after12`, `[data-clips]`; heading "Live Sets", no visible buttons: each clip is one
transparent tap target that plays its longer cut with sound, tap again to stop; Luke 2026-11-23. Three groups in the one
section, so clips.js and the one hint line cover both: After12 Nov 14, filmed by Nomad Media Works, 16:9 + 9:16 files in
`media/after12/`; and Almost Famous Aug 29 2026, Luke's own phone footage, 9:16 only in `media/almost-famous/` (one
720x1280 file serves `data-w` and `data-t`), caption "Aug 29 2026 · Almost Famous · Scottsdale": no hours, no credit, as
neither is known; and Market Price bus Nov 21 2026 (added 11-25; Luke 12-29: it was the Saturday), one clip in `media/market-price/`: the 29 s drop clip
Luke posted that day, 9:16 from the post clip and 16:9 cut from the film export at 3380 s with the same audio, laid out
by `.a12-solo` in clips.css (one 21:9 band on desktop, a 9:16 tile on phones). Each `media/<night>/` folder needs its
own immutable cache rule in vercel.json. The DJ before Luke at Almost Famous Aug 29 (black shirt, blond) stays off the site) → Played (`#played`) → Photos (`#asm`) → Book (`#contact`) → **Shop** → Footer.

v3 "B photo-led" (2026-11-20, branch `redesign-b`; Luke picked it from the design-audit deck). Its CSS is the
"v3 B" block at the end of the main stylesheet; it overrides the older rules above it:
- **Hero** rests on Callan Ottum's Nov 22 2026 portraits (2026-11-23, Luke: the Sunbar patio still made his face look
  heavy): `images/reel/hero-callan-booth-w.webp` (desktop, the booth shot, crop chosen so the logo ends before his face)
  and `images/reel/hero-callan-hex-t.webp` (phones, the neon-hex shot). Originals: Photos, "2026_11_22_Spencer_Party_-3"
  and "-9" (Sony FX3, sent by Spencer). The footer carries "Hero photos by Callan Ottum. Show card and baby tee photos by The Lonely Lenze." (static `.fc-credit`, not CMS; Luke named The
  Lonely Lenze 12-29 for the baby tee, balcony, studio and Dec 26 photos).
  `sunbar-nov8-{w,t}.webp` stays: the Played row uses it. (`<picture>` in `.hero-plate`; on phones the plate is the top 64%
  so the logo sits below Luke's face). No hero video any more (the loader exits when `#hero-video` is absent, so `--amb`
  stays at its default). Eyebrow, pull-quote, `.h-ctx` and the scroll cue are gone; the tagline under the logo is Luke's
  line "High-Energy house, trance, UKG. Tempe | Scottsdale, AZ" (U+00A0 and U+2060 keep "Tempe | Scottsdale, AZ" on one line;
  keep them if you edit it).
- **2026-12-03 gap fixes:** "Code GRLSCRY" shows beside Decadence ticket links (card + Shows row keep an event note next to
  its link); JSON-LD events carry `image` + `offers`. "Request EPK" mailto became **Press Kit ↗** to the public Drive folder
  (1w0p788W…, Photos + Videos only, owner hidden). Booking strip says "winter and spring". Jun 18 note dropped.
  **Vercel Web Analytics** on (Hobby = free, 50k events/mo shared across the team, pauses instead of billing; page views
  only, custom events need Pro). Enabled with `vercel project web-analytics grlscry-site`; the tag
  `/_vercel/insights/script.js` is in index.html and play/index.html. It 404s on localhost (Vercel-only route): expected.
  Read counts without the dashboard: `GET https://api.vercel.com/v1/query/web-analytics/visits/aggregate` with the CLI
  token, `teamId`/`projectId` from `.vercel/project.json`, `since`/`until`, `by=day|requestPath|referrerHostname`.
  First counts 12-03: 3 phone visits (2 from l.instagram.com, 1 facebook.com).
- **Booking spam check (2026-12-03, 4a4c392):** the old `bot-field` sat inside `[hidden]`, so spam kits skipped it.
  Now the form also has an off-screen `website` field (`.hp`, aria-hidden, tabindex -1) and sends `t` = ms since page
  load. `api/booking.js`: `website` or `bot-field` filled → 200 and dropped; no `t` → 400 "refresh the page and send
  again" (a person on a stale tab sees it); `t` under 3 s (`MIN_FILL_MS`) → 200 and dropped. Drops are logged with
  `console.warn` (Vercel runtime logs). Keep the `t` line in the submit script if you edit it.
- **Hero opt-out:** an event with `"hero": false` stays under Shows but is skipped by `#hero-next` (admin: "Hide from the
  hero line"). Jan 2 has it since 12-03 (Luke: "Remove the 2nd line about the drop in the hero for now").
- **Ticker** = only artists GRLS CRY has played with or shared a lineup with (Luke 2026-11-20), labelled "Shared the bill
  with". 115 names on 2026-12-29, each backed by a bill. Add a name only with a bill to back it. Sources:
  - Dec 30–31 Decadence Arizona, Quiet Quarters presented by Geek Bar: the Relentless lineup flyer
    (`images/flyers/decadence-quiet-quarters.jpg`), 25 new names added 2026-12-03 (Luke: "YES"). "WHO?" is an artist
    (Luke: "WHO? is an artist add them"), not a surprise slot. Arseniic, Moose, NProgress, Symbreon, Juan Moore, James V
    were already on.
  - Dec 26 Sunbar Christmas House Party (added 12-29): MANILO, CY HECK, LORE.
  - Jan 1 2027 AF Afters at Almost Famous: the lineup flyer Luke sent 12-29 (HASSAN b2b DALTON, HOTSAUCE b2b TOMMY
    TSUNAMI, MOGUL b2b 1SIXTY, CLOS CALL b2b GRLS CRY). The set flyer draws Clos Call so it reads "CLOS CAJJ"; the
    venue's posts spell it Clos Call. The lineup flyer spells Luke's name "GIRLSCRY".
  - Mar 20 After12: the original flyer in Photos (2026-03-17, no barcode sticker): NPROGRESS headlines, then lineup
    A-Z incl. DEAD AGAIN… (printed with the dots), K888T, NUUZ; two slots are "????" on the flyer.
  - May 1 Ascension MogFest flyer (DeathBeat, Point.Zero, JMAU5, DrawFour).
  - May 14 Riot House: Sun Down Promotions "Crowd Control" flyer in Photos: GRLSCRY | KAINN | TESSLA | DIMARZ.
  - Jul 24 Alchemist Enclave set-times flyer in Photos: E.C.O.FREQ, MARTIAN, TOO LEAN, C-NAMI, BICYCL3 JESUS, C.O.R.V., MESIA.
  - Oct 3 IDK: After12 "House vs Bass" night-two flyer in Photos: Baggins, House Gremlinz, Juan Moore, Mucci, TRN ME UP.
  - Oct 17 YZ Karaoke: "Good Vibes Only" flyer drawn as a text thread: Ecks, Vicez, Loko, Mucci b2b Posh.
  - Jun 18 thirds.: Luke's 7/2 IG post (LIVVIEP headline, Brainbounce, Pulse).
  - Jul 25 MogFest Reloaded final poster, plus the PowerFest day DJs on the same floor (mogfestAZ-site config.js).
  - Aug 20 Almost Famous: Posh event "MATTILO | NEW Almost Famous Grand Re-Opening" (b2b TESSLA).
  - Oct 9 Sunbar: Luke's 9/23 IG post (Flava D with LIVVIEP, Troneva).
  - Nov 14 After12 flyer (both stages).
  - Nov 21 Night Shift: Posh title "Featuring: uSAYbFLOW", plus the flyer.
  - Nov 21 Sunbar brunch flyer (Casti, Vicez, James V).
  - Aug 28 Sunbar: @sunbartempe "Meet the Locals Aug 28 - Aug 29" carousel (IG DcmMUpKEsmS). Patio: Frankie Rosa 9-10,
    DeathBeat b2b GRLS CRY 10-11, Bigstabes + QÜEZ 11-12, Scribble + Launy 12-1, House Gremlinz 1-2. Inside, same night:
    Notlad, Symbreon, Dreamcode (both rooms counted, like After12 Nov 14). The Aug 29 slides are Sunbar's night, not his.
  - Nov 8 Sunbar Patio: @sunbartempe "Meet the Locals Nov 6 - Nov 8" carousel (IG Dfau2F4D511): Lilax 5-6:20,
    Flogan 6:20-7:40, GRLS CRY 7:40-9.
  - Checked on IG 11-23, no new names: Sep 19 Electric Sanctuary flyer = DRAWFOUR / GRLSCRY; Oct 31 Archives = GRLS CRY
    b2b TESSLA; Aug 29 Almost Famous (@almostfamousaz flyer, 10:15 PM-2 AM) = GRLS CRY alone, and its Posh page is the
    generic weekly series with an empty lineup. IDK Jul 24 was a private afters: no public flyer (After12's IG has no
    posts between Jun 15 and Aug 27). The Drop Oct 31 flyer is GRLS CRY alone.
    Not Luke's bills, so not on the ticker: Enclave "Alchemy After Dark" Oct 3, Sunbar "Casa Lokera" Apr 4.
  The loop runs at about 32 px/s (Luke 2026-12-03: "make it scroll faster but ADA compliant"; was 16.6). When the list
  changes, measure half of `#marquee`'s scrollWidth and set the v3 B `animation-duration` to half / 32
  (115 names = 8889 px half-loop = 278 s).
  Accessibility (2026-12-03): WCAG 2.2.2 needs a pause for motion over 5 s, so `#sb-pause` (a real button, right end of
  the strip) toggles `.status-bar.paused` and its aria-label, and remembers the choice in localStorage `gc-ticker-paused`.
  Hover still pauses (CSS only; the old mouseenter/leave JS is gone because its inline style beat the paused class).
  `prefers-reduced-motion` stops the strip outright (`animation: none`, button hidden): the global `.01ms` rule made an
  infinite marquee jump every frame. The names stay `aria-hidden` (decorative); the button sits outside them.
  Since 2026-11-23 the label is pinned (`.sb-label`, outside `#marquee`), and the CMS loader rebuilds only the names. Don't
  put the label back in the track: it scrolls off and reads "…ILL WITH".
- **Hero fixes 2026-11-23** (the "hero fixes" block after v3 B, from a blind A/B judge):
  - From 701 px up, the logo is capped at `clamp(300px, 50vw, 840px)` and the photo sits at `40% 32%`, so the logo ends
    before Luke's face.
  - Nav links are white while the nav is over the photo.
  - On phones the photo starts under the ticker, so the nav logo sits on black, not on the Sunbar sign.
- **One left edge:** `--gutter` grows past 1440 px so content stays 1440 wide; `.w` carries no padding (the sections do).
- Running text is Archivo 15–17 px; IBM Plex Mono is for data (times, durations, dates, the crate rows).
- Links: no ticket strip, no 01–07; Electric Sanctuary is a 21:9 band, list in two columns (one at ≤820 px).
- Save the Music lives in the footer ("Give back"); the Bass is Pumpin card under Sound is gone (it is in the link list).

v2 flow, live since 2026-11-12 (Luke picked prototype B):
- **Hero** rests on the jelly logo: one burst of 6 cuts (0.7 s each), then 21 s of logo; first burst about 9 s in.
  `#hero-next` names the first one or two events in `content.json` that are not `past` and not `"hero": false` ("SAT NOV 14 · AFTER12 · PHOENIX, AZ";
  a show whose date has gone by counts as past, see `autoPast` under Gotchas),
  `#hero-cta` goes to that show's tickets, `#hero-alt` is a text link. No upcoming show: line hidden, Book a Set + Listen.
  The logo takes a soft room tint from the hero video (`--amb` on `#hero`, `.lp-tint`); the nav uses the flat cream mark.
- **Shows reel** = upcoming shows only. The upcoming table is `hidden` (shown again only for the TBA row).
  `#events` holds `min-height: 200vh` until `renderReel` adds `.reel-set`, so the page below does not jump.
- **Played** (`#played`): photo row from `REEL_IMG` ("date|venue" → `images/reel/<key>-{w,t}.webp`; the four newest played sets with a photo, one per room, since 2026-11-23),
  then 6 rows + "Show all N" (`clipPlayed`), then the booking strip. Add a played show's photo by adding its key to `REEL_IMG`.
- **About** has no section of its own: quote, bio 1–2 and the proof row sit in `#artist`; an empty `#about` span
  catches old links. Bio 3–4, stats, chips and the three `//` cards are `hidden` (the admin still edits them; they do not show).
- **Colour rule:** sage = things you press, cream `#f2e3c8` = display headings, pink = the jelly logo only.
- **Sound player** (`.crate`) is styled as hardware in CSS only (shell, LCD readout, keys); the player script is unchanged.
- The ticker (`.status-bar`) rides up with the nav (`.up`).
- **Identity (2026-11-13, matched to the IG bio "Tempe | Scottsdale DJ / House | Trance | UKG"):** title, description,
  og/twitter tags, JSON-LD (`name` GRLS CRY, `alternateName` GRLSCRY, genres House/Trance/UK Garage, `areaServed`),
  hero label, hero genre line (`.h-ctx`), ticker, artist label, cut lockup, contact blurb and footer all say it.
  `content.json` holds meta/ticker/hero label/contact/footer too and the loader applies them over the static text:
  change both, or the admin panel.
- **Link-preview video** (`og:video`, plays inline in iMessage, Discord, Facebook): `images/og-loop-v1.mp4`
  (1200x630, 24 fps, 9.5 s, silent) and its last frame `images/og-cover-v3.jpg` (= `og:image`). Source
  `tools/og/og-anim.html` (text, timing, the three cuts), render `python3 tools/og/render_og.py <work-dir>
  images/og-loop-vN.mp4 images/og-cover-vN.jpg`, then point the head tags at the new names (images are cached a year).
- Images under `images/` (not `flyers/`) are cached for a year as immutable. Replacing a file in place needs a new
  name or a bumped `?v=` on its URLs (the Photos cards use `?v=2` since five were replaced on 2026-11-12).

Added 2026-10-28/29 (all live):
- **Hero cuts** (`#hero-cuts`): after the jelly-logo intro the hero cuts through the brand treatments
  (timing changed 2026-11-12, see the v2 notes above). Ref: recent.design Olivir; Luke picked prototype B
  (`proto/hero.html?v=a|b`, local only, in `.vercelignore`). Torn mark is baked (`images/brand/mark-torn.webp`).
- **Shows reel** (top of `#events`): sticky full-frame panels built from `content.json` events — every
  upcoming show (played shows moved to the Played photo row in v2).
  `#events` must stay `overflow: clip` (`hidden` breaks the sticky pin). Snap = scrollEnd + `lenis.scrollTo`.
  An upcoming event with a `flyer` path (`images/flyers/…`, editable in admin) shows the flyer as a card on its
  panel; click opens the full image. Past events ignore `flyer`.
- **Artist loop** (`.art-bg` video): rendered by `~/Movies/GRLSCRY-Brand-Frames/montage.py` (+ `mobile`
  for the 9:16 phone cut). 1.4x, no pixel holds.
- **Photos wall** (`#asm`; replaced the 19-card Assembly 2026-11-23, Luke picked option C from the design deck):
  18 photos (`images/assembly/`) in a 4-column wall with two 2x2 leads, s24 and s25 (Callan Ottum's Nov 22 portraits,
  credited in the viewer through `data-by`). The last row, s26-s29, is Almost Famous Aug 29 2026 (Luke's own phone
  stills, all from behind; 2026-11-23). Phones (≤768 px) get 2 columns and only the 10 tiles without `.desk`; the
  viewer holds all 18. The DJ before Luke that night (black shirt, blond) stays off the site.
  The photos fly in from depth once (`ScrollTrigger.batch`) and land with no transform left; a tap opens the swipe
  viewer (arrows, Esc, focus trap, Lenis stopped while open). Markup order = reading order = viewer order. Keep a
  colour photo, not black-and-white, beside each lead. Add new photos as new file numbers, never by overwriting
  (images are cached immutable for a year). s03/s05/s07/s09 stay on disk: the hero collage uses s05 and s09.

Performance rules learned 2026-10-29 (hero was ~6 fps): no CSS `filter` on anything that animates
unless it sits in its own layer; no `mix-blend-mode` inside the 3D logo; no live SVG turbulence (bake it);
no `filter: blur` tweens on many cards (one backdrop veil instead); no permanent `will-change` on cards
that scale 3x. Measure with a rAF frame-time script before/after, not by eye.

Note the ids do not match the labels: Shows is `#events`, Sound is `#music`,
Book is `#contact`.

## Audit round (2026-12-29)

Five AI judges, a skeptic, fixes, then fresh judges. Its CSS is the "AUDIT 2026-12-29" block at the end of the main
stylesheet; it overrides the older rules above it.
- **First paint:** hero lines and buttons are static HTML in the same markup `renderTix` builds, so nothing jumps when
  `content.json` lands. Hero cuts load after the window load event and start only when every image has decoded.
- **Hero lines:** `.hn-l` = date and show; `.hn-s` = city, day, code on a smaller line. A show over several days names his
  own day through its `type` text ("Dec 31, 10–11:30 PM" becomes "Playing Dec 31"). Buttons: Get Tickets, Book a Set, Listen.
- **Phone hero:** the jelly logo's width follows the screen height so his face stays clear above it.
- **Pause button** (`#sb-pause`): stops the ticker, hero cuts, logo float and the artist loop (`html.still`, event
  `gc-still`, remembered in `gc-ticker-paused`). Live Sets loops keep running (Luke 2026-11-23: loops have no pause).
- **Phone bottom bar:** Get Tickets goes to `#events`. The bar hides in the hero, while Shows fills the screen, from Book
  down, and while the sound player is open. The player has a 44 px close button on phones.
- **Phone menu:** the page behind is `inert`; Esc closes it and focus returns to the menu button.
- **Hero after midnight:** the hero line and button drop a show at 4 AM Arizona time the day after it ends; Shows and Played
  still switch at noon. So on Jan 1 at 5 AM the hero reads Almost Famous, not Decadence.
- **Hidden things stay out of the Tab order:** the closed player and the off-screen phone bar are `visibility: hidden`;
  `#sc-ctrl` has `tabindex="-1"`. A flex or grid class beats `[hidden]`: give it its own `[hidden]` rule.
- **Desktop Shows reel:** Tab scrolls to the panel that holds the focused link. The pin and frame are `overflow: clip`; with
  `hidden` the browser scrolls inside them on focus and the panel goes blank.
- **Form:** per-field errors (`.f-err`, right under the field) with focus, autocomplete, 16 px inputs (Safari zooms below that), a plain line with the email
  when a send fails. Book order: text, credits row, form, contact links with Press Kit.
- **Artist loop:** no download until it is near the screen (`v.load()` first, then `preload='auto'`), none on 2G/3G or data
  saver. Phones use `artist-loop-m2.{webm,mp4}` (2.7 / 2.8 MB, re-encoded from the 6.5 MB `artist-loop-m.mp4`; a smaller
  encode smeared his face). Hero cuts download only while the hero is on screen.
- **Flyers:** the page uses the webp files; JSON-LD keeps the JPGs.
- **Show card photos** (`REEL_UP`, replaced 2026-12-29; Luke: "extremely low quality and all from the same night"): three shoots, one
  per card: Dec 26 Sunbar crowd, the balcony shoot, the Oct 25 studio shoot (`images/reel/up-*-{w,t}.webp`, w 2400x1350, t 1200x750).
  On phones the photo is a 16:10 band on top and the flyer overlaps its foot by 56 px, so his face stays clear.
- **Game question on phones** shows only near the top of the page (`play/invite.js`).

## Shop

`#shop` (`grlscry.com/#shop` works as an Instagram bio link) copies the layout of lowheads.com (Luke 2026-12-29: "its too wordy
and messy go copy lowheads"; that replaced an editorial version from the same day). A white wall of tee cut-outs with no words on
it; a tap opens one full-screen product view. Keep it that short: no headline, no intro, no selling copy. CSS: the
"STORE 2026-12-29" block.

- **Products** live in `content.json` `shop.products[]`: `sku, name, tag, blurb, price, shipping, ships_note, sizes, images` (cut-outs:
  the first is the big one on the wall, the second the small one), `image_labels, photos` (worn photos, product view only),
  `dims` ("S, length, chest, shoulder, sleeve" in inches), `sold_out, stripe_payment_links`. No sizes = one link under the key `one`.

| sku | Product | Price | Blank (Tapstitch, USA fulfilment) |
|---|---|---|---|
| `TEE` | Boxy Tee, XS-3XL | $35 + $6 | `RU0034` Classic Loose Boxy Tee |
| `BABY-GG` | Baby Tee, Good Girls, S-L | $35 + $6 | `RU0007` Baby Tee Seamless, 200 gsm |
| `BABY-BD` | Baby Tee, But Daddy, S-L | $35 + $6 | `RU0007` |
| `PILL` | Signed Morning-After Pill, no sizes | $15 + $5 | Camber levonorgestrel 1.5 mg, signed boxes 1:6 to 6:6 |

- **Wall** (`.sw`, pieces `.sw-i`): all first images, then all second images, placed by `:nth-child` slots (`--x --y --w` in percent,
  `--r` degrees), one set for desktop and one for phones. 7 or 8 pieces get `.more` (taller on phones; its fourth slot is sized for the pill box), over 8 get `.many` (a plain
  grid). The names are in the image alts.
- **Labels** (`tag`, `.sw-t`; Luke 2026-12-29: "Add a hover to show ones cropped and ones baby tee so people know what is what"):
  the boxy reads "Boxy" (he picked it over "Cropped" the same day: the baby tee is the shorter one), both baby tees "Baby tee". They show on hover and keyboard focus; touch screens have no hover, so there
  they always show under each tee.
- **Product view:** one `<dialog class="pdv" id="shop-<sku>">` each. Opening adds `#shop-<sku>` to the address, so Back closes it and
  the address can be shared. Lenis and the page scroll stop while it is open.
- **White section:** `#shop` sits above the `#bgc` canvas (`z-index: 1`), and `html.on-white` hides the scanlines, grain and dither
  while it is on screen; without either the white turns grey.
- **After changing a product or `shopView()` / `shopHtml()`:** `python3 tools/store_static.py` (rewrites the static store in
  `index.html` from `content.json`), then `python3 tools/csp_hashes.py`. `tools/audit_static.py` checks both. An admin save changes
  only `content.json`: the page shows it at once, the static copy catches up at the next run.
- **Checkout:** Stripe hosted, a **Payment Link per size** (`https://buy.stripe.com/...`, same tab), with
  `?client_reference_id=<sku>-<size>`. Each Stripe product is named with its size, so the size prints on the receipt. No Stripe
  script, no publishable key, no cart. **Never add a Stripe size dropdown.**
  The amount charged is set in Stripe; `price` and `shipping` in `content.json` are page text only.
- `tools/stripe_setup.py test|live` (re)creates products, prices, the shipping rate and links for skus `TEE` and `BABY-*`,
  using `STRIPE_{TEST,LIVE}_RESTRICTED_KEY` from the credentials file; in live mode it fills empty links in `content.json`.
  Stripe account "GRLSCRY": $6 flat shipping ("Made to order", 2-3 weeks), US addresses only, quantity 1-5. The same account
  holds Sleeper's *test-mode* "Trend Radar" product.
- **Fulfilment is manual.** Tapstitch has no public API; orders are typed in by hand. **Change `dims` if a blank changes.**
  Tapstitch allows 1-3 cm of variation.
- **Pictures** (`images/shop/`): `cut-*` are cut from the Tapstitch mockups (`~/Client-Sites/grls-cry/mockups/`) and Luke's boxy
  mockup PSD; the rest is the baby tee shoot by The Lonely Lenze (Good Girls back is cropped above the waistband).
- `sold_out: true` on a product swaps its button for "Sold out" and hides its sizes. A product with no link reads "Coming soon".
- **Signed pill** (`PILL`; Luke 12-29: "$15 + shipping", "actual pill"): no checkout link, so it reads "Coming soon". Stripe lists
  pharmaceuticals as a restricted business that needs its approval first (stripe.com/legal/restricted-businesses, read 12-29): make
  no Stripe product or link for it before Stripe says yes. The box is a generic, so never call it "Plan B" on the page. Luke 12-29:
  $5 shipping, all six left, bought on Amazon. When Stripe approves: one link, quantity 1, capped at six sales. Photo: his IMG_0770 (Oct 9 2026), cut from box 3:6.
- Store policies (shipping / refunds / terms / privacy / contact) are a collapsible block in the footer. Stripe expects these.

## Motion — the fragile part

GSAP 3.12 + ScrollTrigger and Lenis smooth scroll from `vendor/`, SoundCloud Widget API on the first play
(`startWidget()`). 62 ScrollTriggers (counted 2026-11-23). The page has heavy scroll cinematics and a sticky bottom
audio player.

**Inserting a section shifts every trigger below it.** When you add one:

- Call `ScrollTrigger.refresh()` once content and images have settled.
- Give every image an explicit `aspect-ratio` or `width`/`height` so the box is
  reserved before the file decodes. A late reflow silently breaks the triggers
  underneath.
- Keep motion inside the existing `if (!reduceMotion)` gate.
- Reveal-on-scroll uses `class="r"` plus `d1`–`d5` for stagger.

After any structural change, load the page and check: the hero 3D logo (intro,
tilt, scroll exit of the 4 `.lp` pieces), Artist parallax (`.art-bg`), the Shows table, and the sticky player.
A diff cannot tell you these still work.

## Local development

```sh
python3 -m http.server 8899     # then open http://localhost:8899/
```

Static serving is enough for everything except the two serverless functions —
the booking form and admin publishing will fail locally, which is expected.

## Gotchas

- Large image pushes need `git config http.postBuffer 524288000` (already set).
- Stale `.git/index.lock` is common: `rm -f .git/index.lock` and retry.
- **Upcoming as of 2026-12-29:** Decadence Arizona (Dec 30-31; his set is Dec 31, 10-11:30 PM, Quiet Quarters Silent
  Disco Channel 2; on the site since 12-29), **AF Afters at Almost Famous, Fri Jan 1 2027** (b2b Clos Call, 9-10 AM,
  doors 6 AM, 7419 E Indian Plaza; both flyers from Luke 12-29; no ticket page found, so the button is Directions; cover
  and age limit not known, so the site says neither), New Year Recovery, Sat Jan 2, The Drop PHX (`hero:false`).
- **Dec 26 Sunbar is `past`** since 12-29. Its set time is left off: the site said 10:15-11:30 PM and Luke's Day 77 reel
  said 10:00-11:15.
- **When a show is played:** set `past`, drop its row from `c-events-tbody`, drop its MusicEvent, add a row to the static
  `c-past-tbody`, add the lineup to the ticker.
- **`flyer2`** (2026-12-29): an event can carry a second flyer (admin: "Second Flyer"); the Shows card puts the two side
  by side at one height.
- **Phone Shows cards** (`.reel.stack`, ≤768 px, 2026-12-29): each show is a card as tall as its content, so flyers get
  the full width. The cards scroll one after another. Do not stack them (sticky): the next card then covers the Tickets
  button after about 100 px of scroll, against 480 to 680 px now. Desktop keeps the pinned reel.
- **Links** also carries "Sun Run Club" (sunbar-run.vercel.app) after the Voyage Phoenix row, added 2026-11-25.
- Event data is duplicated in four places: the JSON-LD block in `<head>`, the hardcoded Shows table, the static hero
  (`#hero-next` lines and the `#hero-cta` link) and `content.json`. Keep all four in sync (`tools/audit_static.py` checks
  the hero lines). Never emit a
  past event as upcoming: the JSON-LD block holds upcoming shows only (drop a show from it once it is played).
- **Shows turn past by date (`autoPast`, since 2026-11-13):** the page treats a non-`past` event as played from
  noon Arizona time the day after its date (late sets stay upcoming through their night), drops its ticket link,
  and puts it first in Played. A year-less date means its first occurrence at most 60 days gone, so "Jan 9" listed
  in November stays upcoming. This only fixes what visitors see: still set `past` in `content.json` (admin) and drop
  the show from the JSON-LD and the hardcoded Shows table and tickets strip at the next deploy.
  Years (fixed 2026-12-03): `evDate`/`evYear` give each event its own year (upcoming = first occurrence at most
  60 days gone; played = latest occurrence not in the future). The hero weekday, reel label, Played photo row and
  the "N sets in YEAR" row use it, so "Jan 2" listed in December reads "SAT JAN 2 · 2027", and the proof row names
  whichever of this year and last has more sets. A run of days ("Dec 30–31") is allowed: no weekday, and it
  turns past at noon AZ the day after its last day. Test with fixed clocks before changing either function.
- Audit tools: `python3 tools/audit_shoot.py <tag>` shoots the page (desk + phone) into `tools/audit-out/<tag>/`
  with metrics; `python3 tools/audit_static.py` checks the static files (JSON-LD, robots, links) and exits 0 when clean.
- Crate player tracks live in two places: `content.json` `tracks` (what the admin panel edits; the page applies it
  through `window.crateSetTracks`) and the built-in `TRACKS` array in the player script (fallback until the fetch
  lands). Keep them identical. Order = the new single "In My Soul" pinned at 01 (2026-11-20), then the three
  uploads from Nov 2026 pinned at 02-04 (Break it Baby remix, LP's Up All Night Radio #1, the KUSS x Ely Oak mashup;
  added 2026-11-25, pinned so phones show them: the phone list shows only the first five), then SoundCloud plays,
  most first, as of 2026-11-10 (30 public uploads; the list scrolls inside the player, `data-lenis-prevent`).
  The static `#cs-n` label ("TRACK 01 / 30") holds the count by hand: change it with the list.
- Links (2026-11-25): the band is the newest YouTube film, "Market Price b3b" (`images/links/market-price-1122.webp`,
  a frame at 57:12 of the film). `renderLinks` makes `links[0]` the band and the rest rows, so a new film goes
  first and the old one drops to a row. The static `#c-links` block in `index.html` must match `content.json`.
  The Nightshift Nov 21 show row links the same film ("Watch Set").
- Under the crate, `.sp-now` holds a Spotify track embed for In My Soul (compact 152 px, `frame-src https://open.spotify.com`
  set in `tools/csp_hashes.py`). `/inmysoul` still redirects to DistroKid HyperFollow (`vercel.json`).
- **Hero names up to two upcoming shows** (2026-11-20, Luke: two sets on Nov 21), one `.hn-l` line each:
  weekday date · venue · location · `note`. The sage button goes to the first named show that sells tickets
  (`link_text` empty or "Tickets" → "Get Tickets"); if neither does, to the first named show's own link with its
  `link_text` as the label; no links → Book a Set.
- A free show uses `link` = a map URL, `link_text` = "Free · Map" and `note` = "Free" (the hero shows the note).
  Keep `link_text` short: the tickets strip squeezes the show line on phones when the button is long.
- Shows reel under reduced motion (`.reel.static`): panels flow one under another (fixed 2026-11-20; before, two
  upcoming shows sat on top of each other and only the last showed). Refresh counts with
  `yt-dlp -J --skip-download https://soundcloud.com/grlscry/tracks` (`view_count` per entry).
- CSP is strict (in `vercel.json`, written by `tools/csp_hashes.py`). Any new third-party origin must be added
  to that script or it is silently blocked. **Inline scripts run only by hash (since 2026-11-12):** after ANY edit
  to a `<script>` block in `index.html`, run `python3 tools/csp_hashes.py` and commit `vercel.json`, or browsers
  block the site's JavaScript. No inline handlers (`onclick="…"`) on the public page: use `addEventListener`.
  Run `python3 tools/csp_hashes.py --check` before every push. On 2026-11-23, 46055e9 changed the CMS loader without
  it, and live blocked that script until the next push. The page still showed its static copy, so nothing looked wrong.
  `tools/audit_static.py` checks both, and a local pre-push hook (`.git/hooks/pre-push`, not in the repo) stops a
  push when it fails. The admin panel has its own policy that still allows inline scripts. To test a change under
  the real headers: `python3 tools/serve_csp.py` (port 8896); plain `http.server` sends no CSP.
- Rate limits (`api/_rate.js`, in memory per warm instance, a brake not a wall): booking form 5 sends per 10 min
  per address and 40 an hour in total; admin login refuses an address for 15 min after 8 wrong passwords.
  `node tools/rate_test.js "$PWD"` tests them with mail stubbed. A hard limit needs a Vercel Firewall rule.
- `.r` elements start at `opacity: 0` and are revealed by GSAP. Under
  `prefers-reduced-motion` that JS is skipped, so a CSS rule forces them visible.
  Don't remove it — without it, reduced-motion users see empty sections.

## /play: "Run to Sunbar" game (rebuilt and published 2026-12-29)

One-thumb auto-runner on a canvas, every sprite and sound made in code. Luke's rulings: auto-run with tap to jump; a fangirl stops
you for a selfie and costs clock time (no lives); full-colour 16-bit look; outfits from his photos. 12-29: scoreboard + Decadence
level; **every idea that isn't his needs a viral video beside it or it changes** (list, videos and what was dropped:
`~/Client-Sites/grls-cry/GAME-DECISIONS-1229.md`). Dropped on that rule, so don't add back: close-call
bonus, clean-level bonus, confetti, "TAP TO JUMP" signs in the world, muffled music, time pickups.

| File | Holds |
|---|---|
| `play/sim.js` | The rules: levels (`PLAN`), jump, clock, points. No drawing. The page and the server both run it. Only `+ - * /` and `Math.sqrt`, so every browser gets the same score. |
| `play/game.js` | Drawing, sound, menus, input (touch, mouse, keys, gamepad). |
| `play/index.html` | Menus as real buttons and text. No inline script (CSP). |
| `api/scores.js`, `api/_store.js` | The scoreboard. The browser sends its button presses, the server replays them through `sim.js` and scores the run itself; a score sent by the browser is ignored. |
| `tools/play_dev.js` | Local server with real headers and an in-memory board: `node tools/play_dev.js`, then `http://127.0.0.1:8898/play/`. |
| `tools/scores_test.js` | Scoreboard tests. |
| `tools/play_font.py` | Rebuilds `play/pixel.woff2` after a letter in `GLY` changes. |

- **Levels:** 1 warm-up, 2 birds (stay down for low ones, short hop under high ones), 3 the queue outside Sunbar, 4 Decadence (desert,
  sunset to night, ledges two high). One 2:30 clock (`CLOCK`) for all four. Raise `VERSION` in `sim.js` when a published rule changes: the
  server refuses runs from another version, and the version is in the board's key, so the scoreboard starts again empty.
- **Streak:** ten USBs in a row raise the multiplier, up to ×4; a USB that goes past, a selfie or a bird resets it. **Edge warning:** a "!" blinks at the
  right edge before a bird or a running fan comes on screen (`WARN` in `game.js`). **Tall phones:** `tall()` scales the sun, mountains and dunes.
- **Countdown:** 3, 2, 1 (`COUNT`, 1.8 s) after Keep running; taps are ignored until it ends (Luke 12-29: yes, though no viral video shows it).
- **Storage:** `api/_store.js` uses Upstash REST when its two env vars exist, else the board reads "offline" and the game still works.
  Key prefix `gcplay:`. The database is Luke's free Upstash one, `getting-head-on-a-trip`, linked to `grlscry-site` for Production only
  (12-29, his yes), so previews read "offline". His other apps share it: never flush it.
- **Checks:** `?lvl=4` starts at a level, `?end=win|nousb|lose` jumps to an ending, `?sheet=1` draws every sprite. Runs from these, or
  with `?ts=`, can't be posted.
- Music (Luke, 2026-11-24: "make a 16-bit version of EcstacyV8 ... and use it as the game's audio"): `play/run-loop.mp3`,
  a 48-bar chiptune loop made from the V8 set's own MIDI by `~/Track-Formula/chip16.py` (no vocal in it). One 16-bar
  block per level (`AU.pos` in `go()`); level 4 shares level 3's block. The file has 0.25 s of wrap-around on each side and the loop points sit
  inside it, so the MP3 decoder's padding cannot open a gap. Luke cleared the loop to go public with the game on 2026-11-24
  ("ship it", after being told Ecstacy is unreleased and the parts are the TPS pack's MIDI), so `run-loop.mp3` is in git.
  That covers this loop only: the full track, its analysis and graphic stay local (`~/Track-Formula/CLAUDE.md`).
  Without the file the game runs with sound effects only.
- The site serves `/play` with no trailing slash (`cleanUrls`, `trailingSlash: false`), so the page's script and the
  loop are fetched by absolute path (`/play/game.js`, `/play/run-loop.mp3`). A relative path 404s on live.
- Live at grlscry.com/play since 2026-11-24 (main 83e55c4). Luke signed off the phone test the same day ("it worked on
  phone from the browser").
- Home page links to the game (2026-11-24): the word "Game" in the footer's Navigate list (live). Luke turned down a
  row in the Watch / Listen / Book list ("so intrusive and throws off the whole website"): do not put the game there.
- Invite (Luke's idea, 2026-11-24): `play/invite.js` + `play/invite.png`, loaded by `index.html`. Luke's spec: he runs
  on 3 s in, a speech bubble asks to play, and he runs off again if there is no answer ("after 5 seconds ... or whatever
  a proper timer would be": set to 8 s, paused while the pointer is on him). He runs along the header and stops beside
  the logo with his feet on the ticker line; a bottom corner covered the hero's Book a Set button at both widths. He
  rides away with the header on scroll-down and leaves when the menu opens. He shows on every load of the home page
  (Luke, 2026-11-25: "Every page open"; the once-per-session and 30-days-after-Play memory was mine and hid him on
  Luke's own phone). Only the X keeps him away, for 24 hours (Luke, 2026-11-25: "make the rule 24 hours"; localStorage `gc-invite-x`, a
  stored value more than a day ahead is an old 30-day one and is ignored). `/?invite=1` ignores that
  memory; `/?invite=stay` also holds him on screen. Sprite sheet = the game's own frames (`window.__gc.DUDE[FINAL]`) with a 1 px cream outline.
- The run kit is drawn from his running photos (12-29). The page is indexable and has a link-preview card
  (`play/card.png`, the title art from `/play?card=1`).

- Push `main` on its own. On 2026-11-24 `git push origin game game:main` sent one commit to two branches at once and
  Vercel built only the preview, so live stayed stale until `vercel promote <preview url> --yes` (run from the main
  checkout, where `.vercel/` is linked). Check the live file after every push, not just the push output.

## Do not push without asking.
