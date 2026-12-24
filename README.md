# WD Insurance Agency website

Plain HTML/CSS/JS. No build step. Open `index.html` or deploy the folder as is.

## 1. Preview
Run `python3 -m http.server` in this folder, open http://localhost:8000

## 2. Deploy (GitHub -> Netlify)
1. Create a GitHub account/organisation for WD, make a new repository, upload this folder's contents.
2. At netlify.com choose "Add new site -> Import from GitHub", pick the repo. Build command: none. Publish directory: `/`.
3. Later: Domain settings -> add your .co.ke / .com domain and follow Netlify's DNS steps.

## 3. Turn on the quote database (Supabase)
Until this is done the quote form validates and opens WhatsApp, but **does not store anything**.
1. Create a free project at supabase.com.
2. SQL Editor -> paste `supabase/schema.sql` -> Run.
3. Project Settings -> API: copy the Project URL and the `anon` public key into `js/config.js`.
4. Submit a test quote, then check Table Editor -> `quote_requests`.
National ID, KRA PIN and logbook are never put in the WhatsApp link.

## 4. Fill in the yellow placeholders
Search all pages for `class="todo"`: IRA licence number, ODPC registration, partner insurers.

## 5. Email alerts
See `supabase/EMAIL_ALERTS.md`.

## 6. Before going live
- `privacy.html` is a draft: fill its yellow items, have it checked, and register with the ODPC before collecting national IDs.
- Replace the "WD" stand-in logo in the header/footer and `images/favicon.svg` with the final logo.

## Not built yet
OTP, M-Pesa payment, "policy on the way" pop-up, animations, chatbot. Waiting on how Lami handles payment and issuance.
