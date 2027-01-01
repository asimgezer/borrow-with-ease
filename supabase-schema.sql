create table if not exists public.lending_items (
    user_id uuid not null references auth.users(id) on delete cascade,
    item_id text not null,
    record jsonb not null,
    primary key (user_id, item_id),
    check (record->>'id' = item_id),
    check (record->>'status' in ('available', 'borrowed'))
);
alter table public.lending_items enable row level security;
revoke all on public.lending_items from anon;
grant select, insert, update, delete on public.lending_items to authenticated;
create policy "Users manage their own items"
    on public.lending_items for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
