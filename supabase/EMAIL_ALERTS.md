# Email alert for every new quote request

Goal: when someone submits the form, the agency gets an email (name, phone, cover, reference). No ID or KRA PIN is emailed.

## 1. Get a Resend key (free)
1. Sign up at resend.com with the SAME email you want alerts sent to (the free test sender can only email the account owner).
2. API Keys -> Create -> copy the key.

## 2. Deploy the function (Supabase CLI, on a computer)
```
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set RESEND_API_KEY=re_xxx NOTIFY_EMAIL=you@example.com WEBHOOK_SECRET=pick-a-long-random-string
supabase functions deploy notify-new-quote --no-verify-jwt
```
(Project ref is in your Supabase project URL: https://YOUR_PROJECT_REF.supabase.co)

## 3. Connect it to the table
Supabase dashboard -> Database -> Webhooks -> Create:
- Table: `quote_requests`, Event: Insert
- Type: Supabase Edge Function -> `notify-new-quote`
- Add HTTP header `x-webhook-secret` = the same WEBHOOK_SECRET as above

## 4. Test
Submit the form on the live site. An email should arrive within seconds. If not, check Edge Functions -> Logs.

Later, with a proper domain, verify it in Resend and change `from` to e.g. alerts@yourdomain.
