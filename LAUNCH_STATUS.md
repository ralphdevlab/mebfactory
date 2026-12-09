# MebFactory: Launch Status

*Audit date: Tuesday, December 8, 2026. Goal: take real orders before New Year's.*

I read the code, the database settings and the live site. I changed nothing.
Where something is "verified in code", I followed it from the button the customer clicks to where the data is saved.

---

## The short version

- **The site works, and it looks good.** Browsing, cart, accounts, the school picker and the admin tools all work.
- **It cannot take real orders yet.** Five things block launch:
  1. **Checkout never asks for a shipping address.** You would get paid and not know where to send the package.
  2. **Payments are in test mode.** The live site uses Stripe "test" keys. No real card can be charged.
  3. **All 200 products are fake.** The names, prices and photos are placeholders. The photos show other people's clothes.
  4. **The school names are a legal risk.** "GO GATORS", "UF Oversized Hoodie" and similar names likely need a license from each school.
  5. **Anyone can make themselves an admin.** Registering with any `@mebfactory.com` email grants full admin access. The site never checks that the person owns that email.
- **My recommendation:** do a small "soft launch" on your own site around **Dec 21–23**. Use 10–20 real products and no school names. The full version with school branding is not realistic by Dec 31. See sections 5 and 6.

---

## 1. What's done and working

All of these were verified in code. The ones marked "live" I also checked on the live site.

**For customers**
- [x] **Home page.** Rotating hero images, product rows and a "You may like" carousel. *(live)*
- [x] **School picker.** A pop-up asks "What's your school?" on first visit. Picking a school filters the home page to that collection, and the choice is remembered. "Browse All" skips it, and "Change school" reopens it.
- [x] **Shop page with filters.** All, New In, Sale, Woman, Tops, Bottoms and one chip per school. Filters update the web address, so links can be shared.
- [x] **Search.**
- [x] **Product page.** Photos, price, sale price, size picker and description. "Add to Cart" stays disabled until a size is picked.
- [x] **Wishlist.** Heart button on products. Saved to the account when logged in.
- [x] **Cart.** Works for guests and logged-in shoppers. A guest's cart is saved when they log in.
- [x] **Accounts.** Register, log in, log out, and edit your name. The account page shows past orders and the wishlist.
- [x] **Card payment.** Stripe's card form. After payment, the order is saved and the cart is cleared. The customer sees a "Thank you" page.
- [x] **Size guide page.**

**For you (the owner)**
- [x] **Admin dashboard** at `/admin`: total orders, revenue, product count and customer count.
- [x] **Products.** Add, edit and delete. Upload photos (stored on Cloudinary, a photo-hosting service). Set price, sale price, sizes and "New" tag.
- [x] **Orders.** See all orders and change status: pending → processing → shipped → delivered.
- [x] **Customers.** See everyone who registered. **Make admin / Remove admin** buttons, added today and tested.
- [x] **Themes.** Change the site's colors and announcement bar text without a developer.
- [x] **Payment confirmation.** Stripe tells the server when a payment succeeds. The server marks the order "paid" and tries to send a confirmation email. That last step is limited (see section 2).

---

## 2. What's built but not launch-ready

### 2a. Stripe (payments): ❌ test mode
- [ ] The live site uses a **test** key (`pk_test_…`). I confirmed this in the live site's code. The server's key on this computer is also a test key.
- [ ] Before going live, you need to:
  - Finish Stripe's account verification (business details, bank account, ID). **Only you can do this.** It can take 1–3 business days.
  - Have the developer swap in the **live** keys on Vercel (the website host) and Railway (the server host).
  - In Stripe's **live** mode, create a "webhook". That is the address Stripe calls to say "this payment went through". Point it at `https://<server>/api/webhooks/stripe` and give its secret to the developer. Test-mode webhooks do not carry over to live mode.
- ⚠️ **Hidden risk.** The order is saved by the shopper's browser *after* payment. If the shopper closes the tab at the wrong moment, the money is taken but no order exists. Stripe will keep retrying for days without fixing it. The fix is in the developer plan.
- ⚠️ **Only ship orders marked "paid".** Anyone logged in can create a "pending" order without paying. Pending orders are not real sales.

### 2b. Order confirmation emails: ❌ only reach you
- [ ] Emails are sent through Resend, an email service. No "from" address is set, so it uses Resend's test sender (`onboarding@resend.dev`). **Resend's test sender only delivers to the Resend account owner's own inbox.** Customers get nothing.
- [ ] To fix it: buy the domain, add it in Resend, and add the DNS records Resend gives you. DNS records are settings at your domain company that prove you own the domain. Then the developer sets `RESEND_FROM_EMAIL` to something like `MebFactory <orders@yourdomain.com>`.
- [ ] The email is plain: items and total only. It has no shipping address, logo or "contact us" line.

### 2c. Product data: ❌ all fake
- [ ] **200 products live:** 10 schools × 20 items, such as "UF Oversized Hoodie" and "FSU Satin Set". Prices were generated by a formula.
- [ ] **All 400 product photos are Unsplash stock photos** (Unsplash is a free stock-photo site). They show clothes that are not yours. Selling with them would mislead buyers.
- [ ] The home page hero images are also stock photos. They are labeled **"PLACEHOLDER — WILL BE REPLACED"** on the live site.
- [ ] There are 2 test orders in the database, both marked "delivered".

**How to remove the fake products**
- The developer runs a one-time cleanup that deletes all products. That takes minutes. Deleting them one by one in the admin panel would mean 200 clicks.
- ⚠️ **Deleting a product also deletes it from every past order that contains it.** That is fine for fake products. It is not fine later. After launch, never delete a product that has sold. The developer should add a "hide product" option instead (small job).
- ⚠️ **Never run the old setup script `seed-colleges.ts` again.** It wipes every product, including real ones.

**Where real products get added:** Admin → Products → Add Product: name, price, sizes, photos, description, category.
- [ ] **Gap:** the form has **no "collection/school" field**. New products will not appear under any school in the picker or the school filters.
- [ ] **Gap:** "Category" is free text. Typing "Women" instead of "woman" means the product will not show under the Woman filter.

### 2d. Domain: ❌ still `mebfactory.vercel.app`
- [ ] Buy a domain (about $12–20/year). Connect it in Vercel (about 15 minutes, plus up to a day for it to take effect). The same domain is needed for emails (2b).

### 2e. Hosting: ⚠️ check your plans
I can't see your billing pages. Prices below are the typical published prices; confirm them on each site.

| Service | What it does | Likely cost |
|---|---|---|
| Vercel | Hosts the website | **Free "Hobby" plan is for non-commercial use only.** A store needs **Pro, about $20/month.** |
| Railway | Hosts the server and database | About $5/month minimum plus usage. Expect **$5–20/month** at launch traffic. |
| Stripe | Payments | No monthly fee. About **2.9% + 30¢ per order**. |
| Resend | Emails | Free up to about 3,000 emails/month. |
| Cloudinary | Product photos | Free tier is enough to start. |
| Domain | yourdomain.com | About **$12–20/year**. |

**Expect roughly $30–45/month plus Stripe fees.**

### 2f. Admin access: 🚨 security hole
- **Who is admin today:**
  - Anyone whose email ends in `@mebfactory.com`. There are 3 such accounts now.
  - Any email listed in the server's admin email settings.
  - Anyone you promote with the **Make admin** button. Nobody is promoted yet.
- **How to grant admin:** have the person register, then go to Admin → Customers → **Make admin**.
- 🚨 **Problem:** the site never checks that someone owns the email they sign up with. Anyone can register `fake@mebfactory.com` and get full admin access: products, orders and customer emails. **Fix before launch.** Remove the `@mebfactory.com` rule and use the Make admin button instead. That is a small job, under an hour.

### 2g. Leftover development items (all visible on the live site)
- [ ] **"Work in Progress — Actively updated based on client feedback" banner** at the bottom of every page, including checkout.
- [ ] **`/changelog` page** is public. It shows development "sprints" and mentions a "Bershka-inspired" redesign (Bershka is a real fashion brand).
- [ ] **Active theme is a test theme** named "SPOOOKYY". The announcement bar reads **`LET"S GOOO`** and the hero text is "TESTING". *You can fix this yourself in Admin → Themes in two minutes.*
- [ ] Hero slide still says **"FALL 2026"**.
- [ ] "PLACEHOLDER — WILL BE REPLACED" labels on the hero images.
- [ ] **Footer links go nowhere.** Shipping, Returns, Our Story, Sustainability and Careers all just open the shop page.
- [ ] **The site promises "Free shipping over $75" and "Easy 30-day returns".** Neither exists. Customers are not charged shipping at all, and there is no returns policy.
- [ ] Server writes debug notes to its logs on every add-to-cart and checkout. This is harmless, just noisy.
- [ ] If payment setup fails, the checkout error can show Stripe's technical message to the shopper.
- [ ] The README links to the changelog page.

---

## 3. What's missing entirely

| Feature | Exists? | Size of job | Notes |
|---|---|---|---|
| **Shipping address at checkout** | ❌ No | **Medium** | **Launch blocker.** Not collected, not stored and not shown in admin. |
| Shipping rates / free over $75 | ❌ No | Small–Medium | Shipping is always $0 today. |
| Sales tax | ❌ No | Small–Medium | No tax is charged. If you're based in Florida, you likely must collect Florida sales tax (6% plus county) on Florida orders. **Ask an accountant.** Stripe Tax can calculate it automatically for about 0.5% per sale. |
| Guest checkout | ❌ No | Medium | Shoppers must create an account to pay. This loses sales. |
| Per-size stock counts | ❌ No | Medium | You can sell unlimited quantities of every size. There is an "in stock" switch in the database, but you can't change it in admin and the store ignores it. |
| Privacy Policy, Terms, Returns/Refund, Shipping pages | ❌ No | Small (developer) + your text | Required in practice: Stripe and customers expect them. You write or generate the text; the developer adds the pages. |
| Shipped / delivered emails | ❌ No | Small | Changing status in admin sends no email. Needs the email fix (2b) first. |
| Password reset | ❌ No | Small–Medium | A customer who forgets their password is locked out for good. |
| Email address check | ❌ No | Small–Medium | Also the cause of the admin hole in 2f. |
| Analytics (visitor counts) | ❌ No | Small | Nothing installed. Vercel Analytics, Plausible or Google Analytics is about 30 minutes to add. |
| Contact form that sends | ❌ No | Small | **The form pretends to send.** It shows "Thanks" and the message is thrown away. |
| SEO and share previews | ❌ Minimal | Small | Every page has the same title, "MEBFACTORY". There is no description and no preview image when shared on iMessage or Instagram. |
| Tracking number on orders | ❌ No | Small | There is no place to enter one. |

---

## 4. Business and legal flags: school names

### What the problem is, in plain English
Universities own their names, nicknames, mascots and slogans as **trademarks** (legally protected brand names). Examples: "UF", "Gators", "Noles", "Canes" and "Rattlers". Selling clothing that uses them usually requires a **license** from each school. Most schools handle licensing through an agency such as **CLC (Learfield)** or **Affinity**.
- Licenses take weeks to months to approve.
- Schools usually charge a royalty, often a percentage of each sale, and may require product approval.
- Selling without a license can lead to cease-and-desist letters, Instagram or Etsy takedowns, Stripe account problems, or lawsuits.

**"No logos" is not enough.** The product descriptions say "no logos or branding". But the products are *named* after the schools, and the site says "GO GATORS 🐊".

**Colors alone are not risk-free.** In a well-known case (LSU and others vs. Smack Apparel, 2008), a court ruled against shirts that used only school colors and indirect references. They were still found to suggest a connection to the school.

**This is not legal advice. Talk to a trademark lawyer before selling anything tied to a school.** A one-hour consult is a good investment here.

### Every place school names appear
| Where | What's there |
|---|---|
| `src/data/schools.ts` | The 10 picker buttons: GO GATORS 🐊, GO NOLES, GO KNIGHTS, GO BULLS, GO OWLS, GO CANES, GO BISON, GO RATTLERS, GO WILDCATS, GO JAGUARS, with official-looking school colors |
| `src/data/homeSections.ts` | Home page color circles labeled UF, FSU, UCF, USF, FAU, MIAMI, HOWARD, FAMU, BCU, SPELMAN |
| `src/components/SchoolSelectorModal.tsx` | "What's Your School? Show us your pride." |
| `src/pages/Home.tsx` | Section titles such as "GO GATORS — NEW ARRIVALS" |
| `src/pages/Shop.tsx` | Filter chips UF, FSU, UCF and so on |
| `src/components/HeroSlider.tsx` | "COLLEGIATE STYLE" slide (generic, low risk) |
| `backend/prisma/seed-colleges.ts` | Creates the 200 products: "UF …", "FSU …", "Howard …" plus color descriptions |
| **Live database** | All 200 product names start with a school abbreviation |
| Web addresses | `?collection=uf`, `?collection=fsu` and so on (low risk on their own) |

### Launching with vs. without school branding

| | **With school names** | **Without: "school-inspired colors"** |
|---|---|---|
| What customers see | "GO GATORS", "UF Hoodie" | Your own names, such as "Orange & Blue Drop" or "Garnet & Gold Set" |
| Needs | A license from every school, months of approval, royalties | A lawyer's quick review. Lower risk, though not zero (see the colors note above) |
| Ready by Dec 31? | **No** | **Yes** |
| Developer work | None | Small: rename picker buttons and filter chips, and add your own names. Real products get real names anyway. |

**Suggested middle ground:** keep the color picker idea but call it "Pick your colors". Name drops after colorways, not schools. Pursue licenses for 1–2 schools in 2027 if the brand takes off.

---

## 5. Launch plan to Dec 31

**Can the full version (all schools, school names, full catalog) ship by New Year's?
No.** School licensing alone takes months. A real catalog needs real photos of real stock.

**Can a smaller version take real orders before New Year's? Yes,** if the owner tasks below happen on time.

### Week 1: Dec 8–14 (decide and start the slow things)
**Owner (only you can do these)**
- [ ] Decide: school names or colors only (1 hour, plus a lawyer call if possible)
- [ ] Start Stripe live-mode verification: business info, bank, ID (30 minutes; Stripe review 1–3 days)
- [ ] Buy the domain (15 minutes)
- [ ] Pick 10–20 launch products. Get final names, prices, sizes and how many of each you have (1–2 days)
- [ ] Book the product photo shoot. Phone photos on a plain background are fine for a soft launch (1–2 days)
- [ ] Decide shipping: flat rate? free over $X? which carrier? (1 hour)
- [ ] Decide your returns policy: 30 days? exchanges only? (1 hour)
- [ ] Ask an accountant about sales tax (1 call)
- [ ] Admin → Themes: replace the "SPOOOKYY" test theme (5 minutes)
- [ ] Upgrade Vercel to Pro before selling ($20/month)

**Developer**
- [ ] Close the admin hole: remove the `@mebfactory.com` auto-admin (under 1 hour)
- [ ] Move checkout to **Stripe Checkout** (Stripe's hosted payment page). This one change adds:
  - shipping address collection
  - shipping rates, including free over $X
  - optional automatic tax
  - guest checkout
  - orders created by Stripe's confirmation instead of the shopper's browser, which fixes the lost-order risk

  Store the address on the order and show it in admin. **2–3 days.**
- [ ] Add a "collection" field and a category dropdown to the admin product form (half a day)

### Week 2: Dec 15–21 (build it out, load products)
**Owner**
- [ ] Write Privacy Policy, Terms, Returns and Shipping text. A free generator plus your own edits works; a lawyer review is ideal. (half a day)
- [ ] Add the domain to Resend and add the DNS records (30 minutes)
- [ ] Upload the real products and photos in Admin (half a day for 15 products)
- [ ] Write the About / Our Story text (1 hour)

**Developer**
- [ ] Remove the 200 fake products and 2 test orders (1 hour)
- [ ] Remove the WIP banner, changelog page and PLACEHOLDER labels; update the hero text (1–2 hours)
- [ ] Policy pages, and fix the footer links (half a day)
- [ ] Make the contact form actually email you (2–3 hours)
- [ ] Connect the domain; set up the email sender (1–2 hours)
- [ ] Add "hide product" instead of delete; add a simple stock count per size (1–1.5 days)
- [ ] Shipped email with tracking number (half a day)
- [ ] Page titles, share preview image, analytics (half a day)
- [ ] Switch to live Stripe keys and the live webhook (1 hour, after Stripe approves you)

### Week 3: Dec 22–28 (test, then open)
- [ ] **Owner and developer:** place 2–3 real orders with your own card, then refund them. Check the confirmation email, the address in admin, and the shipped email. (half a day)
- [ ] **Developer:** password reset (1 day; can slip to after launch)
- [ ] **Owner:** soft launch to friends and followers. Watch every order.
- ⚠️ **Christmas:** orders placed after about Dec 18–19 likely won't arrive by Christmas. Say so on the site ("Orders ship Dec 26"). Or pitch it as a **New Year's drop**.

### Dec 29–31 (buffer)
- [ ] Fix whatever the first real orders reveal
- [ ] Wider announcement

### Riskiest items (most likely to cause a slip)
1. **Real products and photos.** Everything waits on this. If photos aren't ready by about Dec 17, launch slips.
2. **Stripe live approval.** Usually quick, but it can ask for more documents. Start today.
3. **The school-name decision.** If you want names, you cannot launch legally by Dec 31.
4. **The checkout change.** This is the biggest developer task. Everything about orders depends on it.
5. **Holidays.** Shipping carriers, Stripe support and lawyers all slow down Dec 24–Jan 2.

---

## 6. The simpler option: soft launch

**What it is:** one small "Holiday / New Year's Drop" of 10–20 real products, sold on your own site, with no school names.

| Stays | Gets cut (for now) |
|---|---|
| Your site, your design, your domain | 9 of the 10 school collections, or all school names |
| Cart, accounts, wishlist, admin | Per-size stock counts. Instead, set limited quantities and watch orders by hand. |
| Card payments (Stripe Checkout) with address, shipping and tax | Password reset (until January) |
| Confirmation and shipped emails | Analytics beyond basic visit counts |
| Policy pages, contact form | Fancy search and filters (with 15 products they barely matter) |
| School picker → becomes a "pick your colors" picker, or is turned off | |

**How much faster:** about **1 week sooner** than a "full" custom launch. It could go live around **Dec 21–23** instead of slipping into January.

**Pre-orders option:** if you don't have stock in hand, sell as "pre-order, ships by Jan 15". This lowers stock risk. You must state the ship date clearly, and you must refund if you miss it.

### Compared honestly

| Option | Time to first real order | Cost | Good | Bad |
|---|---|---|---|---|
| **Full custom site, all schools** | Not by Dec 31 (licensing) | Hosting about $40/month + royalties | Your vision, fully | Legal blocker; needs 200 real products |
| **Soft launch on your site** ✅ | About Dec 21–23 | About $40/month + Stripe fees | Keeps everything built; looks pro; grows into the full version | Needs about 5–7 developer days now; depends on your photos |
| **Stripe Payment Links** | 1–2 days | Stripe fees only | Fastest. Links in your Instagram bio; Stripe handles address, tax and receipts | No real store, cart or accounts; each product is a separate link; looks less pro |
| **Shopify (launch only)** | 3–5 days | About $39/month + fees | Shipping, tax, inventory, policies, emails and password reset are all built in | Throws away the custom design for now; moving back later means re-entering products and customers |

### Recommendation
**Do the soft launch on your own site, without school names, targeting Dec 21–23.** Market it as a New Year's drop.
The custom site is close. Its missing pieces are mostly checkout and policies, and Stripe Checkout covers most of them in one move.
**Backup plan:** if Stripe approval or photos slip past Dec 20, sell the same 10–20 products through **Stripe Payment Links** from Instagram for the holidays. Switch to the full site in January. You lose nothing, and the site work isn't wasted.

---

## 7. Top 5 next steps (this week, in order)

1. **Decide on school names. Book a short call with a trademark lawyer.** This decision shapes everything else. My default advice: launch with colors only.
2. **Start Stripe live verification and buy the domain today.** Both have waiting time you can't speed up.
3. **Developer: close the admin security hole, then switch to Stripe Checkout** with shipping address, shipping rate, tax and guest checkout. This is the biggest launch blocker.
4. **Pick the 10–20 launch products and get them photographed.** Real names, prices, sizes and quantities.
5. **Clean up what visitors see now:** replace the "SPOOOKYY / LET"S GOOO" theme (you can do this in Admin → Themes), and have the developer remove the Work in Progress banner and the changelog page. Do this even before launch, since people can already visit the site.
