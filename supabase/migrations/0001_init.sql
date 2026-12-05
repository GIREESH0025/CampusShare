-- CampusShare initial schema (Task 2.1)
-- All tables enable Row Level Security immediately.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  year text check (
    year is null or year in ('1st year', '2nd year', '3rd year', '4th year', 'PG', 'PhD', 'Other')
  ),
  department text,
  residence text check (residence is null or residence in ('hostel', 'day_scholar')),
  rating_avg numeric(3, 2) not null default 0,
  rating_count integer not null default 0 check (rating_count >= 0),
  is_admin boolean not null default false,
  is_blocked boolean not null default false,
  college_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null check (
    category in (
      'Books',
      'Calculators',
      'Lab coats and uniforms',
      'Records and notes',
      'Stationery and drafters',
      'Electronics',
      'Hostel essentials',
      'Sports',
      'Other'
    )
  ),
  listing_type text not null check (listing_type in ('sell', 'free', 'swap')),
  price integer check (price is null or price > 0),
  swap_wanted text check (swap_wanted is null or char_length(swap_wanted) <= 300),
  condition text not null check (condition in ('New', 'Like new', 'Good', 'Fair')),
  meetup_point text not null check (char_length(trim(meetup_point)) between 2 and 120),
  photos text[] not null default '{}' check (cardinality(photos) <= 4),
  status text not null default 'available' check (
    status in ('available', 'reserved', 'taken', 'hidden', 'removed')
  ),
  reserved_for uuid references public.profiles (id) on delete set null,
  taken_by uuid references public.profiles (id) on delete set null,
  final_price integer check (final_price is null or final_price >= 0),
  created_at timestamptz not null default now(),
  taken_at timestamptz,
  constraint items_price_matches_type check (
    (listing_type = 'sell' and price is not null) or
    (listing_type in ('free', 'swap') and price is null)
  )
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  seeker_id uuid not null references public.profiles (id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (item_id, seeker_id),
  check (owner_id <> seeker_id)
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  from_user uuid not null references public.profiles (id) on delete cascade,
  amount integer check (amount is null or amount >= 0),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'pending' check (
    status in ('pending', 'accepted', 'rejected', 'countered', 'withdrawn')
  ),
  parent_offer_id uuid references public.offers (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  kind text not null default 'text' check (kind in ('text', 'offer', 'system')),
  body text not null check (char_length(trim(body)) between 1 and 1000),
  offer_id uuid references public.offers (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  reviewee_id uuid not null references public.profiles (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (item_id, reviewer_id),
  check (reviewer_id <> reviewee_id)
);

create table if not exists public.wanted_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 120),
  note text not null default '' check (char_length(note) <= 1000),
  category text not null check (
    category in (
      'Books',
      'Calculators',
      'Lab coats and uniforms',
      'Records and notes',
      'Stationery and drafters',
      'Electronics',
      'Hostel essentials',
      'Sports',
      'Other'
    )
  ),
  needed_by date,
  status text not null default 'open' check (status in ('open', 'fulfilled', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  data jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('item', 'user', 'wanted')),
  target_id uuid not null,
  reason text not null check (char_length(trim(reason)) between 2 and 120),
  details text not null default '' check (char_length(details) <= 1000),
  conversation_snapshot jsonb,
  status text not null default 'open' check (status in ('open', 'dismissed', 'actioned')),
  admin_note text not null default '',
  resolved_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Indexes for common feed and chat lookups
create index if not exists items_status_created_idx on public.items (status, created_at desc);
create index if not exists items_owner_idx on public.items (owner_id, created_at desc);
create index if not exists conversations_owner_idx on public.conversations (owner_id, last_message_at desc);
create index if not exists conversations_seeker_idx on public.conversations (seeker_id, last_message_at desc);
create index if not exists messages_conv_created_idx on public.messages (conversation_id, created_at asc);
create index if not exists offers_conv_status_idx on public.offers (conversation_id, status);
create index if not exists wanted_status_created_idx on public.wanted_posts (status, created_at desc);
create index if not exists notifications_user_read_idx on public.notifications (user_id, is_read, created_at desc);
create index if not exists reports_status_created_idx on public.reports (status, created_at desc);

-- Turn on Row Level Security on every table
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.conversations enable row level security;
alter table public.offers enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.wanted_posts enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
