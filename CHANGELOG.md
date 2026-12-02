# Changelog

Newest first. Grace facing notes live in `site/content/FOR-GRACE.md`.


## Client emails use the website's address, December 2026

- `fix: confirmation email`: the line "reach me at ..." and the Reply button in the email clients get now use the website's address (Site Settings' Email, falling back to inquiries@gracemaealterations.com, which forwards to Grace), never the private inbox requests are delivered to.

## Thank-you wording, December 2026

- `fix: contact thank-you`: says the message "has been sent" rather than "received", and no longer repeats "I read every message myself and reply as soon as I can", which already shows underneath from Site Settings. The live wording is the Contact Page's "Success State: Message (normal booking)" in the Studio.

## Next.js 16, React 19 and Sanity 6, December 2026

- `chore: major upgrades`: next 14.2.35 to 16.4.6, react and react-dom 18 to 19.3.1, sanity and @sanity/vision 3.99 to 6.26, next-sanity 9 to 13.5, @sanity/visual-editing 2 to 6.2, @sanity/client 7 to 8.17, @sanity/ui 2 to 4, @portabletext/react 3 to 8, @sanity/image-url 1 to 2, eslint 8 to 9 and eslint-config-next 14 to 16. The lockfile was regenerated (npm could not move the old Sanity 3 tree). An `overrides` entry keeps next-sanity on the same @sanity/client as everything else, which its peer range (^8.11) allows.
- Code changes, following the official guides and codemods:
  - Next 15 and 16 (`next-async-request-api`, `middleware-to-proxy`, `next-lint-to-eslint-cli`): `params` and `draftMode()` are awaited; the guide share card awaits its params (read the old way, every guide got the same "Guides" card); `src/middleware.ts` is now `src/proxy.ts` (it now runs on Node.js); `next lint` is gone, so linting is `npm run lint` (ESLint 9 flat config in `eslint.config.mjs`) and CI runs that. Builds use Turbopack.
  - next-sanity 11: `VisualEditing` comes from `next-sanity/visual-editing`.
  - Sanity: `structureTool` from `sanity/structure` replaces `deskTool`; @sanity/ui 4 renamed `space` to `gap`; @sanity/image-url 2 uses the named `createImageUrlBuilder`.
  - React 19 types: `useRef(null)` is `RefObject<T | null>`.
- New lint rules from eslint-plugin-react-hooks 7 (written for the React Compiler, which this site doesn't use) flag 24 spots in 12 components (setting state in an effect, reading refs during render). They work as they are, so the rules warn instead of failing CI for now.
- `npm audit`: 31 (2 critical, 13 high) to 23 (no critical, 12 high). Next and React have none left; all 23 are inside Sanity's command line tools (oclif, tar, ws, js-yaml), which the site and the embedded Studio don't serve.
- Checked by hand on a local production build against live Sanity: draft mode shows the same words as the public site with no hidden edit characters in titles, meta tags or structured data; every photo carries its edit link only in draft mode (none of that code reaches visitors); the Studio signs in, Start here and its Still to fill in list load, and Edit on the page connects, lists the page's documents and opens a field from a click on words or an uncovered photo. Portfolio grid photos sit under the "View" layer and don't open from a click, the same as before the upgrade; FOR-GRACE and Start here now say to pick those from the list.
- Speed: React 19 and Next 16's router add about 35 KB (compressed) of JavaScript to every page (for example services 165 to 200 KB at load); nothing Sanity related was added, and the extra 38 KB file in the page is the old-browser polyfill that modern phones skip. Lighthouse mobile, `main` and this branch built and served side by side on the same machine (median of 3): home 87 to 88, services 91 to 87, portfolio 90 to 89, the timing guide 95 to 97, contact 94 to 95; accessibility and SEO 100 on both, no layout shift. Webpack (`next build --webpack`) can't build the site on React 19, so Turbopack it is.
- `test:` each guide's share card is checked to be its own (fails with the old params read); the favicon check accepts Next 16's cache-busting query; the "script fails to load" check finds the contact page's scripts by comparing pages, since Turbopack's file names are hashes; `unit/sanity-image.test.mts` covers photo addresses.

## Dependency updates, December 2026

- `chore: patch and minor updates` within the existing version ranges (`npm update` and `npm audit fix`, no `--force`): @sanity/client 7.28.0, groq-js 1.30.3, resend 6.41.0, styled-components 6.7.0, sharp 0.35.6, postcss 8.5.34, @playwright/test 1.65.2, @axe-core/playwright 4.14.1, and type packages. `npm audit` goes from 57 advisories (4 critical, 23 high) to 31 (2 critical, 13 high).
- What's left needs major upgrades, so it isn't done here:
  - next 14 (2 critical, several high): the critical ones are remote code execution in Next's image optimizer (switched off on this site: /_next/image is a 404) and on Windows servers (not Vercel). The ones that do apply are denial of service and cache issues in App Router server components, fixed only in Next 16. No Server Actions, rewrites or i18n are used, which rules out several more.
  - sanity 3 (decompress, tar, zod, @sanity/cli tooling): these sit in the Studio's command line tools (export, codegen, the deploy runtime), not in anything the site or the embedded Studio serves.
  - eslint-config-next 14 (glob, minimatch): development only.

## Still to fill in, December 2026

- `feat: "Still to fill in" on Start here`: the Studio's Start here page opens with a short, live list of optional things that are still empty, each linking straight to its field: the services page header photo, the About page's second photo (or a sharper one when it's under 1200 pixels wide; today's is 896), Instagram row photos, "Where fittings happen" photos, "Gowns I've worked on", and the Google Business Profile and review links. It reads published content and refreshes whenever one of those documents is published, so each item disappears once it's filled in.
- `test: unit/still-to-fill.test.mts` runs the real query on the fixtures (every item points at a real field), checks each rule on its own, the 1200 pixel rule, an empty list once all is filled in, and no em dashes.

## Lighter pages and search checks, December 2026

- `perf: about 60 KB less JavaScript on every page`: importing next-sanity's main entry (the click-to-edit overlay in the root layout, and `createDataAttribute` in `editAttributes.ts`) made Next ship Sanity's live-preview code to every visitor, though only the Studio's "Edit on the page" uses it. The overlay and preview note now load through `DraftTools` only in draft mode, and `createDataAttribute` comes from `@sanity/visual-editing/create-data-attribute` (now a direct dependency at the version already installed). First load JS: home 202 to 141 kB, services 196 to 134 kB, portfolio 195 to 134 kB, contact 199 to 137 kB. Lighthouse (mobile, live site) before: home 74, services 72, portfolio 78, the timing guide 89, contact 94; accessibility, best practices and SEO 100, no layout shift.
- `perf: service card photos` on the home page ask for a third of the screen from tablet width up, where they already sit three across, instead of the full width.
- `seo: guides' structured data has an image` (each guide's share card), which Google recommends for articles.
- `seo: guessed addresses redirect`: /contact-us, /contactus, /contact_us and /get-in-touch go to /contact, and /sitemap_index.xml and /sitemap-index.xml to /sitemap.xml (all seen as 404s in the request logs).
- Checked on the live site, no changes needed: every page has its own title (36 to 60 characters) and description, a self canonical and one h1; no broken internal links; no images without alt text; robots.txt and both sitemaps are right; the JSON-LD parses and validates. The "What to bring" guide's description is short (62 characters); it comes from that guide's summary in the Studio.
- Production errors: no runtime errors in the 7 days the Vercel connector can see (the Hobby plan keeps no older runtime logs) and no 5xx responses in the last 12 hours of requests; the 404s are bots probing for WordPress and config files.
- `test: speed-seo.spec.ts` fails if a visitor's page downloads any Sanity preview code, and checks the redirects, the guides' Article and breadcrumb data, and that every page has its own title and description, one h1, alt text on every image and no broken internal links.

## Accessibility on every page, December 2026

- `test: axe on every route`: `tests/a11y.spec.ts` now scans all 16 routes (every guide, both landing pages, policies when published, a care page and its printable card, and the 404) plus the states a page load never shows: the open mobile menu, each contact form branch, the open portfolio lightbox and the scrolled header, at phone and desktop widths. Serious and critical issues fail the run.
- `fix: bustle slider labels`: "Ceremony" and "Reception" under the bustle slider were 9.6px at 60% charcoal and failed contrast; they are 11px at 75%, on one line even on a phone (guides and care pages).
- `fix: the 404's big number` is drawn as decoration like the step numerals, so it no longer fails contrast and screen readers go straight to "This page has come undone."

## Guides, landing, policies and care pages, December 2026

- `fix: the bustle guide no longer scrolls sideways on phones`: the style chips scroll in their own row, but their hidden radio buttons escaped it and made the page 451px wide on a 390px phone (and the same on care pages with a bustle).
- `fix: one left edge`: on computers the text under the hero started 48px left of the heading on the guides index, every guide, the policies page and both landing pages. Body and hero now share a box.
- `fix: care pages read naturally`: "Caring for your Wedding gown" is now "Caring for your wedding gown" when the garment is typed with a capital (words in capitals, like "LBD", stay).
- `change: footer`: the last column is always "Elsewhere" (Instagram and, once set, the Google review link). Once the policies page is live, its link goes in the bottom row with the other pages instead of heading a column with Instagram under it. The Studio's "Last column: heading (policies published)" box is gone.
- `change: readable small labels`: eyebrow labels (like "Guides", "Good to know", "Care notes") are 12px everywhere instead of 11px on phones, and the hem and bustle explorers' captions and the Back/Side switch are 12px instead of 10.4px.
- `chore`: the dark header's leftover code is gone from the Navbar (it has been the light header for good), and `font-light` is off the big decorative numerals (Gelasio's lightest weight is the regular one).
- `test`: the fixtures carry one made-up care card (no client name, test notes, borrowed portfolio photos), added by `export-sanity-fixtures.mjs` so it survives re-exports. `tests/pages.spec.ts` checks no page is wider than a phone, hero and body share a left edge, labels are at least 12px, the care page, the footer column and the light header. The "tall element reveals" test re-adds its element if the page drops it under load, which made it flaky.
- Reviewed at 390px and 1440px with no other changes needed: the mobile menu, the 404, the fitting bag checklist and the timing guide's calculator.

## Edit on the page safety check, December 2026

- `fix: page titles in Edit on the page`: draft mode puts invisible edit links (stega) in every Sanity string, and the title tidy-up could no longer see the "| Grace Mae" ending, so previews showed titles like "Wedding Dress Alteration Guides | Grace Mae | Pittsburgh | Grace Mae". Titles, descriptions, Open Graph and Twitter tags and all structured data are now cleaned with `stegaClean` (`brandTitle`, `pageMetadata`, `shortDescription`, `jsonLdHtml`, the root layout and care pages).
- `fix: emails sent while previewing`: the contact form and photo check read Studio wording on the server, and with the draft cookie that wording carried the edit links into the client's and Grace's emails. Both routes clean it now.
- Checked every page in draft mode against normal mode with real Sanity: visible text, links, ids, form values, the gold box and waitlist buttons, the bridal party waitlist, testimonial sources, portfolio filters, service anchors and the at-a-glance strip, the bustle and hem explorers, the fitting dates calculator (four dates), the fitting bag and the contact form branches and dropdowns all match. Care pages have no live cards to compare; their compared fields (code, bustle style and train) were already excluded.
- `test: unit/stega-filter.test.mts` checks the filter keeps edit links off every compared field (on its own, in lists and nested), leaves the rest to Sanity's defaults, and that titles, meta tags and JSON-LD come out clean.
- `content`: Custom & Repairs no longer lists "Bridesmaid dress alterations" or "Mother-of-the-bride and special occasion alterations" (changed in Sanity), now that bridal party work is on the waitlist.

## Google review links, December 2026

- `feat: "Read reviews on Google" and "Leave a review"` under the testimonials on the home page. The first opens the Google Business Profile link in Site Settings, the second the Google review link; each appears only once its link is filled in, so nothing shows today. Both wordings are in Site-wide words (home page group).
- Links only: no star ratings, review markup or quoted reviews (Google shows no stars for a business's own reviews anyway).
- `test`: `unit/review-links.test.mts` covers each link on its own, both, neither and no rating markup; `tests/reviews.spec.ts` checks the home page follows Site Settings and no page's structured data has ratings or reviews.

## A calmer "What to expect", December 2026

- `change: no thread across the steps`: on computers, the sewn thread that wandered across the six steps as you scrolled read as a stray line through the headings at rest, so it is gone. The grid keeps its big numerals and hover, and each row's headings now line up (the "Bridal" note used to push one down).
- `change: a still timeline on phones`: one running stitch with a gold knot at every step, no needle and nothing moving with the scroll.
- `perf: lighter home page`: the section is about 140 lines instead of 540, has no scroll handler or SVG filters, and no longer needs its own script chunk.
- `test: process.spec.ts` checks there is no drawing, six steps in one list, level headings on computers, and a still stitch through every knot on phones.

## One availability message, December 2026

- `content: the gold box says what Grace is taking on`: Site Settings' "The gold box on the home page" now reads "I'm home with our new baby, so for now I'm taking everyday tailoring and small repairs only. Bridal fittings reopen in early 2027, and the waitlist is open now." It fills the home gold box and the contact page banner, replacing the two lanes ("Tailoring & repairs: booking now") that promised more than small repairs.
- `feat: bridal party can be waitlisted`: "Bridal party" is a new choice under Services on waitlist, and it is ticked. While it is, the services page's bridal party block says party alterations reopen with bridal and its button joins the waitlist, the contact form's bridal party choice and heading say waitlist and the request is sent as one, the bridal party page's sticky button is the waitlist, and Grace's email labels it "(waitlist)". Five new wordings in the Studio (Site-wide words and Contact form & emails) are used only then. Before, the services page said bridal party work was "Open now".
- `fix: availability scripts`: `availability:limited` waitlists bridal party as well, and `availability:open` empties the gold box so it no longer talks about the break once everything reopens.
- Checked against the gold box: footer line, sticky buttons, the end-of-page banner, services notes and the FAQ answers already agree, so they are unchanged.
- `chore: tsconfig skips archive/`: the local, git-ignored archive folder broke `next build` with a type error from its old copy of the code.
- `test: availability.spec.ts` checks the gold box and contact banner match Site Settings, nothing says "booking now" or that bridal party is open, the party block, form, request and sticky button all go to the waitlist, and tailoring stays open. The fixtures carry the new settings.

## Click a photo to change it, December 2026

- `feat: photos are clickable in Edit on the page`: hovering any Sanity photo there outlines it, and clicking opens its image field (portfolio photos, every page's hero and portraits, service cards, "Where fittings happen", guides, case studies, the before and after slider and the Instagram row). Each image query now returns the image's document `_id` and `_type` and its field path (photos in a list by `_key`), and `src/lib/editAttributes.ts` turns that into a `data-sanity` attribute (next-sanity's `createDataAttribute`) only in draft mode. Everyone else gets the data stripped before it reaches the page, so visitors' pages are unchanged.
- Needs `SANITY_API_READ_TOKEN` in Vercel, like the rest of Edit on the page.
- `test`: `unit/edit-attributes.test.mts` runs the real queries on the fixtures and checks each image's document, type and path, the draft-mode attribute and that visitors get none of it; `tests/click-to-edit.spec.ts` checks the five main pages carry no `data-sanity` or edit data.

## Portfolio on phones, December 2026

- `change: two photos a row on phones`: /portfolio showed one photo per row below 640px, about 15,000px of scrolling; it is now two columns (about 7,200px). Tablets and computers keep their layout (two columns, then three).
- `fix: phone captions are readable`: at half the screen width, words laid over a photo covered most of it, so on phones the label and caption sit under each photo in dark text instead (15px and 13px). The "Case study" link stays on its photo.
- `test: portfolio.spec.ts` checks two columns and the page height on phones, the captions' place, size and colour, filters and the lightbox on a tap, and three columns on desktop.

## Gelasio headings, December 2026

- `change: headings are Gelasio`: Newsreader read as slightly off for the atelier, so headings now use Gelasio, drawn to Georgia's shapes and widths (Georgia was the heading font until September). It looks the same on every phone and computer, unlike Georgia itself, and Georgia is a near-exact stand-in while it loads. Body copy stays Figtree. Both are self-hosted from `src/fonts`; nothing is fetched from a font service. Chosen from ten pairings tried on the live pages.
- `test: brand.spec.ts` checks the heading and body faces by name and that both actually load from the site.

## Smoother tools, December 2026

- `feat: write the gold box yourself`: Site Settings opens on a new first tab, "What you're taking on", with "The gold box on the home page" (any wording, shown exactly as written, and also in the banner at the top of the contact page) and "Hide the gold box". Leave it empty and the box is written from the switches as before. Site Settings' other fields are sorted into tabs (Business details, Home page extras, Search & sharing) with plainer names, and Start here explains the gold box and taking a break.
- `fix: the bustle explorer no longer feels clunky`:
  - The drawing and its controls sit side by side on computers, so picking a style no longer means scrolling away from the drawing to watch it change. On phones the controls sit right under the drawing: the bustle button and slider first, the styles in one row that scrolls sideways, and the three train lengths in even columns.
  - Nothing snaps back any more. A new style lets the current one down, swaps while the train is on the floor (where every style looks the same), then bustles the new one. A new train length grows or shrinks the train in place before it lifts again. Bustling takes about 2 seconds instead of 3, letting down about 1.
  - The button names where the train is headed, so pressing it halfway turns the train round instead of offering the same thing twice. The slider shows Ceremony and Reception at its two ends.
  - The step caption sits under the drawing instead of over it, so a cathedral train is never hidden, and it holds its height so the page doesn't jump as the words change.
  - Phones: Back and Side pan across one drawing instead of cutting, the switch moved to the empty top right corner (it used to sit on the dress form's head), the second gold button on the drawing is gone, and picking something below brings the drawing back into view if it had scrolled under the header.
  - The notes and choices no longer redraw on every frame of the animation, only the drawing does.
- `fix: before and after slider`: scrolling the page past it on a phone no longer drags the handle to wherever the finger landed. A finger moves it once it's clearly going sideways; a tap, click or arrow key glides it there.
- `fix: testimonials`: the box is as tall as the longest quote, so changing quotes never moves the page, and the old quote slides out while the new one slides in (about twice as quick).
- `fix: portfolio lightbox`: shows the whole photo at its own shape (portrait gowns were cropped to a landscape box), swipes sideways to the next photo and down to close on phones, and slides in from the side you're heading.
- `fix: contact form`: switching between Tailoring, Bridal and Bridal party changes the form in place instead of briefly stacking two forms, and choosing a card only scrolls when the form would otherwise start low on the screen.
- `fix: FAQ`: answers slide shut the way they slide open, instead of snapping closed.
- `fix: trouser hem explorer`: on phones the choices sit in even columns, so "Full break" no longer wraps onto a line of its own.
- `test: smooth.spec.ts` covers the bustle sequence, the phone scroll-back, the slider ignoring vertical scrolls, and the testimonial height.

## Ready when Grace is, September 2026

- `feat: "Gowns I've worked on"`: a designers and brands list on each Service, shown under that service once filled in.
- `feat: "Where fittings happen"` on the About page: photos of the room and short details (where, parking, guests, kids and pets), hidden until there is at least one photo or detail.
- `feat: "Needed by" on tailoring requests`, shown in Grace's email as Needed By.
- `seo: image sitemap` at /image-sitemap.xml, listed in robots.txt, so Google Images can find the portfolio.

## Bustle helper on care cards, September 2026

- `feat: "How to bustle your dress" on care pages`: a care card can hold the gown's bustle style, train length, number of points, step-by-step notes and a short video. The care page then shows the bustle drawing locked to that style (with that many points), the steps and the video, and the printed card adds "Scan it for how to bustle your dress, too." All of its wording is in Contact form & emails.

## Lighter pages, guide share cards and tool insight, September 2026

- `perf: animation library loads only what the site uses` (LazyMotion + domAnimation): about 25 KB less JavaScript on the home, services, portfolio, about and contact pages (home 165 kB to 140 kB first load).
- `feat: every guide shares with its own card`, and the share cards now use Gelasio (a close cousin of the site's Georgia) and a plain sans instead of Cormorant and Jost.
- `feat: see which tools get used`: Vercel Analytics events for the bustle and hem explorers (which style or break), the Your dates calculator (what kind of date, and calendar downloads), a fully packed fitting bag, and the photo check.

## Every word editable in the Studio, September 2026

- `feat: words around the site`: three new Studio documents, Site-wide words (131 fields), Contact form & emails (171) and Guides & tools (133), hold the wording that used to be written into the code: buttons and labels, header, footer and sticky buttons, the home, services, portfolio, about, landing, policies and 404 pages, the contact form, photo check, confirmation emails and care pages, and the guides' tools (Your dates, fitting bag, bustle and trouser hem explorers, calendar file). Each field starts with the original wording, shows it underneath, and falls back to it when left empty. The Studio schema, the site's fallbacks and the seed script all come from one spec per area (`src/lib/text/specs`), so they can't drift apart; `tests/wording.spec.ts` checks the specs.
- `feat: the trouser hem guide is a Studio guide`, and each service picks its own "Helpful guides".
- `feat: Studio helpers`: a Start here page, "Open preview" going to the page each document appears on, and warnings (never blocking) for em dashes and missing {placeholders}.
- `feat: instant updates`: `/api/revalidate` refreshes the site the moment something is published, once a signed Sanity webhook and `SANITY_REVALIDATE_SECRET` are set up.
- Run `npm run content:text` once to fill the new documents with today's wording (and create the trouser hem guide). It never overwrites anything already changed.

## Guides, honest dates and prices, September 2026

- `feat: "Your dates" calculator` on the timing guide: enter a wedding date and see when each fitting falls, with an honest one-line read (good timing, plenty of time, due now, under eight weeks, or before bridal reopens) and an "Add these to my calendar" file. The date stays on that device.
- `feat: date-aware bridal form`: the contact form gives the same honest note as soon as a bride enters her date. If it is under eight weeks away or before bridal reopens, the button says "Ask about my date" and her confirmation email says Grace will tell her honestly whether she can fit it in, with a referral if not, instead of "you're on my waitlist".
- `feat: trouser hem guide` at /guides/trouser-hem-length: a drawing of no, quarter, half and full break over a dress shoe, sneaker or heel, slim, straight or wide leg, and a slanted hem, with notes in Grace's voice.
- `change: guides live on the Guides page`: the bustle explorer moved off the services page to the bustle guide, and each service lists its guides underneath (bridal: timing, bustles, what to bring; tailoring: trouser hems).
- `change: prices at current rates`: bridal $300 to $900+ (2026 US brides typically pay $300 to $800, more for full or complex work), tailoring $25 to $175, home page "from $25". Live in Sanity once `npm run copy:fixes` runs, along with the copy polish below.
- `fix: second audit`:
  - Text can no longer stay invisible if scripts fail: the fade-in only arms once it's running, after showing what's already on screen (this also stops holding back the portfolio's first image).
  - A Sanity outage no longer caches placeholder boxes: reads retry, then fail so the last good page stays up; friendly error pages added.
  - Unknown root paths are proper 404s. Unpublished-page 404s no longer render blank without JavaScript.
  - The stitch timeline measures its path in small idle slices and skips phones, removing the home page's slowest task. Hero parallax stays still for reduced motion.
  - Phones: the sticky button matches the page (the waitlist on bridal pages, with tailoring as a quiet link; a party request on the bridal party page), focus is never hidden under the sticky bars, and the bar steps aside on very short screens. Desktop shows one floating button instead of two stacked over the text.
  - Contact form: links like "Send a bridal party request" land on the form, photos can be removed on phones, the photo button shows keyboard focus, name and email are marked required with length limits, placeholders are darker.
  - High-contrast mode shows which option is chosen; hover colors pass contrast; portfolio filters are proper toggle buttons with a spoken count; the testimonial carousel announces changes.
  - Guides print cleanly, the site has a web app manifest and theme color, the About portrait keeps her face in frame, the availability pill no longer wraps awkwardly, and "All work" in the portfolio leads with bridal.
- `copy`: "What I do" instead of "What's included in every fitting", hem types (plain, lace-edged, horsehair), "a real quote for your garment", a rush answer that no longer contradicts the waitlist, "The alterations" for step 4, "By appointment / One client at a time" instead of "Proudly local", sentence-case headings, a plainer portfolio line.

## Fitting bag checklist and audit fixes, September 2026

- `feat: the what-to-bring guide is a fitting bag checklist`: each item gets a small line drawing (shoes, hanger, veil, camera, two people) and a box to tick while packing, with "3 of 5 packed" and "All packed. See you at the fitting." Ticks stay on that phone only. The words still come from the guide in the Studio.
- `fix: audit`:
  - Care notes drafting only works for people signed in to the Studio: the Studio sends the editor's own Sanity token and the route checks it with Sanity before drafting. The Studio now keeps its sign-in as a token in the browser, so Grace signs in once more.
  - The photo check accepts this project's own previews only (not every vercel.app site) and has an hourly ceiling on all checks; neither AI route retries past the function's time limit.
  - The contact confirmation email only greets by a plain first name and takes the waitlist date from Sanity, so it can't be used to send someone else's message from Grace's address. Attachments must really be JPEG, PNG or WebP photos. A malformed request is a 400, not a crash, and "days away" is counted from today in Pittsburgh.
  - Sanity reads can use a server-only read token (`SANITY_API_READ_TOKEN`) so the dataset can be made private, and always read published content.
  - Next's own image optimizer is off (every image is served by Sanity's CDN), a light Content-Security-Policy is added, and structured data is escaped.
  - The Sanity client no longer loads in visitors' browsers.
  - Contact form: a failed submit takes you to the first field that needs fixing. Mobile menu: Tab reaches the close button. Portfolio lightbox: focus stays inside at the first and last photo. Before/after slider: the page scrolls normally on phones.
  - Landing pages published after a deploy appear without a redeploy, the sitemap lists only allowed ones, the footer links them, and their descriptions no longer stop mid-word. Unpublished policies no longer claim a canonical URL.
  - The footer's bottom links are easier to tap and include Guides. The bustle explorer's caption says "Bustling" during the move, and a choice made in the first moment isn't overridden by the autoplay. The bustle guide no longer repeats every style twice.
  - Removed 24 one-off scripts from the repo root (two of them would overwrite live content with old copy), an unused lightbox and unused fonts; em dashes out of the seed script and a portfolio caption.

## Bustle explorer shows the pull, September 2026

- `feat: bustle explorer shows which way the fabric is pulled`:
  - A side view sits beside the back view (phones switch between them). From the side you see the loop lift off the floor and travel up the outside to the hip hook (American), the fabric roll down the back and tuck under to a tie inside (French), the cord gather the train up the back into swags (Austrian), the train fold under at the hem (ballroom), and the train unhook at the waist (detachable).
  - Every pickup point travels along a gold arrow that shows only the way still to go; hooks are solid dots, hidden ties dashed rings, and the part tucked inside the skirt is drawn as a see-through outline.
  - A three-step caption says what is happening at each moment, and the move is slower so it can be followed.

## Care cards, September 2026

- `feat: care cards with QR codes and drafted care notes`:
  - A new Care Cards list in the Studio. Grace fills in the garment, fabric and what she did, presses "Draft care notes" for a first version in her voice (conservative advice for that fabric, no promises, prices or stain recipes), edits it, publishes, and presses "Print the card".
  - The card is business-card size, one side, with a QR code; printing hides everything else on the page and a dashed line marks where to trim.
  - The QR opens `/care/<code>`: "Caring for your wedding gown", the date, the before and after slider when both photos are there, what was done, the care notes, and "If you loved how it turned out" with the Google review button (once the review link is in Site Settings), an Instagram tag and a link back to the contact form.
  - Codes are random and unguessable, pages are noindex and out of the sitemap, unknown codes are a plain 404, and switching "Page is live" off takes a page down.

## Photo check, September 2026

- `feat: optional photo check on the contact form`:
  - After attaching photos, a customer can press "Check my photos" for a quick, factual read of what they show: the garment, the likely fabric with how sure it is and why (sheen, drape, texture), layers, visible details and closures, train length, and neutral observations of how the garment sits. It also lists what photos can't show, such as fiber content.
  - It describes, never advises: no suggested work, prices or dates, no opinions on style, and nothing about the person wearing it. On bridal requests it can point at checklist items that relate to something visible; the customer taps the ones that match.
  - The customer chooses whether it goes with the request. Grace sees it in her email under "Photo Check", labelled as automated.
  - Uses the Anthropic API with structured output, so the answer always has the same shape, and server-side refusal fallback. Six checks per connection per hour, same-site requests only, up to three photos. Hidden entirely until `ANTHROPIC_API_KEY` is set.

## Bustle explorer and the sewn timeline, September 2026

- `feat: interactive bustle explorer; the phone timeline is sewn`:
  - A drawing of a gown from the back, on the services page (right after bridal) and at the top of the bustle guide. Pick American, French, Austrian, ballroom or a detachable train, and a sweep, chapel or cathedral train, then bustle it: the train lifts into that style. A slider moves it by hand. Gold dots are hooks on top, dashed rings are ties underneath. It plays once when it comes into view, never under reduced motion, and the drawing's accessible name always says which style and whether it is bustled.
  - The copy for each style comes from the Studio's Bustle Styles once they are published, and falls back to the same wording until then.
  - On phones, the process timeline is now sewn: a running stitch follows the scroll, a needle leads it, and each step's dot fills in as the thread passes it.

## Cleanup and drafts, September 2026

- `chore: price leftovers out, Google links in Studio, drafts ready to publish`:
  - The hidden "Three real gowns, three real quotes" block and the bustle "Price from" boxes are gone from the site and hidden in Studio, in line with quoting every garment at the fitting.
  - The footer's "Leave a Google review" link read from a blank constant in the code, and Studio had no field for it, so it could never appear. Site Settings now has a Google Business Profile link and a Google review link. The profile link also goes into the structured data, so Google ties the site to the profile.
  - `npm run content:publish` puts the three guides, five bustle styles and two landing pages live after review. It takes out the [DRAFT] markers and fixes what the review found: British spellings, and a promised referral Grace may not be able to give. Policies stay off until Grace confirms them.
  - FOR-GRACE has a short "Only you can do these" list.

## Price list removed, September 2026

- `feat: drop the itemised price list from services`: the "See typical prices" list under each service had no prices in it, so every row read "quoted at fitting". Every garment is priced at the fitting, so the list is gone and each service shows only its price range, note and typical timeline. The Studio field is hidden, not deleted, so nothing is lost.

## Second audit, September 2026

- `fix: second audit follow-ups`:
  - One bridal timeline everywhere: the first fitting is 8 to 12 weeks before the wedding, and getting in touch 3 to 6 months ahead leaves room for it. The FAQ, the services page and the timing line in Grace's enquiry emails now agree (the email used to call 8 to 12 weeks "tight").
  - The availability line reads "Bridal waitlist open for early 2027" instead of repeating "By appointment", which the footer and contact page already say.
  - On phones: portfolio captions are always shown over a soft gradient (they were hover only, so phones never saw them), the contact form comes before the contact details, and the hero pill puts each lane on its own line.
  - The faint "01, 02, 03" step numbers are drawn with CSS, so contrast checkers skip them and the axe tests no longer need an exclusion.
  - The About eyebrow is ivory with a stronger shadow, readable over the photo. Footer links and the "Learn more" and "Read Grace's story" links are bigger tap targets.
  - The Sanity client no longer ships to the browser (the image URL helper builds without it), the About and Services hero photos load first, and the page connects to the image CDN early.
  - Bridal party requests get their own button on the services page, and the home bridal card says "Waitlist for early 2027".
  - `npm run copy:fixes` fixes four grammar slips in the live copy, including the half sentence the dash tidy left in the tailoring description.
  - CI on `main` no longer cancels an older commit's run when two merges land close together.

## Type and stats bar, September 2026

- `revert: Georgia and system sans, big gold stats bar`: Cormorant Garamond and Jost were live for a few hours and read as too thin and hard to read, so the site goes back to what visitors always saw: Georgia headings and the system sans-serif body, now set on purpose and with no web fonts downloaded. The home page gets back its large stats bar (B.S. Fashion Design, 500+ garments altered, Pittsburgh, PA), in gold_dark, with the garment count ticking up as it scrolls in. The small four-item trust strip it replaced is gone.


- `fix: brand fonts finally load; tighter mobile hero; honest count-up`:
  - Since April, `globals.css` redefined `--font-cormorant` and `--font-jost` on `:root` with the plain family names. That overrode the names next/font generates, so no brand font ever matched and every heading fell back to Georgia (Times on phones without it). Cormorant Garamond and Jost now load.
  - The mobile hero no longer forces the copy block to a full screen of height, which had left half a screen of empty ivory between the portrait and the headline.
  - The trust strip's count-up keeps the real figure when it is already on screen at load, skips the animation under reduced motion, and always gives screen readers the real number.
  - `npm run copy:tidy-dashes` takes the 21 em dashes out of the live Sanity copy, choosing a full stop or a comma for each.


- `feat: branded icons, light share cards, triage-ready enquiry emails`:
  - The favicon was still the stock Vercel triangle from the starter template. It is now a gold Cormorant "G" on near-black, with a 512 px app icon and an Apple touch icon, all rebuilt by `scripts/make-icons.mjs`.
  - Share cards are re-encoded from PNG to JPEG, about 960 KB down to about 78 KB, so WhatsApp and iMessage show them. The eyebrow uses gold_ink.
  - Fixed a regression where every page shared the home card: a default image in `pageMetadata` overrode each route's own `opengraph-image`.
  - Grace's notification email now shows readable dates and a timing line (for example "36 weeks away. Early: first fitting ideally between Dec 12 and Mar 13"). Tight dates get a RUSH subject prefix.
  - The portfolio's "Read the case study" link is no longer nested inside the photo button, and the hover caption also shows on keyboard focus.
  - Verified end to end on production: one real submission per branch, all delivered.


- `fix: contact form keeps focus, resizes photos, restores bridal intake`: the live form dropped every character after the first (the field component was declared inside render, so each keystroke remounted the input). Vercel logs show 76 visits to /contact and no submissions in the previous 30 days. Photos are now resized in the browser so five of them fit under Vercel's 4.5 MB request limit. The bridal branch has a short optional intake again. Dead API paths removed.
- `fix: reveals for late-mounted content, contrast, performance, tidy`: filtering the portfolio remounted the grid, and the new tiles were never revealed, so they stayed invisible. RevealObserver now watches for elements added after load. Scanning with reduced motion exposed contrast failures that had been hidden behind opacity 0: 70% gold labels and 45% ivory body copy on near-black. Before/after slider images are priority (portfolio LCP), grid images get real `sizes`, lqip is gone from the grid query, and ProcessSteps is its own chunk. RevealText, RevealImage and TestimonialsSection are removed, and the content.ts fallbacks are back in step with Sanity. The scrolled navbar used #C9A84C text on ivory (about 2.2:1) and now uses gold_ink. FAQ answers are always in the server HTML. /guides is noindex until a guide is published, /studio is noindex, pages without their own share image fall back to the home one, and the site sends nosniff, Referrer-Policy, X-Frame-Options and Permissions-Policy headers without X-Powered-By.
- `ci: GitHub Actions, reveal and visual tests`: lint, build and Playwright on every push and PR. There are new specs for scroll reveals, reduced motion, no-JS rendering, and full-page captures of the five main routes at 390 and 1440.

## Site upgrade, follow-ups

- `docs: handoff checklist for Grace`: plain language handoff covering what changed, every number still to fill in with its Studio location, the drafts awaiting review, and how to reopen bridal.
- `fix: policies gated behind published`: /policies 404s until the singleton is published, and is kept out of the sitemap, the footer and the contact small print until then. Draft markers are stripped from every string on the way to a template.
- `test: Playwright accessibility and keyboard pass`: axe across six routes at two widths plus a keyboard suite. Caught three real defects: filter pills at 2.1:1 contrast, a lightbox that closed itself on Enter, and 9,612 SVG path measurements in one task that Lighthouse recorded as a 9.5 second long task.
- `feat: CSS-driven reveals, visible without JS`: scroll reveals move from Framer to CSS plus one IntersectionObserver, armed by a class an inline script adds, so the server HTML and the no-JS experience are fully visible.

## Site upgrade, parts one to six

- `feat: guides, case studies and landing pages (draft content)`: guide, bustleStyle and landingPage types, case study fields on portfolio items, the routes that render them, and eleven seeded drafts that stay invisible until published.
- `feat: services restructure, branching contact, credentialed testimonials, footer, policies`: price tables and timelines per service, a three way contact form with a honeypot and rate limiting, optional credential fields on testimonials, a four column footer, and the policies page.
- `fix: metadata merge, sitemap, structured data, image loader`: per page titles, canonicals and OG images, app/sitemap.ts and app/robots.ts in place of next-sitemap, one JSON-LD graph, and a custom image loader so images are compressed once rather than twice.
- `feat: two-lane availability CTAs and unified copy`: one helper decides every call to action from siteSettings, so nothing offers a booking that is not open. One canonical availability paragraph and one response time sentence.
- `fix: WCAG contrast, focus, skip link, dialogs`: the gold_ink token for text on light surfaces, focus outlines, a skip link, focus traps on the menu and lightbox, and the typography scale. Found and fixed a silent Tailwind issue where @apply was dropping the button text colour entirely.
- `fix: visible SSR, reduced motion, sticky bar`: pages server rendered invisible until hydration; now fully visible. Reduced motion respected, custom cursor and scroll bar removed, hero image rendered once instead of twice.

## Earlier

- `fix: clearer hero face, sharper services hero, swapped studio photos`
- `fix: About hero label contrast, red houndstooth caption, OG tagline`
- `chore: updated About portrait`
- `fix: legible top banner, pointer-accurate cursor, corrected captions`
- `feat: specific portfolio captions, bridal-first order, featured items`
- `fix: per-page metadata, SSR stat value, stale scaffold`
- `feat: photographic OG image`
- `feat: per-service availability and bridal waitlist`
- `feat: hotspot-aware images, about portrait, service card backgrounds`
- `feat: upload new site imagery to Sanity`
- `fix: darken top banner so the name and nav links stay legible`
- `chore: image prep script and source assets`
