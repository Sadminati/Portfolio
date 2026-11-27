# Mohammad Tahmeed Ryan — portfolio

Static site. No build step, no dependencies, no framework. Just open `index.html`.
Hosted on **Vercel** straight from the repository root; `vercel.json` teaches it
the clean section URLs.

```
index.html                    page structure and copy
assets/styles.css             all styling (black → brown → red → white palette)
assets/main.js                certificate rendering, scroll reveal, nav, header
assets/certificates.js        ← the only file you edit to add certificates
assets/img/profile.png        your photo
assets/img/og.jpg             1200×630 card shown when a link is shared
assets/img/profile.svg        fallback shown if the photo is ever missing
assets/certs/                 certificate images + the two course teasers
vercel.json                   rewrites /about, /hobbies, … to index.html
404.html                      not-found page for paths that don't exist
```

The whole page is one slow colour transition: black at the top, through brown
and red, into white for the contact section and footer. Text colours follow it
(the `theme-dark` / `theme-light` classes on each section).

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

Under the certificate grid, `index.html` has a `.teaser` block listing the two
DeepLearning.AI courses in progress, each with its course link and a cropped
screenshot in `assets/certs/teaser-*.webp`. To change one:

- edit the course name in the `alt` text and the `<a href="…">` around the card;
- edit the badge text (`In progress` / `Starting soon`) or the one-line
  description in `.teaser-desc`;
- replace the image file if the course card changes.

When a course is finished, delete its teaser and add a normal certificate entry
in `assets/certificates.js` instead.

## Navigation and URLs

The sections have real-looking addresses — no `#` in the address bar:

| Path              | Section                |
|-------------------|------------------------|
| `/`               | Home (top of the page) |
| `/about`          | About me               |
| `/qualifications` | Qualifications         |
| `/academic`       | Current academic status|
| `/hobbies`        | Hobbies                |
| `/contact`        | Contact                |

It is still one single page. `assets/main.js` intercepts the nav clicks, scrolls
smoothly and updates the address bar with the History API; the same file also
scrolls to the right section when a path is opened directly.

On Vercel, `vercel.json` rewrites those paths to `index.html`, so a direct visit
or a refresh on `/about` just works — `assets/main.js` scrolls to the section
before the scroll watcher is allowed to touch the address bar. `trailingSlash`
is off, so `/about/` is redirected to `/about` instead of 404ing.

Any other address gets `404.html`, a small not-found page that links to every
section. Below 620px the inline nav is replaced by a **Sections** button in the
header that opens the same links as a panel (Escape, an outside click or
choosing a link closes it).

With the local `python -m http.server` preview there are no rewrites, so only `/`
resolves there — use the nav links.

## Academic status

The two qualification rows live in `index.html` under `id="academic"`.

## Contact

The business address `tahmeedryan@gravityking.info` is used in the contact
section, the About facts and the footer. The **Email me** button opens Gmail
compose with the address already filled in; the plain-text links stay
`mailto:` so the address can still be copied. There is no GitHub link on the page.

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

## Custom domain (gravityking.info)

1. Project → **Settings → Domains** → add `gravityking.info`, and accept
   `www.gravityking.info` when Vercel offers the redirect.
2. The domain row shows **Invalid Configuration** and the exact DNS records to
   create — use those values, they are per-project.
3. Hostinger → **Domains → gravityking.info → DNS Zone Editor**: delete the
   parking `A`/`CNAME` records on `@` and `www`, then add:

| Type  | Name  | Value                                        | TTL  |
|-------|-------|----------------------------------------------|------|
| A     | `@`   | the A value shown in Vercel (often `76.76.21.21`)            | 3600 |
| CNAME | `www` | the CNAME target shown in Vercel (often `cname.vercel-dns.com`) | 3600 |

Keep Hostinger's nameservers and leave every `MX` / `TXT` record alone — those
carry `tahmeedryan@gravityking.info` email. Remove any `AAAA` records on `@`.

4. Back in Vercel the status becomes **Valid Configuration** and HTTPS is issued
   automatically (minutes, occasionally an hour).
5. Set `gravityking.info` as the **Primary Domain** so `www` redirects to it.

Verify from a terminal:

```bash
nslookup gravityking.info 8.8.8.8
nslookup www.gravityking.info 8.8.8.8
```

## Updating the live site

```bash
cd /e/portfolio
git add -A
git commit -m "Describe the change"
git push
```

Vercel builds and publishes the push on its own; nothing else to run.
