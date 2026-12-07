# Mohammad Tahmeed Ryan — portfolio

Static site. No build step, no dependencies, no framework. Just open `index.html`.
Hosted on **Vercel** straight from the repository root; `vercel.json` teaches it
the clean section URLs.

```
index.html                    every scene: the copy and the set-dressing
assets/styles.css             all styling (photography, surfaces, paper)
assets/main.js                scene router, intro, url sequence, letter
assets/certificates.js        ← the only file you edit to add certificates
assets/img/hero-eclipse.jpg   real photograph: the 2024 total solar eclipse
assets/img/hero-earth.jpg     real photograph: Earth's limb from the ISS
assets/img/scene-*.jpg        the desk photographs behind the other scenes
assets/img/og.jpg             1200×630 card shown when a link is shared
assets/certs/                 certificate images + the course teaser
vercel.json                   rewrites /about, /skills, … to index.html
404.html                      not-found page for paths that don't exist
```

`assets/img/profile.png` is the portrait in the About window; `profile.svg` is
the placeholder that came with it and is not used anywhere.

## Imagery and credit

The homepage is a real composite: the **total solar eclipse of 8 April 2024**
by [Brucewaters](https://commons.wikimedia.org/wiki/File:2024_Total_Solar_Eclipse_Corona.jpg)
(CC BY 4.0) and **Earth's limb from the ISS** by the NASA Expedition 20 crew /
NASA Earth Observatory
([public domain](https://commons.wikimedia.org/wiki/File:ISS-20_Thunderstorms_on_the_Brazilian_Horizon.jpg)).
Both are credited in a line under the homepage actions, as the CC BY licence
requires. The desk photographs in `assets/img/scene-*.jpg` each have a job:

| File | Scene | What it shows |
|---|---|---|
| `scene-about.jpg` | About me | an empty walnut desk — deliberately no laptop, because the 3D machine is built in CSS and opens on it |
| `scene-qualifications.jpg` | Qualifications | desk from above, the surface the papers land on |
| `scene-academic.jpg` | Academic | tablet and pen on a maths notebook |
| `scene-contact.jpg` | Contact | quill in a brass inkwell and a wax-sealed envelope on the right, bare shadowed wood on the left under the copy |

If one is ever swapped out, keep the file name and this table in step — the
scenes reference these paths directly.

### How the visuals were made

The code, the writing and the rest of the visual assets on this site are my own
work — Mohammad Tahmeed Ryan. There are two honest exceptions: the background
photographs in the **Contact** scene (`scene-contact.jpg`) and the **Academic**
scene (`scene-academic.jpg`) were made with AI image generation, then cropped and
toned to fit the scenes. No other image here is AI-generated: the homepage
photographs are the credited NASA and CC BY originals above, the About me and
Qualifications desk photographs are photographic, and the laptop, papers and
letter are drawn in CSS.

Every section is its own full-screen **scene** built on a photograph: the
homepage sits on the eclipse and the Earth's limb, About me opens a window over
a laptop on a dark desk, Qualifications types its own address before the
certificates are laid out on the desk, Academic reads on a tablet photograph,
and Contact is a lamp-lit page and quill. `assets/main.js` crossfades between
them; only one scene is ever on screen, and each scene scrolls on its own.

The type is humanist on purpose: **Fraunces** for headings and **Karla** for
body copy, both from Google Fonts. The stacks fall back to Georgia / Segoe UI
if the fonts cannot be fetched.

## Adding a certificate

### Fastest: upload straight on GitHub (no files on your PC needed)

1. Open your repo and go to `assets/certs`.
2. **Add file → Upload files**, drag in the certificate PDF **and** a PNG/JPG
   screenshot of it, then **Commit changes**.
3. Open `assets/certificates.js`, click the pencil, copy one existing block,
   change the values so the paths match the files you uploaded, commit.

```js
{
  title: "Python Programming",
  issuer: "Issuer name",
  date: "March 2025",
  image: "assets/certs/python-basics.png",
  pdf: "assets/certs/python-basics.pdf",
  tags: ["Python", "Problem solving"]
}
```

The site is static — Vercel only serves files, so the live page cannot accept an
upload. GitHub's web editor *is* the upload form; that is the direct route.

### Or from this folder

1. Copy the PDF into `assets/certs/`, e.g. `assets/certs/python-basics.pdf`
2. Copy a PNG/JPG/WEBP thumbnail next to it, e.g. `assets/certs/python-basics.png`
   (a screenshot of page 1 is fine — around 1200px wide, under ~400 KB)
3. Add the entry to `assets/certificates.js` as above, then commit and push.

If `image` is `null` the card draws a clean paper mock instead. A card links to
`pdf` when there is one, otherwise to `image`; if both are `null` it is not
clickable. Vercel redeploys about 30 seconds after a push.

## Upcoming certifications (teasers)

The `paper--note` block in `index.html` lists the DeepLearning.AI course still
in progress, with its course link and a cropped screenshot in
`assets/certs/teaser-chatgpt-prompt-engineering.webp`. To change it:

- edit the course name in the `alt` text and the `<a href="…">` around the card;
- edit the badge text (`In progress` / `Starting soon`) or the one-line
  description in `.teaser-desc`;
- replace the image file if the course card changes.

When a course is finished, delete its teaser and add a normal certificate entry
in `assets/certificates.js` instead.

## Navigation and URLs

The sections have real-looking addresses — no `#` in the address bar:

| Path              | Scene                              |
|-------------------|------------------------------------|
| `/`               | Home — the eclipse                 |
| `/about`          | About me — the laptop              |
| `/qualifications` | Qualifications — the papers        |
| `/skills`         | Qualifications, Skills paper       |
| `/academic`       | Academic — the tablet              |
| `/contact`        | Contact — the desk, page and quill |

It is still one single document. `assets/main.js` intercepts the nav clicks,
crossfades to the matching scene and updates the address bar with the History
API; the same file opens the right scene when a path is visited directly.

`/skills` is the Skills paper under Qualifications — a second paper that slides
in beside the certificates. It is deliberately not a separate nav item.

The sections also read as one scroll, but the handoff is deliberately hard to
trigger by accident: a section keeps its own scroll, and only once it has been
sitting at its end for a moment does a real push — about 220px of wheel travel,
or a 140px vertical swipe — carry you into the next one (the same order as the
nav). The new section glides in under the same motion, and nothing hands over
for 1.5s afterwards so one gesture cannot skip two sections. Reduced-motion
readers get the sections without the movement or the handoff.

On Vercel, `vercel.json` rewrites those paths to `index.html`, so a direct visit
or a refresh on `/about` just works. `/hobbies` still rewrites too and lands on
the Skills paper, so an old bookmark keeps working. `trailingSlash` is off, so
`/about/` is redirected to `/about` instead of 404ing.

Any other address gets `404.html`, a small not-found page that links to every
section. Below 620px the inline nav is replaced by a **Sections** button in the
header that opens the same links as a panel (Escape, an outside click or
choosing a link closes it).

With the local `python -m http.server` preview there are no rewrites, so only `/`
resolves there — use the nav links.

## Academic status

The two qualification rows live in `index.html` inside the tablet screen, in
the scene with `id="scene-academic"`.

## Contact

The business address `tahmeedryan@gravityking.info` is used in the contact
scene, the About facts and the footer. The blank page on the desk *is* the form:
**Email me** turns it over and the message composer appears on the paper, with
Cancel, Send and a discard confirmation. Sending opens Gmail compose with the
address and message already filled in. The printed address itself — in the About
facts, the contact scene and the footer — is a Gmail compose link that opens with
the address already in **To:**. Only the address inside the "Ready to send" panel
stays `mailto:`, as a fallback for copying after a message has been written.
There is no GitHub link on the page.

## Demo video inbox

`_demo-inbox/` is git-ignored. A screen recording dropped in there (`.mp4`,
`.webm`, `.mov`, `.gif` — anything) stays on this computer and is never
committed or deployed.

## Local preview

```bash
python -m http.server 4173 --bind 127.0.0.1
```

then open <http://127.0.0.1:4173>.

## Deploying (Vercel)

1. Sign in at <https://vercel.com> with **GitHub** (Hobby plan, free).
2. **Add New… → Project → Import** the `Portfolio` repository. If it isn't
   listed, *Adjust GitHub App Permissions* and grant access to that one repo.
3. Leave the configure screen untouched — Framework Preset **Other**, Root
   Directory `./`, no build command, no environment variables. `vercel.json` is
   picked up automatically.
4. **Deploy**. You get `https://<project>.vercel.app` in well under a minute.

Every later `git push` to `main` becomes a production deployment automatically;
older deployments can be promoted again from **Deployments** as a rollback.

## Custom domain (tahmeedryan.info)

The site lives permanently on **tahmeedryan.info**. The old gravityking.info
address is no longer attached to the Vercel project and does not serve the site.

1. Project → **Settings → Domains** → add `tahmeedryan.info`, and accept
   `www.tahmeedryan.info` when Vercel offers the redirect.
2. The domain row shows **Invalid Configuration** and the exact DNS records to
   create — use those values, they are per-project.
3. In the registrar's **DNS Zone Editor** for `tahmeedryan.info`, delete the
   parking `A`/`CNAME` records on `@` and `www`, then add:

| Type  | Name  | Value                                        | TTL  |
|-------|-------|----------------------------------------------|------|
| A     | `@`   | the A value shown in Vercel (often `76.76.21.21`)            | 3600 |
| CNAME | `www` | the CNAME target shown in Vercel (often `cname.vercel-dns.com`) | 3600 |

Keep the registrar's nameservers and leave every `MX` / `TXT` record alone — those
carry the mail for the domain. Remove any `AAAA` records on `@`.

4. Back in Vercel the status becomes **Valid Configuration** and HTTPS is issued
   automatically (minutes, occasionally an hour).
5. Set `tahmeedryan.info` as the **Primary Domain** so `www` redirects to it.

Verify from a terminal:

```bash
nslookup tahmeedryan.info 8.8.8.8
nslookup www.tahmeedryan.info 8.8.8.8
```

## Updating the live site

```bash
cd /e/portfolio
git add -A
git commit -m "Describe the change"
git push
```

Vercel builds and publishes the push on its own; nothing else to run.
