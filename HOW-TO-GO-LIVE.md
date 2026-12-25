# Put RiG Investors online

This repository is your whole website: the home page, Chartogram, the seven Education courses, the Markets dashboard, the Trading Journal, the calculator and the glossary. The site is the files at the top level (`index.html`, `chartogram/`, `data/`, `markets.json`). The `source/` folder is only needed to change and rebuild the pages.

## Option A: Netlify, connected to GitHub (free; updates itself)
1. Sign up for free at netlify.com and choose **Add new site → Import an existing project → GitHub**.
2. Pick the **RiG-investors** repository and the **main** branch.
3. Leave the build command empty and set the publish directory to `/` (the top folder).
4. Click **Deploy**. Every push to `main` now updates the live site within a minute.
5. Rename it under **Site configuration → Change site name**, for example `rig-investors.netlify.app`.

## Option B: GitHub Pages (free)
In the repository on GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save**. The site appears at `https://money2053.github.io/RiG-investors/` after a minute or two.

## Option C: Cloudflare Pages (free, fast in Europe)
dash.cloudflare.com → Workers & Pages → Create → Pages → **Connect to Git** → choose the repository, no build command, output directory `/`.

## Use your own domain (for example riginvestors.com)
1. Buy the domain from Loopia, one.com, Namecheap or Cloudflare.
2. In Netlify: **Domain management → Add a domain**, and follow the DNS steps it shows. (GitHub Pages: Settings → Pages → Custom domain.)
3. HTTPS (the padlock) is set up automatically and free.

## Make live prices work on the public site
Chartogram and the Markets page read live prices from the **Live** tab of your Google Sheet (and spot gold from **GoldLive**). On a public host, visitors' browsers read the sheet directly, so it must be shared:
- Open the sheet → **Share** → General access: **Anyone with the link** → **Viewer**.
- Everything in that spreadsheet can then be read by anyone who finds its ID, and the ID is in this public repository. If the sheet contains anything private, copy the Live and GoldLive tabs into a new spreadsheet and ask Claude to switch the site to the new ID.

Without sharing, the site still works with the daily data and shows "Live prices are off".

## Daily market data
The Markets dashboard and the Chartogram charts use the daily data in `markets.json` and `data/stocks.json` (data to 24 December 2026 in this version). A scheduled Claude task refreshes these on claude.ai each weekday morning. To update the public site too, ask Claude to refresh the data and push it to this repository, and Netlify will redeploy by itself.

## Read your sign-ups
The Sign up page stores each sign-up on Cloudflare. To read them:
1. In Cloudflare: **Workers & Pages → rig-investors → Settings → Variables and Secrets → Add**, type **Secret**, name `ADMIN_KEY`, and a long password of your own as the value. Save and deploy.
2. Open `https://<your-site-address>/api/signups?key=<your ADMIN_KEY>&format=csv`. Your browser downloads a spreadsheet of every sign-up.
Keep that address private: anyone with the key can read the list. Under GDPR, delete someone's details when they ask (ask Claude to add a delete option if you need one).

## The Trading Journal on the public site
On claude.ai, journals are saved privately in each person's claude.ai account. On the public site they are saved in the visitor's own browser, so tell students to use **Book & backup → Download backup** regularly.

## Before you launch publicly
- Keep the "Education only, not financial advice" notice in the footer.
- The glossary page asks you to check the quotes and dates in the reading list against the original books.
- Chart screenshots in Triangle Theory should be your own, or used with permission.
- The Price Action course credits Galen Woods' book and is written in our own words; keep the credit.
