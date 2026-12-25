# Put RiG Investors online

This folder is your whole website: the home page, Chartogram, the seven Education courses, the Markets dashboard, the calculator and the glossary.

## Option A: Netlify (free, about 2 minutes)
1. Unzip `RiG-Investors-site.zip` on your computer.
2. Sign up for free at netlify.com, then open **app.netlify.com/drop**.
3. Drag the unzipped **rig-site** folder onto the page.
4. Your site is live at an address like `https://something.netlify.app`. Rename it under **Site configuration → Change site name**, for example `rig-investors.netlify.app`.

## Option B: Cloudflare Pages (free, fast in Europe)
dash.cloudflare.com → Workers & Pages → Create → Pages → **Upload assets** → upload the folder.

## Use your own domain (for example rig-investors.com or rig-investors.se)
1. Buy the domain from Loopia, one.com, Namecheap or Cloudflare.
2. In Netlify: **Domain management → Add a domain**, and follow the DNS steps it shows.
3. HTTPS (the padlock) is set up automatically and free.

## Make the live gold price work
Chartogram's live gold price reads cell **GoldLive!A1:B1** from your Google Sheet. On the public site, visitors need to be able to read that sheet:
- Open the sheet → **Share** → General access: **Anyone with the link** → **Viewer**.
- Everything in that spreadsheet can then be read by anyone who finds its ID. If it contains anything private, copy only the GoldLive tab into a new spreadsheet and tell Claude the new ID.

The page checks the price every 30 seconds.

## Daily market data
The Markets dashboard and the Chartogram charts use the daily data saved in `markets.json` and `data/stocks.json` (data up to 23 December 2026). To update it, ask Claude to refresh the data from your Google Sheet, then drag the new folder onto Netlify again. This can be automated later.

## Before you launch publicly
- Keep the "Education only, not financial advice" notice in the footer.
- The glossary page asks you to check the quotes and dates in the reading list against the original books.
- Chart screenshots in Triangle Theory should be your own, or used with permission.
