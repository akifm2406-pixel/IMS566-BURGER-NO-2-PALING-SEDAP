# 🍔 Burger No. 2 Paling Sedap — Storefront & Admin Portal

An 11-file, bilingual (Bahasa Melayu / English) multi-page web application for the Malaysian
burger brand **Burger No. 2 Paling Sedap**. It has two separate roles in one system: a
**customer storefront** with cart and checkout, and an **administrator console** with a sales
dashboard, menu CRUD and an order log.

Built with plain HTML5, CSS3 and JavaScript (ES6). No build step, no backend, no database —
it runs from any static host, including GitHub Pages.

---

## ✨ Features

### 1. Access gateway (`index.html`)
- One session = one role. Pick **Customer** or **Administrator**, never both.
- Administrator sign-in is validated against a hardcoded demo account, with clear inline and
  banner error messages for a wrong email, wrong password or empty fields.
- Staff registration with validation (name length, email format, password length, password match,
  duplicate email).
- Password show/hide, "fill demo account" helper, and a shortcut strip when a session already exists.
- Session guard: opening an administrator page without the admin role redirects to the gateway.

### 2. Bilingual interface (BM / EN)
- Every label, heading, product description, review, status and date is translated.
- The choice is saved in `localStorage` and the `<html lang>` attribute updates with it.

### 3. Customer storefront
| Page | What it does |
| --- | --- |
| `utama.html` | Hero, brand features, three best-selling dishes (computed from the dataset) and quick links |
| `semua-menu.html` | 12 dishes, live search, 6 category chips, 4 sort modes, result count, sold-out state |
| `ulasan.html` | Average score, rating distribution bars, review grid, and a review form with a 1–5 star picker |
| `delivery-social.html` | GrabFood, foodpanda, ShopeeFood, Misi Rakyat, WhatsApp catalogue, TikTok, Instagram, Facebook, map and hours |

Shared by all four customer pages:
- Slide-out cart with quantity controls, live subtotal and a ready-time estimate.
- Checkout modal: pickup or delivery, **FPX online banking** or **card** (with card number,
  expiry and CVV validation), then an official receipt with a receipt number.
- The receipt has a dedicated print stylesheet, so "Print receipt" prints only the receipt.
- Every completed checkout writes a real order into the administrator's order log.

### 4. Administrator console
| Page | What it does |
| --- | --- |
| `dashboard.html` | 4 KPI cards with day-over-day deltas, 7/14-day revenue line chart, channel doughnut with legend, best-seller bar chart, latest orders, stock alerts |
| `menu.html` | Full CRUD on the catalogue, card **and** table view, search, category filter, bilingual descriptions, restore-defaults |
| `reviews.html` | Review CRUD + order log with search, status filter, status advance, order detail modal and CSV export |

### 5. Quality
- Responsive from 320 px to ultra-wide; the admin rail becomes a drawer under 992 px.
- Keyboard focus rings, ARIA labels, `aria-pressed`/`aria-current`, skip link, `prefers-reduced-motion` support.
- All user input is HTML-escaped before rendering; all errors use toasts or inline messages, never `alert()`.
- Delete actions use a styled confirmation modal instead of `confirm()`.
- Consistent `<title>`, `<meta name="description">` and heading order on every page.

---

## 🔑 Login test instructions

The demo administrator account is created automatically on first load:

| Field | Value |
| --- | --- |
| Email | `admin@burgerno2.my` |
| Password | `burger123` |

**Test the admin flow**
1. Open `index.html`.
2. Click the **Administrator** card.
3. Enter the email and password above (or press **Fill demo account**), then **Sign in as administrator**.
4. You land on `dashboard.html`. Check the four KPIs and the three charts.
5. Open **Manage menu**: add a dish, edit it, switch to table view, then delete it.
6. Open **Reviews & orders**: switch to the order log tab, advance an order's status, and open one order.

**Test the customer flow**
1. Sign out (rail or top bar) to return to `index.html`.
2. Pick **Customer**, type a name, and press **Enter as customer**.
3. Go to **All Menus**, add two dishes, open the cart, and press **Continue to checkout**.
4. Choose FPX (or Card and fill in test card `4532 1234 5678 8890`, `09/29`, `123`), then **Confirm payment**.
5. The receipt appears. Press **Print receipt** to check the print layout.
6. Sign in as administrator again — the order you just placed is at the top of the order log.

**Error feedback to verify**: wrong password → red banner; unknown email → same banner with
the password field marked invalid; registration with mismatched passwords → dedicated message;
duplicate email → "already registered" message.

---

## 🧱 Frameworks and libraries

| Library | Version | Use |
| --- | --- | --- |
| Bootstrap | 5.3.3 (CDN) | Grid, modals, offcanvas, utilities |
| Bootstrap Icons / Font Awesome | 6.5.1 (CDN) | Icon set |
| Chart.js | 4.4.1 (CDN) | Revenue line chart, channel doughnut, best-seller bar chart |
| Google Fonts | Oswald + Plus Jakarta Sans | Display and body type |
| Web Storage API | native | `localStorage` for data, `sessionStorage` for the session |

No framework, bundler or npm install is required.

---

## 📂 File structure

```text
burger-no2-paling-sedap/
├── index.html             # Access gateway (role selection, login, registration)
├── utama.html             # Customer home
├── semua-menu.html        # Menu catalogue + cart
├── ulasan.html            # Customer reviews + review form
├── delivery-social.html   # Delivery partners, social media, location
├── dashboard.html         # Admin KPIs and charts
├── menu.html              # Admin menu CRUD
├── reviews.html           # Admin reviews + order log
├── style.css              # Design tokens, components, responsive, print
├── app.js                 # Data layer, i18n, session guard, cart, page modules
└── README.md
```

---

## 🗃️ Data model

`app.js` keeps three independent collections in `localStorage` (versioned keys, seeded on first run):

- **products** — `id, name, cat, price, cost, kcal, units, status, img, desc {ms,en}`
- **orders** — `id, customer, channel, method, items [[productId, qty]], status, createdAt`
- **reviews** — `id, name, channel, rating, product, date, comment`

Everything on screen is computed from these collections: KPI totals, average order value, the
14-day revenue series, channel split, best-sellers, stock alerts and both review summaries.
Nothing is hardcoded in the markup.

> All figures are **sample data for an IMS566 coursework demonstration**. Passwords are stored
> in plain text in the browser and no real payment is processed.

---

## 🚀 Publish to GitHub Pages

1. Create a public repository, e.g. `burger-no2-paling-sedap`.
2. Upload the 11 files to the repository root (keep `index.html` at the root).
3. Go to **Settings → Pages**.
4. Source: **Deploy from a branch** → branch `main`, folder `/ (root)` → **Save**.
5. Wait for the build, then open `https://<username>.github.io/burger-no2-paling-sedap/`.

All links are relative, so the site works from a sub-path. To reset the demo data, clear the
site's local storage (the site re-seeds itself on the next load).

---

## ⚠️ Limitations

- Front-end only: authentication, orders and payments are simulated in the browser.
- Passwords are stored unencrypted in `localStorage`; a real deployment needs a server-side
  identity provider.
- Data is per browser — it does not sync between devices.
- The checkout is a UI demonstration; no payment gateway is connected.
