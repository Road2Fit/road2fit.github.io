-- Road2Fit : « Bravo » sur la dernière séance d'un ami (4.80). Ne touche à aucune table existante : l'ancienne version de l'appli continue de marcher.
-- Principe : je peux féliciter une personne que j'ai ajoutée ET qui partage son profil, seulement pour la dernière séance qu'elle publie,
-- une fois par séance (retoucher = retirer). Personne ne lit QUI a félicité : les fonctions ne rendent qu'un nombre.

create table if not exists public.bravos (
  to_user    uuid not null references auth.users (id) on delete cascade,
  day        date not null,
  from_user  uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (to_user, day, from_user),
  constraint bravos_pas_soi check (to_user <> from_user)
);
create index if not exists bravos_from_user on public.bravos (from_user, created_at);
alter table public.bravos enable row level security;
revoke all on public.bravos from public, anon, authenticated; -- aucune règle : tout passe par les deux fonctions

-- Dire bravo (p_on = true) ou le retirer. Erreur : BRAVO_NOT_FOUND
create or replace function public.friend_bravo(p_user uuid, p_day date, p_on boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'FRIEND_AUTH'; end if;
  delete from public.bravos where from_user = me and created_at < now() - interval '60 days';
  if not coalesce(p_on, true) then
    delete from public.bravos where from_user = me and to_user = p_user and day = p_day;
    return;
  end if;
  if not exists (
    select 1 from public.friendships f join public.profiles p on p.user_id = f.friend_user
    where f.owner = me and f.friend_user = p_user and p.share and p.summary #>> '{lastSession,date}' = p_day::text
  ) then raise exception 'BRAVO_NOT_FOUND'; end if;
  insert into public.bravos (to_user, day, from_user) values (p_user, p_day, me) on conflict do nothing;
end;
$$;

-- Nombre de bravos de la dernière séance : la mienne et celles des amis que j'ai ajoutés (qui partagent). « mine » = j'ai dit bravo.
create or replace function public.friend_bravos() returns table (user_id uuid, day text, total int, mine boolean)
language sql stable security definer set search_path = public as $$
  select p.user_id, p.summary #>> '{lastSession,date}', count(b.from_user)::int, coalesce(bool_or(b.from_user = auth.uid()), false)
  from public.profiles p
  join public.bravos b on b.to_user = p.user_id and b.day::text = p.summary #>> '{lastSession,date}'
  where p.user_id = auth.uid()
     or (p.share and exists (select 1 from public.friendships f where f.owner = auth.uid() and f.friend_user = p.user_id))
  group by p.user_id, p.summary #>> '{lastSession,date}';
$$;

revoke all on function public.friend_bravo(uuid, date, boolean), public.friend_bravos() from public, anon;
grant execute on function public.friend_bravo(uuid, date, boolean), public.friend_bravos() to authenticated;
