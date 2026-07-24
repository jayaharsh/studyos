-- AI rate limiting: per-user, per-day quota for the expensive LLM routes
-- (/api/ai/chat, /api/ai/analyze-pdf, /api/ai/generate-quiz).
--
-- Run this once in the Supabase SQL editor. It is idempotent.
--
-- Consumed by server/lib/rateLimit.ts via the consume_ai_quota() RPC.

create table if not exists public.ai_usage (
  user_id uuid    not null references auth.users(id) on delete cascade,
  date    date    not null default current_date,
  count   integer not null default 0,
  primary key (user_id, date)
);

alter table public.ai_usage enable row level security;

-- Owner-scoped, matching the policy shape on the other tables. The server uses
-- the service-role key (which bypasses RLS); this policy exists so the table is
-- not readable by other users if it is ever queried from the client.
drop policy if exists "ai_usage owner" on public.ai_usage;
create policy "ai_usage owner" on public.ai_usage
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Atomically consume one unit of today's quota.
--
-- Returns allowed=false WITHOUT incrementing when the user is already at the
-- limit, so a blocked user's counter cannot run away. The SELECT ... FOR UPDATE
-- serialises concurrent requests from the same user, so two simultaneous calls
-- cannot both pass on the final remaining unit.
create or replace function public.consume_ai_quota(p_user_id uuid, p_limit integer)
returns table (allowed boolean, used integer, quota integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.ai_usage (user_id, date, count)
  values (p_user_id, current_date, 0)
  on conflict (user_id, date) do nothing;

  select ai_usage.count into v_count
    from public.ai_usage
   where ai_usage.user_id = p_user_id
     and ai_usage.date = current_date
     for update;

  if v_count >= p_limit then
    return query select false, v_count, p_limit;
  else
    update public.ai_usage
       set count = ai_usage.count + 1
     where ai_usage.user_id = p_user_id
       and ai_usage.date = current_date
    returning ai_usage.count into v_count;

    return query select true, v_count, p_limit;
  end if;
end;
$$;
