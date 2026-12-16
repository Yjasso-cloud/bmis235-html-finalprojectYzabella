# The Scoop on the Dupes

BMIS 235 final project by Yzabella Jasso.

A makeup budget that finds cheaper dupes for makeup you already own, adds Spokane sales tax (9.1%), and won't let your cart go over your budget.

## How it works
1. Set your budget and tax rate.
2. Build your makeup inventory and mark each item Have, Running low or Need. It warns you before you buy a duplicate of something you have.
3. See cheaper dupes, cheapest first, with each source's similarity score or recommendation and a link to it. Edit any price to match the store.
4. Pick your exact shade from the dropdown on each product (color swatches, searchable), so you know which dupe shade to match.
5. Add dupes to your cart. If an item would put you over your budget (with tax), it isn't added and the site tells you how much you'd be over.
6. Change your mind any time: remove a dupe, pick a different one to switch, or tap Undo.
7. After shopping, tap "I bought it all" to clear the cart and move those products to Have, or "Clear cart" to just empty it.

8. Check shipping: each website you're ordering from shows its shipping cost next to the store price, and says whether online is really cheaper. Shipping counts toward your budget.

## Accounts
Accounts are kept on a small server on Cloudflare (`server/worker.js`), so the same login works on a phone and a computer. Passwords are scrambled (PBKDF2 with a random salt) and never saved as typed. Cloudflare updates the server and the site every time `main` changes.

## Files
- `index.html`: the page (tabs for problem, how I found it, what fixed looks like, solution, takeaways; then did it work and footer)
- `style.css`: styles
- `data.js`: products, dupes, prices and sources
- `shades.js`: every product's shade names with color swatches for the shade picker
- `icons.js`: drawings of each product type
- `accounts.js`: signing up, logging in, and keeping devices in sync
- `server/worker.js`: the account server
- `wrangler.jsonc`, `.assetsignore`: Cloudflare settings
- `app.js`: budget, tax, inventory, steps and cart logic
- `steady-ground/`: my earlier mental-health resource site

## Sources
Dupes: Skinsort, Who What Wear, Bustle, Yahoo Lifestyle, Brit + Co, AOL, Huda Beauty blog (links in `data.js`). Tax: Spokane combined rate, Nov 2026, https://trykintsugi.com/sales-tax-guides/usa/washington/spokane
