-- 5.0 (30/12/2026) : avant l'ouverture au public. Place par compte, budget du coach IA par personne, effacement automatique.
-- Aucune donnée existante n'est effacée au moment où ce fichier est appliqué (vérifié : rien n'a encore 12 mois).
begin;

-- 1. PLACE PAR COMPTE (avant : ~600 Mo de photos possibles pour un seul compte, sur 500 Mo pour toute l'appli)
--    Verrou par compte : des envois simultanés ne peuvent pas passer ensemble sous la limite.
--    Ligne d'un autre compte : on laisse la règle RLS refuser (rien n'est révélé sur l'autre compte, pas de verrou chez lui).
create or replace function public.photos_limit() returns trigger
language plpgsql security definer set search_path = public as $fn$
declare n int; total bigint;
begin
  if auth.uid() is not null and new.user_id is distinct from auth.uid() then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended('photos:' || new.user_id::text, 0));
  select count(*), coalesce(sum(pg_column_size(data)), 0) into n, total from photos where user_id = new.user_id and id <> new.id;
  if n >= 1000 or total + pg_column_size(new.data) > 40000000 then raise exception 'LIMIT_PHOTOS'; end if;
  return new;
end $fn$;
drop trigger if exists photos_limit on public.photos;
create trigger photos_limit before insert or update of data, user_id, id on public.photos for each row execute function public.photos_limit();

create or replace function public.shared_photos_limit() returns trigger
language plpgsql security definer set search_path = public as $fn$
declare n int; total bigint;
begin
  if auth.uid() is not null and new.owner is distinct from auth.uid() then return new; end if;
  -- la « dernière photo » (une seule possible : identifiant imposé) passe toujours
  if new.kind = 'last' and new.id = new.owner::text || ':last:last' then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended('shared_photos:' || new.owner::text, 0));
  select count(*), coalesce(sum(pg_column_size(data)), 0) into n, total from shared_photos where owner = new.owner and id <> new.id;
  if n >= 300 or total + pg_column_size(new.data) > 10000000 then raise exception 'LIMIT_PHOTOS'; end if;
  return new;
end $fn$;
drop trigger if exists shared_photos_limit on public.shared_photos;
create trigger shared_photos_limit before insert or update of data, owner, id on public.shared_photos for each row execute function public.shared_photos_limit();

create or replace function public.form_flags_limit() returns trigger
language plpgsql security definer set search_path = public as $fn$
declare n int; jour int; total bigint;
begin
  if auth.uid() is not null and new.user_id is distinct from auth.uid() then return new; end if;
  new.created_at := now(); -- jamais la date envoyée par l'appareil
  perform pg_advisory_xact_lock(hashtextextended('form_flags:' || new.user_id::text, 0));
  select count(*), count(*) filter (where created_at >= current_date), coalesce(sum(pg_column_size(data)), 0) into n, jour, total from form_flags where user_id = new.user_id;
  if jour >= 40 then raise exception 'LIMIT_FLAGS'; end if;
  if n >= 300 or total + pg_column_size(new.data) > 20000000 then raise exception 'LIMIT_SPACE'; end if;
  return new;
end $fn$;

-- anciennes versions de la sauvegarde : 30 au plus, et 10 Mo au plus par compte (les 5 dernières sont toujours gardées)
create or replace function public.keep_save_history() returns trigger
language plpgsql security definer set search_path = public as $fn$
begin
  if not exists (select 1 from public.saves_history h where h.user_id = old.user_id and h.saved_at > now() - interval '8 hours')
     or public.save_entry_count(new.data) < public.save_entry_count(old.data) then
    insert into public.saves_history (user_id, version, data) values (old.user_id, old.version, old.data);
    delete from public.saves_history h
      using (select s.id, row_number() over w as rang, sum(pg_column_size(s.data)) over w as cumul
             from public.saves_history s where s.user_id = old.user_id
             window w as (order by s.saved_at desc, s.id desc rows unbounded preceding)) r
      where h.id = r.id and h.user_id = old.user_id and (r.rang > 30 or (r.rang > 5 and r.cumul > 10000000));
  end if;
  return new;
end $fn$;

-- 2. COACH IA : budget du mois PAR PERSONNE (réglable : app_settings.ai_user_monthly_calls), en plus du budget de toute l'appli
insert into public.app_settings (key, num) values ('ai_user_monthly_calls', 300) on conflict (key) do nothing;
-- total du mois de TOUTE l'appli, sans lien avec les comptes : supprimer son compte ne le fait plus baisser
create table if not exists public.ai_usage_month (month date primary key, calls bigint not null default 0);
alter table public.ai_usage_month enable row level security;
revoke all on public.ai_usage_month from public, anon, authenticated;
insert into public.ai_usage_month (month, calls)
  select date_trunc('month', current_date)::date, coalesce(sum(calls), 0) from public.ai_usage where day >= date_trunc('month', current_date)::date
  on conflict (month) do nothing;
-- p_cost : une recherche compte pour 5, vérifiés et comptés en une seule fois (jamais 3 demandes perdues pour rien)
drop function if exists public.ai_take_quota3(uuid, int);
create or replace function public.ai_take_quota3(p_user uuid, p_limit integer default 30, p_cost integer default 1) returns text
language plpgsql security definer set search_path = public as $fn$
declare n int; total bigint; mine bigint; cap numeric; ucap numeric; mois date := date_trunc('month', current_date)::date;
  lim int := least(greatest(coalesce(p_limit, 30), 1), 200); cost int := least(greatest(coalesce(p_cost, 1), 1), 20);
begin
  if p_user is null then return 'auth'; end if;
  select num into cap from app_settings where key = 'ai_monthly_calls';
  select num into ucap from app_settings where key = 'ai_user_monthly_calls';
  insert into ai_usage_month (month) values (mois) on conflict (month) do nothing;
  select calls into total from ai_usage_month where month = mois for update; -- une demande à la fois
  if cap is not null and total + cost > cap then return 'global'; end if;
  select coalesce(sum(calls), 0) into mine from ai_usage where user_id = p_user and day >= mois;
  if ucap is not null and mine + cost > ucap then return 'user_month'; end if;
  if cost > lim then return 'user'; end if;
  -- atomique : l'appel n'est compté que s'il reste de la place (un refus ne compte pas)
  insert into ai_usage(user_id, day, calls) values (p_user, current_date, cost)
  on conflict (user_id, day) do update set calls = ai_usage.calls + cost where ai_usage.calls + cost <= lim
  returning calls into n;
  if n is null then return 'user'; end if;
  update ai_usage_month set calls = calls + cost where month = mois;
  return 'ok';
end $fn$;
-- l'ancien compteur, appelable par les comptes, permettait d'épuiser le budget de tout le monde (« quota_v3 ok » vu dans les journaux)
revoke all on function public.ai_take_quota2(int) from public, anon, authenticated;

-- 3. EFFACEMENT AUTOMATIQUE, chaque nuit : ce que promet la politique de confidentialité
create or replace function public.purge_old_data() returns void
language plpgsql security definer set search_path = public as $fn$
begin
  -- rapports d'erreur : envoyables sans compte, donc gardés moins longtemps (sinon ils pourraient remplir la base)
  delete from app_errors where created_at < now() - case when user_id is null then interval '30 days' else interval '90 days' end;
  delete from feedback where created_at < now() - interval '12 months';
  delete from form_flags where created_at < now() - interval '12 months';
  delete from duo_sessions where date < current_date - 30;
end $fn$;

revoke all on function public.photos_limit() from public, anon, authenticated;
revoke all on function public.shared_photos_limit() from public, anon, authenticated;
revoke all on function public.form_flags_limit() from public, anon, authenticated;
revoke all on function public.keep_save_history() from public, anon, authenticated;
revoke all on function public.purge_old_data() from public, anon, authenticated;
revoke all on function public.ai_take_quota3(uuid, int, int) from public, anon, authenticated;
grant execute on function public.ai_take_quota3(uuid, int, int) to service_role;

commit;

-- à part : si la tâche de nuit ne peut pas être créée, les limites ci-dessus restent en place
create extension if not exists pg_cron;
select cron.schedule('road2fit-purge', '20 3 * * *', 'select public.purge_old_data()');
