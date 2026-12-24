-- WD Insurance Agency: database for quote requests
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.

create table if not exists public.quote_requests (
  id           uuid primary key default gen_random_uuid(),
  reference    text not null unique check (reference ~ '^WD-[A-Z0-9]{6}$'),
  created_at   timestamptz not null default now(),
  status       text not null default 'new' check (status in ('new','contacted','quoted','paid','closed')),

  full_name    text check (char_length(full_name) <= 120),
  phone        text not null check (phone ~ '^254[17][0-9]{8}$'),
  cover_type   text not null check (char_length(cover_type) <= 60),

  -- Sensitive: personal identifiers. Keep access tight (see notes below).
  logbook_id   text check (char_length(logbook_id) <= 20),
  national_id  text check (national_id ~ '^[0-9]{7,8}$'),
  kra_pin      text check (kra_pin ~ '^[AP][0-9]{9}[A-Z]$'),

  message      text check (char_length(message) <= 1000),
  consent      boolean not null,
  source_page  text check (char_length(source_page) <= 200)
);

-- Row Level Security: ON. Without a policy, nobody can touch the table.
alter table public.quote_requests enable row level security;

-- The public website (anon key) may ADD a request, and only with consent ticked.
-- There is deliberately NO select, update or delete policy for the public:
-- visitors can never read anybody's details, including their own.
drop policy if exists "Website visitors can submit a quote request" on public.quote_requests;
create policy "Website visitors can submit a quote request"
  on public.quote_requests
  for insert
  to anon
  with check (consent = true and status = 'new');

-- Reading and updating requests:
--   * For now, use the Supabase dashboard (Table Editor). It bypasses these rules for the project owner.
--   * Later, when you build a staff page with Supabase Auth, add a policy for signed-in staff, e.g.:
--       create policy "Staff can read requests" on public.quote_requests
--         for select to authenticated using (true);
--     and restrict it to specific staff accounts rather than every signed-in user.

-- Notes on personal data (Kenya Data Protection Act):
--   * National ID, KRA PIN and logbook details are personal data. Keep them only as long as needed
--     to arrange cover, and delete or anonymise old requests on a schedule.
--   * Register as a data handler with the ODPC and publish a privacy policy before collecting these.
