# Mohammad Tahmeed Ryan — portfolio

Static site. No build step, no dependencies, no framework. Just open `index.html`.
Deployed by GitHub Pages from the repository root.

```
index.html                    page structure and copy
assets/styles.css             all styling (black → brown → red → white palette)
assets/main.js                certificate rendering, scroll reveal, nav, header
assets/certificates.js        ← the only file you edit to add certificates
assets/img/profile.png        your photo
assets/img/profile.svg        fallback shown if the photo is ever missing
assets/certs/                 certificate PDFs + thumbnail images
CNAME                         gravityking.info
.github/workflows/deploy.yml  auto-deploy on push to main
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

The site is published to GitHub Pages, which serves files — it has no server,
so the live page itself cannot accept an upload. GitHub's web editor *is* the
upload form; that is the direct route.

### Or from this folder

1. Copy the PDF into `assets/certs/`, e.g. `assets/certs/python-basics.pdf`
2. Copy a PNG/JPG/WEBP thumbnail next to it, e.g. `assets/certs/python-basics.png`
   (a screenshot of page 1 is fine — around 1200px wide, under ~400 KB)
3. Add the entry to `assets/certificates.js` as above, then commit and push.

If `image` is `null` the card draws a clean paper mock instead. A card links to
`pdf` when there is one, otherwise to `image`; if both are `null` it is not
clickable. Pages redeploys about a minute after a push.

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

GitHub Pages cannot rewrite URLs, so a direct visit to `/about` is served
`404.html`, which bounces to `/` and passes the path along — the address bar
still ends up on `/about` and the page scrolls to About me. With the local
`python -m http.server` preview, only `/` exists (that server has no 404 page),
so use the nav links there.

## Academic status

The two qualification rows live in `index.html` under `id="academic"`.

## Contact

The business address `tahmeedryan@gravityking.info` is used in the contact
section, the About facts and the footer. There is no GitHub link on the page.

## Local preview

```bash
python -m http.server 4173 --bind 127.0.0.1
```

then open <http://127.0.0.1:4173>.

## One-time GitHub Pages setup

1. Create an empty **public** repository on GitHub, e.g. `portfolio`.
2. Push this folder to it.
3. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Wait for the *Deploy to GitHub Pages* run to finish (Actions tab, ~1 min).
5. Repo → **Settings → Pages → Custom domain**: enter `gravityking.info`, save,
   then tick **Enforce HTTPS** once the certificate is issued (can take an hour).

### DNS at Hostinger (hPanel → Domains → DNS / Nameservers)

Keep Hostinger's nameservers and add these records:

| Type  | Name  | Value                            | TTL  |
|-------|-------|----------------------------------|------|
| A     | `@`   | `185.199.108.153`                | 3600 |
| A     | `@`   | `185.199.109.153`                | 3600 |
| A     | `@`   | `185.199.110.153`                | 3600 |
| A     | `@`   | `185.199.111.153`                | 3600 |
| CNAME | `www` | `<your-github-username>.github.io` | 3600 |

Delete any conflicting default `A`/`CNAME` record on `@` or `www` (Hostinger's
parking page) first. Propagation is usually minutes, sometimes a few hours.

GitHub Pages serving from a **public** repository is free and stays up 24/7.
After the first successful deploy, every `git push` to `main` republishes the
site automatically.
